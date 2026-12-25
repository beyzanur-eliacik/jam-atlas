import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function createSession(
  data: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    ipAddress?: string | null;
    userAgent?: string | null;
  },
  db: DbClient = getPrisma(),
) {
  return db.session.create({
    data: {
      userId: data.userId,
      tokenHash: data.tokenHash,
      expiresAt: data.expiresAt,
      ipAddress: data.ipAddress ?? null,
      userAgent: data.userAgent ?? null,
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      createdAt: true,
    },
  });
}

export async function findActiveSessionWithUserByTokenHash(
  tokenHash: string,
  now: Date,
  db: DbClient = getPrisma(),
) {
  return db.session.findFirst({
    where: {
      tokenHash,
      revokedAt: null,
      expiresAt: { gt: now },
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          status: true,
          mustChangePassword: true,
          roleAssignments: {
            select: {
              roleCode: true,
              eventId: true,
            },
          },
        },
      },
    },
  });
}

export async function touchSession(
  sessionId: string,
  now: Date,
  db: DbClient = getPrisma(),
): Promise<void> {
  await db.session.update({
    where: { id: sessionId },
    data: { lastSeenAt: now },
  });
}

export async function listUserSessions(userId: string, db: DbClient = getPrisma()) {
  return db.session.findMany({
    where: { userId },
    select: {
      id: true,
      ipAddress: true,
      userAgent: true,
      expiresAt: true,
      revokedAt: true,
      lastSeenAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function findSessionById(sessionId: string, db: DbClient = getPrisma()) {
  return db.session.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      userId: true,
      revokedAt: true,
      expiresAt: true,
    },
  });
}

export async function revokeSessionById(
  sessionId: string,
  now: Date,
  db: DbClient = getPrisma(),
): Promise<void> {
  await db.session.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: now },
  });
}

export async function revokeSessionByTokenHash(
  tokenHash: string,
  now: Date,
  db: DbClient = getPrisma(),
): Promise<void> {
  await db.session.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: now },
  });
}

export async function revokeAllUserSessions(
  userId: string,
  now: Date,
  db: DbClient = getPrisma(),
): Promise<number> {
  const result = await db.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: now },
  });
  return result.count;
}
