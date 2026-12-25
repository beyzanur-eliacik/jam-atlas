import type {
  ActorContext,
  DecideApplicationInput,
  RespondApplicationInput,
} from '@jam-atlas/shared';
import type { ApplicationTrack, Prisma } from '@prisma/client';
import { getEnv } from '../config/env.js';
import { enqueueEmailOutboxProcessing } from '../lib/boss.js';
import { ConflictError, NotFoundError } from '../lib/errors.js';
import { generateTemporaryPassword, hashPassword } from '../lib/password.js';
import { getPrisma } from '../lib/prisma.js';
import { encryptOutboxPayload } from '../lib/tokens.js';
import { assertCan } from '../policies/policy.service.js';
import * as appRepo from '../repositories/application.repository.js';
import * as templateRepo from '../repositories/email-template.repository.js';
import * as outboxRepo from '../repositories/outbox.repository.js';
import * as configRepo from '../repositories/selection-config.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import { applyTemplateVariables } from './announcement.service.js';
import { recordAudit } from './audit.service.js';
import type { RequestMeta } from './auth.service.js';

async function provisionApplicantAccountAndQueueInvite(
  tx: Prisma.TransactionClient,
  params: {
    applicationId: string;
    eventId: string;
    eventTitle: string;
    email: string;
    fullName: string;
    templateKey: 'application_accepted' | 'application_waitlist_invite';
    decisionDeadlineAt: Date;
    actorUserId: string | null;
  },
): Promise<{ userId: string; outboxId: string; createdNewAccount: boolean }> {
  const env = getEnv();
  const normalizedEmail = params.email.toLowerCase();
  let user = await userRepo.findUserByEmail(normalizedEmail, tx);
  let createdNewAccount = false;
  let tempPassword: string | null = null;

  if (!user) {
    tempPassword = generateTemporaryPassword();
    const passwordHash = await hashPassword(tempPassword);
    user = await userRepo.createUser(
      {
        email: normalizedEmail,
        fullName: params.fullName,
        status: 'active',
        mustChangePassword: true,
        passwordHash,
      },
      tx,
    );
    createdNewAccount = true;
  }

  await appRepo.ensureEventRoleAssignment(
    {
      userId: user.id,
      roleCode: 'applicant',
      eventId: params.eventId,
      assignedBy: params.actorUserId,
    },
    tx,
  );

  const loginUrl = `${env.APP_ORIGIN.replace(/\/+$/, '')}/login`;
  const deadlineText = params.decisionDeadlineAt.toISOString();
  const template = await templateRepo.resolveTemplate(params.eventId, params.templateKey, tx);
  const vars = {
    fullName: params.fullName,
    eventTitle: params.eventTitle,
    decisionDeadline: deadlineText,
    loginUrl,
    temporaryPassword: tempPassword ?? '(Mevcut hesabınızla giriş yapabilirsiniz)',
  };
  const fallbackSubject =
    params.templateKey === 'application_accepted'
      ? `${params.eventTitle} — Tebrikler, Kabul Edildiniz`
      : `${params.eventTitle} — Yedek Listeden Davet`;
  const subject = template
    ? applyTemplateVariables(template.subjectTemplate, vars)
    : fallbackSubject;
  const renderedBody = template
    ? applyTemplateVariables(template.bodyTemplate, vars)
    : `Merhaba ${vars.fullName},\n\n${fallbackSubject}\nSon onay tarihi: ${deadlineText}\nGiriş: ${loginUrl}`;

  const encryptedPayload = encryptOutboxPayload(
    { fullName: vars.fullName, renderedBody },
    env.OUTBOX_ENCRYPTION_KEY,
  );

  const outbox = await outboxRepo.createEmailOutbox(
    {
      recipientEmail: normalizedEmail,
      templateKey: 'custom_rendered',
      subject,
      encryptedPayload,
    },
    tx,
  );

  return { userId: user.id, outboxId: outbox.id, createdNewAccount };
}

async function inviteNextWaitlistedTx(
  tx: Prisma.TransactionClient,
  params: {
    eventId: string;
    eventTitle: string;
    roleTrack: ApplicationTrack;
    quotaLimit: number;
    decisionWindowHours: number;
    actorUserId: string | null;
  },
): Promise<{ invitedApplicationId: string; outboxId: string } | null> {
  const occupied = await appRepo.countOccupiedSlots(params.eventId, params.roleTrack, tx);
  if (occupied >= params.quotaLimit) {
    return null;
  }

  const nextCandidate = await appRepo.findNextWaitlisted(params.eventId, params.roleTrack, tx);
  if (!nextCandidate) {
    return null;
  }

  const now = new Date();
  const decisionDeadlineAt = new Date(now.getTime() + params.decisionWindowHours * 60 * 60 * 1000);
  const provisioned = await provisionApplicantAccountAndQueueInvite(tx, {
    applicationId: nextCandidate.id,
    eventId: params.eventId,
    eventTitle: params.eventTitle,
    email: nextCandidate.email,
    fullName: nextCandidate.fullName,
    templateKey: 'application_waitlist_invite',
    decisionDeadlineAt,
    actorUserId: params.actorUserId,
  });

  await appRepo.updateApplication(
    nextCandidate.id,
    {
      userId: provisioned.userId,
      status: 'waitlist_invited',
      waitlistRank: null,
      invitedAt: now,
      decisionDeadlineAt,
    },
    tx,
  );

  await recordAudit(
    {
      actorUserId: params.actorUserId,
      action: 'application.waitlist_invited',
      resourceType: 'application',
      resourceId: nextCandidate.id,
      eventId: params.eventId,
      outcome: 'success',
      metadata: {
        roleTrack: params.roleTrack,
        createdNewAccount: provisioned.createdNewAccount,
      },
    },
    tx,
  );

  return { invitedApplicationId: nextCandidate.id, outboxId: provisioned.outboxId };
}

/**
 * Kabul/yedek/ret islemi: transaction + SELECT ... FOR UPDATE ile kontenjan sinirini
 * es zamanlilikta korur (PDF Madde 04, 05 & KT 04, 06).
 */
export async function decideApplication(
  actor: ActorContext | null,
  applicationId: string,
  input: DecideApplicationInput,
  meta: RequestMeta,
) {
  const initialApp = await appRepo.findApplicationById(applicationId);
  if (!initialApp) {
    assertCan(actor, 'application:manage', 'application', null);
    throw new NotFoundError('Başvuru bulunamadı.');
  }

  assertCan(actor, 'application:manage', 'application', initialApp.eventId);

  const env = getEnv();
  const prisma = getPrisma();

  const { updatedStatus, waitlistRank, decisionDeadlineAt, userId, outboxId } =
    await prisma.$transaction(async (tx) => {
      const lockedEvent = await appRepo.lockEventRowForUpdate(initialApp.eventId, tx);
      if (!lockedEvent) {
        throw new NotFoundError('Etkinlik bulunamadı.');
      }

      const app = await appRepo.findApplicationById(applicationId, tx);
      if (!app) {
        throw new NotFoundError('Başvuru bulunamadı.');
      }

      const settings = await configRepo.getSelectionSettings(app.eventId, tx);
      const now = new Date();

      if (input.action === 'accept') {
        if (app.status === 'accepted' || app.status === 'confirmed' || app.status === 'waitlist_invited') {
          throw new ConflictError('Bu başvuru zaten kabul veya davet edilmiş.');
        }

        const quotaLimit =
          app.roleTrack === 'programmer' ? lockedEvent.programmer_quota : lockedEvent.designer_quota;
        const occupied = await appRepo.countOccupiedSlots(app.eventId, app.roleTrack, tx);
        if (occupied >= quotaLimit) {
          throw new ConflictError(
            `${app.roleTrack === 'programmer' ? 'Programcı' : 'Tasarımcı'} kontenjanı dolu (${occupied}/${quotaLimit}).`,
          );
        }

        const deadline = new Date(now.getTime() + settings.decisionWindowHours * 60 * 60 * 1000);
        const provisioned = await provisionApplicantAccountAndQueueInvite(tx, {
          applicationId: app.id,
          eventId: app.eventId,
          eventTitle: lockedEvent.title,
          email: app.email,
          fullName: app.fullName,
          templateKey: 'application_accepted',
          decisionDeadlineAt: deadline,
          actorUserId: actor!.userId,
        });

        await appRepo.updateApplication(
          app.id,
          {
            userId: provisioned.userId,
            status: 'accepted',
            waitlistRank: null,
            invitedAt: now,
            decisionDeadlineAt: deadline,
          },
          tx,
        );

        await recordAudit(
          {
            actorUserId: actor!.userId,
            action: 'application.accepted',
            resourceType: 'application',
            resourceId: app.id,
            eventId: app.eventId,
            outcome: 'success',
            ipAddress: meta.ipAddress,
            metadata: {
              roleTrack: app.roleTrack,
              createdNewAccount: provisioned.createdNewAccount,
            },
          },
          tx,
        );

        return {
          updatedStatus: 'accepted' as const,
          waitlistRank: null,
          decisionDeadlineAt: deadline,
          userId: provisioned.userId,
          outboxId: provisioned.outboxId,
        };
      }

      if (input.action === 'waitlist') {
        if (app.status === 'confirmed' || app.status === 'accepted') {
          throw new ConflictError('Kabul/onaylanmış başvuru yedek listeye alınamaz.');
        }

        const rank =
          input.waitlistRank ?? (await appRepo.getNextWaitlistRank(app.eventId, app.roleTrack, tx));

        await appRepo.updateApplication(
          app.id,
          { status: 'waitlisted', waitlistRank: rank },
          tx,
        );

        await recordAudit(
          {
            actorUserId: actor!.userId,
            action: 'application.waitlisted',
            resourceType: 'application',
            resourceId: app.id,
            eventId: app.eventId,
            outcome: 'success',
            ipAddress: meta.ipAddress,
            metadata: { roleTrack: app.roleTrack, waitlistRank: rank },
          },
          tx,
        );

        return {
          updatedStatus: 'waitlisted' as const,
          waitlistRank: rank,
          decisionDeadlineAt: null,
          userId: app.userId,
          outboxId: null,
        };
      }

      // action === 'reject'
      if (app.status === 'confirmed') {
        throw new ConflictError('Katılımı onaylanmış başvuru reddedilemez.');
      }

      await appRepo.updateApplication(
        app.id,
        { status: 'rejected', waitlistRank: null },
        tx,
      );

      const template = await templateRepo.resolveTemplate(app.eventId, 'application_rejected', tx);
      const vars = { fullName: app.fullName, eventTitle: lockedEvent.title };
      const subject = template
        ? applyTemplateVariables(template.subjectTemplate, vars)
        : `${lockedEvent.title} — Başvuru Sonucu`;
      const renderedBody = template
        ? applyTemplateVariables(template.bodyTemplate, vars)
        : `Merhaba ${vars.fullName},\n\nBaşvurunuz değerlendirilmiş olup bu dönem kontenjana dahil edilememiştir.`;

      const outbox = await outboxRepo.createEmailOutbox(
        {
          recipientEmail: app.email,
          templateKey: 'custom_rendered',
          subject,
          encryptedPayload: encryptOutboxPayload(
            { fullName: vars.fullName, renderedBody },
            env.OUTBOX_ENCRYPTION_KEY,
          ),
        },
        tx,
      );

      await recordAudit(
        {
          actorUserId: actor!.userId,
          action: 'application.rejected',
          resourceType: 'application',
          resourceId: app.id,
          eventId: app.eventId,
          outcome: 'success',
          ipAddress: meta.ipAddress,
          metadata: { roleTrack: app.roleTrack },
        },
        tx,
      );

      return {
        updatedStatus: 'rejected' as const,
        waitlistRank: null,
        decisionDeadlineAt: null,
        userId: app.userId,
        outboxId: outbox.id,
      };
    });

  // SMTP/kuyruk hatasi olsa bile kabul & hesap kaydi DB'de korunur; outbox yeniden dener (KT 06)
  if (outboxId) {
    await enqueueEmailOutboxProcessing(outboxId);
  }

  return {
    applicationId,
    status: updatedStatus,
    waitlistRank,
    decisionDeadlineAt,
    userId,
    outboxId,
  };
}

/**
 * Kabul veya yedek daveti alan adayin onay/ret yaniti.
 * Sure kontrolu sunucu saatiyle yapilir; ret veya sure asiminda siradaki yedek davet edilir.
 */
export async function respondToOffer(
  actor: ActorContext | null,
  applicationId: string,
  input: RespondApplicationInput,
  meta: RequestMeta,
) {
  const initialApp = await appRepo.findApplicationById(applicationId);
  if (!initialApp) {
    assertCan(actor, 'application:respond_own', 'application', null);
    throw new NotFoundError('Başvuru bulunamadı.');
  }

  assertCan(actor, 'application:respond_own', 'application', initialApp.eventId, {
    ownerUserId: initialApp.userId ?? undefined,
  });

  const prisma = getPrisma();
  const txResult = await prisma.$transaction(async (tx) => {
    const lockedEvent = await appRepo.lockEventRowForUpdate(initialApp.eventId, tx);
    if (!lockedEvent) throw new NotFoundError('Etkinlik bulunamadı.');

    const app = await appRepo.findApplicationById(applicationId, tx);
    if (!app) throw new NotFoundError('Başvuru bulunamadı.');

    if (app.status !== 'accepted' && app.status !== 'waitlist_invited') {
      throw new ConflictError('Bu başvuru şu anda onay/ret yanıtı beklemiyor.');
    }

    const now = new Date();
    const settings = await configRepo.getSelectionSettings(app.eventId, tx);
    const quotaLimit =
      app.roleTrack === 'programmer' ? lockedEvent.programmer_quota : lockedEvent.designer_quota;

    if (app.decisionDeadlineAt && app.decisionDeadlineAt < now) {
      await appRepo.updateApplication(app.id, { status: 'expired', respondedAt: now }, tx);
      const backfilled = await inviteNextWaitlistedTx(tx, {
        eventId: app.eventId,
        eventTitle: lockedEvent.title,
        roleTrack: app.roleTrack,
        quotaLimit,
        decisionWindowHours: settings.decisionWindowHours,
        actorUserId: null,
      });
      return { expired: true as const, backfilled };
    }

    if (input.decision === 'accept') {
      await appRepo.updateApplication(app.id, { status: 'confirmed', respondedAt: now }, tx);
      await appRepo.ensureEventRoleAssignment(
        {
          userId: actor!.userId,
          roleCode: 'participant',
          eventId: app.eventId,
          assignedBy: actor!.userId,
        },
        tx,
      );

      await recordAudit(
        {
          actorUserId: actor!.userId,
          action: 'application.confirmed',
          resourceType: 'application',
          resourceId: app.id,
          eventId: app.eventId,
          outcome: 'success',
          ipAddress: meta.ipAddress,
          metadata: { roleTrack: app.roleTrack },
        },
        tx,
      );

      return { expired: false as const, status: 'confirmed' as const, backfilled: null };
    }

    // decision === 'decline'
    await appRepo.updateApplication(app.id, { status: 'declined', respondedAt: now }, tx);
    await recordAudit(
      {
        actorUserId: actor!.userId,
        action: 'application.declined',
        resourceType: 'application',
        resourceId: app.id,
        eventId: app.eventId,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { roleTrack: app.roleTrack },
      },
      tx,
    );

    const backfilled = await inviteNextWaitlistedTx(tx, {
      eventId: app.eventId,
      eventTitle: lockedEvent.title,
      roleTrack: app.roleTrack,
      quotaLimit,
      decisionWindowHours: settings.decisionWindowHours,
      actorUserId: actor!.userId,
    });

    return { expired: false as const, status: 'declined' as const, backfilled };
  });

  if (txResult.backfilled?.outboxId) {
    await enqueueEmailOutboxProcessing(txResult.backfilled.outboxId);
  }

  if (txResult.expired) {
    throw new ConflictError('Onay/ret son tarihi geçmiştir; davet süresi doldu.');
  }

  return {
    applicationId,
    status: txResult.status,
    waitlistInvitedId: txResult.backfilled?.invitedApplicationId ?? null,
  };
}

/**
 * Suresi dolmus davetleri isaretler ve acilan kontenjana siradaki yedekleri davet eder.
 */
export async function expireOverdueInvitationsAndBackfill(
  actor: ActorContext | null,
  eventId: string,
  meta: RequestMeta,
) {
  assertCan(actor, 'application:manage', 'application', eventId);

  const now = new Date();
  const overdue = await appRepo.findOverdueInvitations(now, eventId);
  const outboxIds: string[] = [];
  let expiredCount = 0;
  let invitedCount = 0;

  const prisma = getPrisma();
  await prisma.$transaction(async (tx) => {
    const lockedEvent = await appRepo.lockEventRowForUpdate(eventId, tx);
    if (!lockedEvent) throw new NotFoundError('Etkinlik bulunamadı.');
    const settings = await configRepo.getSelectionSettings(eventId, tx);

    for (const row of overdue) {
      await appRepo.updateApplication(row.id, { status: 'expired' }, tx);
      expiredCount += 1;

      const quotaLimit =
        row.roleTrack === 'programmer' ? lockedEvent.programmer_quota : lockedEvent.designer_quota;
      const backfilled = await inviteNextWaitlistedTx(tx, {
        eventId,
        eventTitle: lockedEvent.title,
        roleTrack: row.roleTrack,
        quotaLimit,
        decisionWindowHours: settings.decisionWindowHours,
        actorUserId: actor!.userId,
      });
      if (backfilled) {
        invitedCount += 1;
        outboxIds.push(backfilled.outboxId);
      }
    }

    if (expiredCount > 0) {
      await recordAudit(
        {
          actorUserId: actor!.userId,
          action: 'application.overdue_processed',
          resourceType: 'event',
          resourceId: eventId,
          eventId,
          outcome: 'success',
          ipAddress: meta.ipAddress,
          metadata: { expiredCount, invitedCount },
        },
        tx,
      );
    }
  });

  for (const outboxId of outboxIds) {
    await enqueueEmailOutboxProcessing(outboxId);
  }

  return { expiredCount, invitedCount };
}
