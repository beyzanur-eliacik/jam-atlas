import type { Prisma } from '@prisma/client';
import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function createAnnouncement(
  data: Prisma.AnnouncementUncheckedCreateInput,
  db: DbClient = getPrisma(),
) {
  return db.announcement.create({ data });
}

export async function listAllEventAnnouncements(eventId: string, db: DbClient = getPrisma()) {
  return db.announcement.findMany({
    where: { eventId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listVisibleAnnouncementsForEvent(
  params: { eventId: string; userRoleCodes: string[]; now: Date },
  db: DbClient = getPrisma(),
) {
  return db.announcement.findMany({
    where: {
      eventId: params.eventId,
      OR: [{ scheduledAt: null }, { scheduledAt: { lte: params.now } }],
      AND: [
        {
          OR: [
            { targetRoles: { isEmpty: true } },
            ...(params.userRoleCodes.length > 0
              ? [{ targetRoles: { hasSome: params.userRoleCodes } }]
              : []),
          ],
        },
      ],
    },
    orderBy: [{ scheduledAt: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function findEventRecipientUsers(
  params: { eventId: string; targetRoles: string[] },
  db: DbClient = getPrisma(),
) {
  const assignments = await db.roleAssignment.findMany({
    where: {
      eventId: params.eventId,
      ...(params.targetRoles.length > 0 ? { roleCode: { in: params.targetRoles } } : {}),
      user: { status: 'active' },
    },
    select: {
      user: {
        select: { id: true, email: true, fullName: true },
      },
    },
  });

  const unique = new Map<string, { id: string; email: string; fullName: string }>();
  for (const row of assignments) {
    unique.set(row.user.id, row.user);
  }
  return Array.from(unique.values());
}

export async function createNotificationsMany(
  items: Prisma.NotificationCreateManyInput[],
  db: DbClient = getPrisma(),
) {
  if (items.length === 0) return;
  await db.notification.createMany({ data: items, skipDuplicates: true });
}

export async function listUserNotifications(userId: string, db: DbClient = getPrisma()) {
  return db.notification.findMany({
    where: {
      userId,
      OR: [
        { announcementId: null },
        { announcement: { OR: [{ scheduledAt: null }, { scheduledAt: { lte: new Date() } }] } },
      ],
    },
    include: { event: { select: { id: true, slug: true, title: true } } },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
}

export async function findNotificationById(id: string, db: DbClient = getPrisma()) {
  return db.notification.findUnique({ where: { id } });
}

export async function markNotificationRead(id: string, readAt: Date, db: DbClient = getPrisma()) {
  return db.notification.update({
    where: { id },
    data: { readAt },
  });
}
