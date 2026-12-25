import type { GithubCacheStatus, Prisma } from '@prisma/client';
import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function findGithubCache(username: string, db: DbClient = getPrisma()) {
  return db.githubProfileCache.findUnique({
    where: { username: username.trim().toLowerCase() },
  });
}

export async function findGithubCachesByUsernames(
  usernames: string[],
  db: DbClient = getPrisma(),
) {
  const unique = Array.from(new Set(usernames.map((u) => u.trim().toLowerCase()).filter(Boolean)));
  if (unique.length === 0) return [];
  return db.githubProfileCache.findMany({
    where: { username: { in: unique } },
  });
}

export async function upsertGithubCache(
  data: {
    username: string;
    status: GithubCacheStatus;
    profileData: Record<string, unknown>;
    computedScore: number;
    lastError: string | null;
    fetchedAt: Date;
    expiresAt: Date;
  },
  db: DbClient = getPrisma(),
) {
  const normalized = data.username.trim().toLowerCase();
  return db.githubProfileCache.upsert({
    where: { username: normalized },
    create: {
      username: normalized,
      status: data.status,
      profileData: data.profileData as Prisma.InputJsonValue,
      computedScore: data.computedScore,
      lastError: data.lastError,
      fetchedAt: data.fetchedAt,
      expiresAt: data.expiresAt,
    },
    update: {
      status: data.status,
      profileData: data.profileData as Prisma.InputJsonValue,
      computedScore: data.computedScore,
      lastError: data.lastError,
      fetchedAt: data.fetchedAt,
      expiresAt: data.expiresAt,
    },
  });
}
