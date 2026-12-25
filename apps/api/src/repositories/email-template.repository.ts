import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function listTemplatesForEvent(eventId: string | null, db: DbClient = getPrisma()) {
  return db.emailTemplate.findMany({
    where: eventId ? { OR: [{ eventId }, { eventId: null }] } : { eventId: null },
    orderBy: [{ eventId: 'desc' }, { templateKey: 'asc' }],
  });
}

export async function resolveTemplate(
  eventId: string | null,
  templateKey: string,
  db: DbClient = getPrisma(),
) {
  if (eventId) {
    const scoped = await db.emailTemplate.findFirst({
      where: { eventId, templateKey, isActive: true },
    });
    if (scoped) return scoped;
  }
  return db.emailTemplate.findFirst({
    where: { eventId: null, templateKey, isActive: true },
  });
}

export async function upsertEmailTemplate(
  params: {
    eventId: string | null;
    templateKey: string;
    subjectTemplate: string;
    bodyTemplate: string;
    isActive: boolean;
    updatedBy: string;
  },
  db: DbClient = getPrisma(),
) {
  const existing = await db.emailTemplate.findFirst({
    where: { eventId: params.eventId, templateKey: params.templateKey },
    select: { id: true },
  });

  if (existing) {
    return db.emailTemplate.update({
      where: { id: existing.id },
      data: {
        subjectTemplate: params.subjectTemplate,
        bodyTemplate: params.bodyTemplate,
        isActive: params.isActive,
        updatedBy: params.updatedBy,
      },
    });
  }

  return db.emailTemplate.create({
    data: {
      eventId: params.eventId,
      templateKey: params.templateKey,
      subjectTemplate: params.subjectTemplate,
      bodyTemplate: params.bodyTemplate,
      isActive: params.isActive,
      updatedBy: params.updatedBy,
    },
  });
}
