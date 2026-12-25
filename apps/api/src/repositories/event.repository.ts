import type { Prisma } from '@prisma/client';
import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function listPublicEvents(
  params: { year?: number; includeAll?: boolean },
  db: DbClient = getPrisma(),
) {
  return db.event.findMany({
    where: {
      ...(params.year ? { year: params.year } : {}),
      ...(params.includeAll
        ? {}
        : { visibility: 'public', status: { in: ['published', 'archived'] } }),
    },
    include: {
      activeThemeSnapshot: true,
    },
    orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function findEventDetailBySlug(slug: string, db: DbClient = getPrisma()) {
  return db.event.findUnique({
    where: { slug },
    include: {
      activeThemeSnapshot: true,
      faqs: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
      scheduleItems: { orderBy: { startsAt: 'asc' } },
      themeSnapshots: { orderBy: { version: 'desc' }, take: 1 },
    },
  });
}

export async function findEventDetailById(id: string, db: DbClient = getPrisma()) {
  return db.event.findUnique({
    where: { id },
    include: {
      activeThemeSnapshot: true,
      faqs: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
      scheduleItems: { orderBy: { startsAt: 'asc' } },
    },
  });
}

export async function createEvent(data: Prisma.EventCreateInput, db: DbClient = getPrisma()) {
  return db.event.create({ data, include: { activeThemeSnapshot: true } });
}

export async function updateEventById(
  id: string,
  data: Prisma.EventUpdateInput,
  db: DbClient = getPrisma(),
) {
  return db.event.update({
    where: { id },
    data,
    include: { activeThemeSnapshot: true },
  });
}

export async function createEventFaq(
  data: Prisma.EventFaqUncheckedCreateInput,
  db: DbClient = getPrisma(),
) {
  return db.eventFaq.create({ data });
}

export async function findFaqById(id: string, db: DbClient = getPrisma()) {
  return db.eventFaq.findUnique({ where: { id } });
}

export async function deleteFaqById(id: string, db: DbClient = getPrisma()) {
  await db.eventFaq.delete({ where: { id } });
}

export async function createScheduleItem(
  data: Prisma.EventScheduleItemUncheckedCreateInput,
  db: DbClient = getPrisma(),
) {
  return db.eventScheduleItem.create({ data });
}

export async function findScheduleItemById(id: string, db: DbClient = getPrisma()) {
  return db.eventScheduleItem.findUnique({ where: { id } });
}

export async function deleteScheduleItemById(id: string, db: DbClient = getPrisma()) {
  await db.eventScheduleItem.delete({ where: { id } });
}
