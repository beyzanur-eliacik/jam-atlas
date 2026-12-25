import type { ApplicationStatus, ApplicationTrack, Prisma } from '@prisma/client';
import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export const OCCUPIED_SLOT_STATUSES: ApplicationStatus[] = [
  'accepted',
  'waitlist_invited',
  'confirmed',
];

export interface LockedEventQuotas {
  id: string;
  title: string;
  year: number;
  programmer_quota: number;
  designer_quota: number;
}

export async function lockEventRowForUpdate(
  eventId: string,
  tx: Prisma.TransactionClient,
): Promise<LockedEventQuotas | null> {
  const rows = await tx.$queryRaw<LockedEventQuotas[]>`
    SELECT id, title, year, programmer_quota, designer_quota
    FROM events
    WHERE id = ${eventId}::uuid
    FOR UPDATE
  `;
  return rows[0] ?? null;
}

export async function countOccupiedSlots(
  eventId: string,
  roleTrack: ApplicationTrack,
  db: DbClient = getPrisma(),
): Promise<number> {
  return db.application.count({
    where: {
      eventId,
      roleTrack,
      status: { in: OCCUPIED_SLOT_STATUSES },
    },
  });
}

export async function getNextWaitlistRank(
  eventId: string,
  roleTrack: ApplicationTrack,
  db: DbClient = getPrisma(),
): Promise<number> {
  const agg = await db.application.aggregate({
    where: { eventId, roleTrack, status: 'waitlisted' },
    _max: { waitlistRank: true },
  });
  return (agg._max.waitlistRank ?? 0) + 1;
}

export async function findNextWaitlisted(
  eventId: string,
  roleTrack: ApplicationTrack,
  db: DbClient = getPrisma(),
) {
  return db.application.findFirst({
    where: { eventId, roleTrack, status: 'waitlisted' },
    orderBy: [
      { waitlistRank: 'asc' },
      { totalScore: 'desc' },
      { createdAt: 'asc' },
    ],
  });
}

export async function findOverdueInvitations(
  now: Date,
  eventId?: string,
  db: DbClient = getPrisma(),
) {
  return db.application.findMany({
    where: {
      ...(eventId ? { eventId } : {}),
      status: { in: ['accepted', 'waitlist_invited'] },
      decisionDeadlineAt: { lt: now },
    },
    orderBy: { decisionDeadlineAt: 'asc' },
  });
}

export async function findApplicationById(id: string, db: DbClient = getPrisma()) {
  return db.application.findUnique({
    where: { id },
    include: {
      event: {
        select: {
          id: true,
          slug: true,
          title: true,
          year: true,
          status: true,
          visibility: true,
          programmerQuota: true,
          designerQuota: true,
          applicationStartsAt: true,
          applicationEndsAt: true,
        },
      },
      transcriptFile: {
        select: {
          id: true,
          bucket: true,
          objectKey: true,
          originalName: true,
          mimeType: true,
          sizeBytes: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function findApplicationByTrackingTokenHash(
  tokenHash: string,
  db: DbClient = getPrisma(),
) {
  return db.application.findUnique({
    where: { trackingTokenHash: tokenHash },
    include: {
      event: {
        select: {
          id: true,
          slug: true,
          title: true,
          year: true,
          applicationStartsAt: true,
          applicationEndsAt: true,
        },
      },
      transcriptFile: {
        select: {
          id: true,
          originalName: true,
          sizeBytes: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function findApplicationByEventAndEmail(
  eventId: string,
  email: string,
  db: DbClient = getPrisma(),
) {
  return db.application.findUnique({
    where: { eventId_email: { eventId, email: email.toLowerCase() } },
  });
}

export async function findApplicationByEventAndStudentNo(
  eventId: string,
  studentNumber: string,
  db: DbClient = getPrisma(),
) {
  return db.application.findFirst({
    where: { eventId, studentNumber },
  });
}

export async function hasPreviousRejectedApplication(
  email: string,
  currentEventId: string,
  currentEventYear: number,
  db: DbClient = getPrisma(),
): Promise<boolean> {
  const prev = await db.application.findFirst({
    where: {
      email: email.toLowerCase(),
      eventId: { not: currentEventId },
      status: 'rejected',
      event: { year: { lte: currentEventYear } },
    },
    select: { id: true },
  });
  return prev !== null;
}

export async function createApplication(
  data: Prisma.ApplicationUncheckedCreateInput,
  db: DbClient = getPrisma(),
) {
  return db.application.create({
    data,
    select: {
      id: true,
      eventId: true,
      email: true,
      fullName: true,
      roleTrack: true,
      status: true,
      createdAt: true,
    },
  });
}

export async function updateApplication(
  id: string,
  data: Prisma.ApplicationUncheckedUpdateInput,
  db: DbClient = getPrisma(),
) {
  return db.application.update({
    where: { id },
    data,
  });
}

export async function listApplicationsByEvent(
  eventId: string,
  filters: { status?: ApplicationStatus; roleTrack?: ApplicationTrack },
  db: DbClient = getPrisma(),
) {
  return db.application.findMany({
    where: {
      eventId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.roleTrack ? { roleTrack: filters.roleTrack } : {}),
    },
    include: {
      transcriptFile: {
        select: { id: true, originalName: true, sizeBytes: true, createdAt: true },
      },
      _count: { select: { reviews: true } },
    },
    orderBy: [
      { waitlistRank: 'asc' },
      { totalScore: 'desc' },
      { createdAt: 'asc' },
    ],
  });
}

export async function listApplicationsByUser(userId: string, db: DbClient = getPrisma()) {
  return db.application.findMany({
    where: { userId },
    select: {
      id: true,
      eventId: true,
      roleTrack: true,
      status: true,
      decisionDeadlineAt: true,
      invitedAt: true,
      respondedAt: true,
      createdAt: true,
      event: { select: { id: true, slug: true, title: true, year: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function ensureEventRoleAssignment(
  params: { userId: string; roleCode: string; eventId: string; assignedBy: string | null },
  db: DbClient = getPrisma(),
): Promise<void> {
  const existing = await db.roleAssignment.findFirst({
    where: {
      userId: params.userId,
      roleCode: params.roleCode,
      eventId: params.eventId,
    },
    select: { id: true },
  });
  if (!existing) {
    await db.roleAssignment.create({
      data: {
        userId: params.userId,
        roleCode: params.roleCode,
        eventId: params.eventId,
        assignedBy: params.assignedBy,
      },
    });
  }
}
