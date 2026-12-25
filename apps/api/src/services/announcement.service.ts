import type { ActorContext, CreateAnnouncementInput } from '@jam-atlas/shared';
import { getEnv } from '../config/env.js';
import { enqueueEmailOutboxProcessing } from '../lib/boss.js';
import { NotFoundError } from '../lib/errors.js';
import { getPrisma } from '../lib/prisma.js';
import { encryptOutboxPayload } from '../lib/tokens.js';
import { assertCan, can } from '../policies/policy.service.js';
import * as announcementRepo from '../repositories/announcement.repository.js';
import * as templateRepo from '../repositories/email-template.repository.js';
import * as eventRepo from '../repositories/event.repository.js';
import * as outboxRepo from '../repositories/outbox.repository.js';
import { recordAudit } from './audit.service.js';
import type { RequestMeta } from './auth.service.js';

export function applyTemplateVariables(template: string, vars: Record<string, string>): string {
  return template.replace(
    /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
    (_match, key: string) => vars[key] ?? '',
  );
}

export async function listEventAnnouncements(actor: ActorContext | null, eventId: string) {
  const evt = await eventRepo.findEventDetailById(eventId);
  if (!evt) {
    throw new NotFoundError('Etkinlik bulunamadı.');
  }

  if (can(actor, 'announcement:manage', 'announcement', eventId)) {
    return announcementRepo.listAllEventAnnouncements(eventId);
  }

  if (evt.visibility === 'private') {
    assertCan(actor, 'event:read', 'event', eventId);
  }

  const userRoleCodes = actor
    ? actor.roles.filter((r) => r.eventId === eventId || r.eventId === null).map((r) => r.roleCode)
    : [];

  return announcementRepo.listVisibleAnnouncementsForEvent({
    eventId,
    userRoleCodes,
    now: new Date(),
  });
}

export async function createAnnouncement(
  actor: ActorContext | null,
  eventId: string,
  input: CreateAnnouncementInput,
  meta: RequestMeta,
) {
  assertCan(actor, 'announcement:manage', 'announcement', eventId);

  const evt = await eventRepo.findEventDetailById(eventId);
  if (!evt) {
    throw new NotFoundError('Etkinlik bulunamadı.');
  }

  const env = getEnv();
  const prisma = getPrisma();
  const now = new Date();
  const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : null;
  const targetRoles = input.targetRoles ?? [];
  const isImmediate = !scheduledAt || scheduledAt <= now;

  const { announcement, outboxIds } = await prisma.$transaction(async (tx) => {
    const created = await announcementRepo.createAnnouncement(
      {
        eventId,
        title: input.title,
        body: input.body,
        targetRoles,
        sendEmail: input.sendEmail,
        templateKey: input.templateKey,
        scheduledAt,
        dispatchedAt: isImmediate ? now : null,
        createdBy: actor!.userId,
      },
      tx,
    );

    const recipients = await announcementRepo.findEventRecipientUsers({ eventId, targetRoles }, tx);

    await announcementRepo.createNotificationsMany(
      recipients.map((u) => ({
        userId: u.id,
        eventId,
        announcementId: created.id,
        title: created.title,
        body: created.body,
      })),
      tx,
    );

    const createdOutboxIds: string[] = [];
    if (input.sendEmail && isImmediate && recipients.length > 0) {
      const template = await templateRepo.resolveTemplate(eventId, input.templateKey, tx);
      for (const recipient of recipients) {
        const vars = {
          fullName: recipient.fullName,
          eventTitle: evt.title,
          announcementTitle: input.title,
          announcementBody: input.body,
        };
        const subject = template
          ? applyTemplateVariables(template.subjectTemplate, vars)
          : `${evt.title} — ${input.title}`;
        const renderedBody = template
          ? applyTemplateVariables(template.bodyTemplate, vars)
          : `Merhaba ${recipient.fullName},\n\n${input.body}`;

        const encryptedPayload = encryptOutboxPayload(
          { fullName: recipient.fullName, renderedBody },
          env.OUTBOX_ENCRYPTION_KEY,
        );
        const outbox = await outboxRepo.createEmailOutbox(
          {
            recipientEmail: recipient.email,
            templateKey: 'custom_rendered',
            subject,
            encryptedPayload,
          },
          tx,
        );
        createdOutboxIds.push(outbox.id);
      }
    }

    await recordAudit(
      {
        actorUserId: actor!.userId,
        action: 'announcement.created',
        resourceType: 'announcement',
        resourceId: created.id,
        eventId,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { recipientCount: recipients.length, sendEmail: input.sendEmail },
      },
      tx,
    );

    return { announcement: created, outboxIds: createdOutboxIds };
  });

  for (const outboxId of outboxIds) {
    await enqueueEmailOutboxProcessing(outboxId);
  }

  return announcement;
}

export async function listMyNotifications(actor: ActorContext | null) {
  if (!actor) return [];
  assertCan(actor, 'notification:read', 'notification', null, { ownerUserId: actor.userId });
  return announcementRepo.listUserNotifications(actor.userId);
}

export async function markNotificationAsRead(actor: ActorContext | null, notificationId: string) {
  const notif = await announcementRepo.findNotificationById(notificationId);
  if (!notif) {
    assertCan(actor, 'notification:update', 'notification', null, {});
    throw new NotFoundError('Bildirim bulunamadı.');
  }

  assertCan(actor, 'notification:update', 'notification', null, { ownerUserId: notif.userId });
  return announcementRepo.markNotificationRead(notificationId, new Date());
}
