import type { ActorContext, CreateThemeSnapshotInput } from '@jam-atlas/shared';
import type { Prisma } from '@prisma/client';
import { NotFoundError } from '../lib/errors.js';
import { getPrisma } from '../lib/prisma.js';
import { assertCan } from '../policies/policy.service.js';
import * as eventRepo from '../repositories/event.repository.js';
import * as themeRepo from '../repositories/theme.repository.js';
import { recordAudit } from './audit.service.js';
import type { RequestMeta } from './auth.service.js';

export async function listThemeSnapshots(actor: ActorContext | null, eventId: string) {
  assertCan(actor, 'theme:manage', 'theme', eventId);
  return themeRepo.listThemeSnapshotsByEvent(eventId);
}

/**
 * Her yeni tema degisikliginde degismez (immutable) yeni bir snapshot olusturur;
 * gecmis surumler ve diger etkinliklerin temalari asla degistirilmez (Kabul Testi 20).
 */
export async function createThemeSnapshot(
  actor: ActorContext | null,
  eventId: string,
  input: CreateThemeSnapshotInput,
  meta: RequestMeta,
) {
  assertCan(actor, 'theme:manage', 'theme', eventId);

  const event = await eventRepo.findEventDetailById(eventId);
  if (!event) {
    throw new NotFoundError('Etkinlik bulunamadı.');
  }

  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const version = await themeRepo.getNextThemeVersion(eventId, tx);
    const snapshot = await themeRepo.createThemeSnapshot(
      {
        eventId,
        version,
        primaryColor: input.primaryColor,
        accentColor: input.accentColor,
        surfaceColor: input.surfaceColor,
        canvasColor: input.canvasColor,
        fontDisplay: input.fontDisplay,
        fontSans: input.fontSans,
        layoutVariant: input.layoutVariant,
        logoUrl: input.logoUrl ?? null,
        coverUrl: input.coverUrl ?? null,
        backgroundUrl: input.backgroundUrl ?? null,
        sectionsConfig: (input.sectionsConfig ?? {}) as Prisma.InputJsonValue,
        createdBy: actor!.userId,
      },
      tx,
    );

    if (input.publishImmediately) {
      await eventRepo.updateEventById(
        eventId,
        { activeThemeSnapshot: { connect: { id: snapshot.id } } },
        tx,
      );
    }

    await recordAudit(
      {
        actorUserId: actor!.userId,
        action: input.publishImmediately ? 'theme.published' : 'theme.preview_saved',
        resourceType: 'theme',
        resourceId: snapshot.id,
        eventId,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { version, publishImmediately: input.publishImmediately },
      },
      tx,
    );

    return snapshot;
  });
}

export async function activateExistingThemeSnapshot(
  actor: ActorContext | null,
  eventId: string,
  snapshotId: string,
  meta: RequestMeta,
) {
  assertCan(actor, 'theme:manage', 'theme', eventId);

  const snapshot = await themeRepo.findThemeSnapshotById(snapshotId);
  if (!snapshot || snapshot.eventId !== eventId) {
    throw new NotFoundError('Tema sürümü bulunamadı.');
  }

  await eventRepo.updateEventById(eventId, {
    activeThemeSnapshot: { connect: { id: snapshot.id } },
  });

  await recordAudit({
    actorUserId: actor!.userId,
    action: 'theme.activated',
    resourceType: 'theme',
    resourceId: snapshot.id,
    eventId,
    outcome: 'success',
    ipAddress: meta.ipAddress,
    metadata: { version: snapshot.version },
  });

  return snapshot;
}
