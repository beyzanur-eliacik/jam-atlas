import type { Prisma } from '@prisma/client';
import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function listThemeSnapshotsByEvent(eventId: string, db: DbClient = getPrisma()) {
  return db.eventThemeSnapshot.findMany({
    where: { eventId },
    orderBy: { version: 'desc' },
  });
}

export async function findThemeSnapshotById(id: string, db: DbClient = getPrisma()) {
  return db.eventThemeSnapshot.findUnique({ where: { id } });
}

export async function getNextThemeVersion(
  eventId: string,
  db: DbClient = getPrisma(),
): Promise<number> {
  const latest = await db.eventThemeSnapshot.findFirst({
    where: { eventId },
    orderBy: { version: 'desc' },
    select: { version: true },
  });
  return (latest?.version ?? 0) + 1;
}

export async function createThemeSnapshot(
  data: Prisma.EventThemeSnapshotUncheckedCreateInput,
  db: DbClient = getPrisma(),
) {
  return db.eventThemeSnapshot.create({ data });
}
