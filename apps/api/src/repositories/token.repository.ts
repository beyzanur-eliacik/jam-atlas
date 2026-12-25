import type { TokenPurpose } from '@prisma/client';
import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

/**
 * Ayni kullanici ve amac icin onceki kullanilmamis tokenlari gecersiz kilar
 * ve yeni token kaydini olusturur (kismi UNIQUE indeks ile uyumlu).
 */
export async function issueOneTimeToken(
  params: {
    userId: string;
    purpose: TokenPurpose;
    tokenHash: string;
    expiresAt: Date;
    now: Date;
  },
  db: DbClient = getPrisma(),
): Promise<void> {
  await db.oneTimeToken.updateMany({
    where: {
      userId: params.userId,
      purpose: params.purpose,
      usedAt: null,
    },
    data: {
      usedAt: params.now,
    },
  });

  await db.oneTimeToken.create({
    data: {
      userId: params.userId,
      purpose: params.purpose,
      tokenHash: params.tokenHash,
      expiresAt: params.expiresAt,
      createdAt: params.now,
    },
  });
}

/**
 * Tek kullanimlik tokeni atomik UPDATE ile tuketir; es zamanli iki istekten
 * yalnizca biri tokeni basariyla kullanabilir.
 */
export async function consumeOneTimeTokenAtomic(
  params: {
    tokenHash: string;
    purpose: TokenPurpose;
    now: Date;
  },
  db: DbClient = getPrisma(),
): Promise<{ userId: string } | null> {
  const updated = await db.$queryRaw<Array<{ user_id: string }>>`
    UPDATE "one_time_tokens"
    SET "used_at" = ${params.now}
    WHERE "token_hash" = ${params.tokenHash}
      AND "purpose" = ${params.purpose}::"TokenPurpose"
      AND "used_at" IS NULL
      AND "expires_at" > ${params.now}
    RETURNING "user_id"
  `;

  const row = updated[0];
  return row ? { userId: row.user_id } : null;
}
