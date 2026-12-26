import type { ActorContext, UpdateJamConfigInput, UpsertJamThemeInput } from '@jam-atlas/shared';
import { ForbiddenError, NotFoundError } from '../lib/errors.js';
import { getPrisma } from '../lib/prisma.js';
import { assertCan, can } from '../policies/policy.service.js';

export const jamConfigService = {
  async getOrCreate(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'jam_config:read', 'jam_config', eventId);
    const existing = await getPrisma().jamConfig.findUnique({ where: { eventId } });
    if (existing) return existing;
    return getPrisma().jamConfig.create({ data: { eventId } });
  },

  async update(actor: ActorContext | null, eventId: string, data: UpdateJamConfigInput) {
    assertCan(actor, 'jam_config:manage', 'jam_config', eventId);
    return getPrisma().jamConfig.upsert({
      where: { eventId },
      create: { eventId, ...data },
      update: data,
    });
  },

  async upsertTheme(actor: ActorContext | null, eventId: string, data: UpsertJamThemeInput) {
    assertCan(actor, 'jam_theme:manage', 'jam_theme', eventId);
    const event = await getPrisma().event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });
    if (!event) {
      throw new NotFoundError('Etkinlik bulunamadı.');
    }
    return getPrisma().jamConfig.upsert({
      where: { eventId },
      create: {
        eventId,
        jamThemeTitle: data.jamThemeTitle,
        jamThemeDescription: data.jamThemeDescription,
        jamThemeRevealAt: new Date(data.jamThemeRevealAt),
      },
      update: {
        jamThemeTitle: data.jamThemeTitle,
        jamThemeDescription: data.jamThemeDescription,
        jamThemeRevealAt: new Date(data.jamThemeRevealAt),
      },
      select: {
        eventId: true,
        jamThemeTitle: true,
        jamThemeDescription: true,
        jamThemeRevealAt: true,
      },
    });
  },

  async getTheme(actor: ActorContext | null, eventId: string, now: Date = new Date()) {
    const canManage = can(actor, 'jam_theme:manage', 'jam_theme', eventId);
    if (!canManage) {
      assertCan(actor, 'jam_theme:read', 'jam_theme', eventId);
    }

    const prisma = getPrisma();
    const [event, cfg] = await Promise.all([
      prisma.event.findUnique({
        where: { id: eventId },
        select: { id: true, jamStartsAt: true },
      }),
      prisma.jamConfig.findUnique({
        where: { eventId },
        select: {
          jamThemeTitle: true,
          jamThemeDescription: true,
          jamThemeRevealAt: true,
        },
      }),
    ]);

    if (!event) {
      throw new NotFoundError('Etkinlik bulunamadı.');
    }

    const revealAt = cfg?.jamThemeRevealAt ?? event.jamStartsAt;
    if (!canManage) {
      if (!revealAt || now.getTime() < revealAt.getTime()) {
        throw new ForbiddenError('Yarışma teması henüz açıklanmadı.');
      }
      if (!cfg?.jamThemeTitle) {
        throw new NotFoundError('Yarışma teması henüz tanımlanmadı.');
      }
    }

    return {
      eventId,
      revealed: Boolean(revealAt && now.getTime() >= revealAt.getTime()),
      revealAt: revealAt ? revealAt.toISOString() : null,
      title: cfg?.jamThemeTitle ?? null,
      description: cfg?.jamThemeDescription ?? null,
    };
  },
};
