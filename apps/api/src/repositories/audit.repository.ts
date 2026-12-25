import type { AuditOutcome, Prisma } from '@prisma/client';
import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function createAuditLog(
  data: {
    actorUserId?: string | null;
    action: string;
    resourceType: string;
    resourceId?: string | null;
    eventId?: string | null;
    outcome: AuditOutcome;
    ipAddress?: string | null;
    metadata?: Prisma.InputJsonValue;
  },
  db: DbClient = getPrisma(),
): Promise<void> {
  await db.auditLog.create({
    data: {
      actorUserId: data.actorUserId ?? null,
      action: data.action,
      resourceType: data.resourceType,
      resourceId: data.resourceId ?? null,
      eventId: data.eventId ?? null,
      outcome: data.outcome,
      ipAddress: data.ipAddress ?? null,
      metadata: data.metadata ?? {},
    },
  });
}

export async function listAuditLogs(
  params: { eventId?: string | null; limit?: number },
  db: DbClient = getPrisma(),
) {
  return db.auditLog.findMany({
    where: params.eventId ? { eventId: params.eventId } : undefined,
    select: {
      id: true,
      actorUserId: true,
      action: true,
      resourceType: true,
      resourceId: true,
      eventId: true,
      outcome: true,
      ipAddress: true,
      metadata: true,
      createdAt: true,
      actor: { select: { id: true, email: true, fullName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: params.limit ?? 50,
  });
}
