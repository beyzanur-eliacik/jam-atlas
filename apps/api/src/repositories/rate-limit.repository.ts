import { getPrisma } from '../lib/prisma.js';

export interface RateLimitCheckResult {
  blocked: boolean;
  retryAfterSeconds: number;
}

export async function isRateLimitBlocked(
  bucketKeys: string[],
  now: Date,
): Promise<RateLimitCheckResult> {
  if (bucketKeys.length === 0) {
    return { blocked: false, retryAfterSeconds: 0 };
  }

  const prisma = getPrisma();
  const rows = await prisma.authRateLimit.findMany({
    where: {
      bucketKey: { in: bucketKeys },
      blockedUntil: { gt: now },
    },
    select: { blockedUntil: true },
  });

  if (rows.length === 0) {
    return { blocked: false, retryAfterSeconds: 0 };
  }

  const maxUntil = Math.max(...rows.map((r) => r.blockedUntil?.getTime() ?? 0));
  const retryAfterSeconds = Math.max(1, Math.ceil((maxUntil - now.getTime()) / 1000));
  return { blocked: true, retryAfterSeconds };
}

export async function incrementRateLimitBucket(params: {
  bucketKey: string;
  maxAttempts: number;
  windowMinutes: number;
  now: Date;
}): Promise<void> {
  const prisma = getPrisma();
  const nextWindow = new Date(params.now.getTime() + params.windowMinutes * 60 * 1000);

  await prisma.$executeRaw`
    INSERT INTO "auth_rate_limits" ("bucket_key", "fail_count", "window_expires_at", "blocked_until")
    VALUES (
      ${params.bucketKey},
      1,
      ${nextWindow},
      CASE WHEN 1 >= ${params.maxAttempts} THEN ${nextWindow} ELSE NULL END
    )
    ON CONFLICT ("bucket_key") DO UPDATE SET
      "fail_count" = CASE
        WHEN "auth_rate_limits"."window_expires_at" <= ${params.now} THEN 1
        ELSE "auth_rate_limits"."fail_count" + 1
      END,
      "window_expires_at" = CASE
        WHEN "auth_rate_limits"."window_expires_at" <= ${params.now} THEN ${nextWindow}
        ELSE "auth_rate_limits"."window_expires_at"
      END,
      "blocked_until" = CASE
        WHEN (
          CASE
            WHEN "auth_rate_limits"."window_expires_at" <= ${params.now} THEN 1
            ELSE "auth_rate_limits"."fail_count" + 1
          END
        ) >= ${params.maxAttempts}
        THEN ${nextWindow}
        ELSE NULL
      END
  `;
}

export async function clearRateLimitBuckets(bucketKeys: string[]): Promise<void> {
  if (bucketKeys.length === 0) return;
  const prisma = getPrisma();
  await prisma.authRateLimit.deleteMany({
    where: { bucketKey: { in: bucketKeys } },
  });
}
