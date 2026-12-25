import type {
  ActivateAccountInput,
  ActorContext,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '@jam-atlas/shared';
import { getEnv } from '../config/env.js';
import { enqueueEmailOutboxProcessing } from '../lib/boss.js';
import { RateLimitError, UnauthorizedError, ValidationError } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { getPrisma } from '../lib/prisma.js';
import { encryptOutboxPayload, generateOpaqueToken, hashToken } from '../lib/tokens.js';
import { assertCan } from '../policies/policy.service.js';
import * as outboxRepo from '../repositories/outbox.repository.js';
import * as rateLimitRepo from '../repositories/rate-limit.repository.js';
import * as sessionRepo from '../repositories/session.repository.js';
import * as tokenRepo from '../repositories/token.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import { recordAudit } from './audit.service.js';

export interface RequestMeta {
  ipAddress: string;
  userAgent: string | null;
}

export async function resolveSession(rawSessionToken: string): Promise<{
  sessionId: string;
  actor: ActorContext;
  fullName: string;
} | null> {
  const tokenHash = hashToken(rawSessionToken);
  const now = new Date();
  const session = await sessionRepo.findActiveSessionWithUserByTokenHash(tokenHash, now);

  if (!session || session.user.status !== 'active') {
    return null;
  }

  // Oturum son gorulme zamanini guncelle (hatada istegi dusurme)
  await sessionRepo.touchSession(session.id, now).catch(() => {});

  return {
    sessionId: session.id,
    fullName: session.user.fullName,
    actor: {
      userId: session.user.id,
      email: session.user.email,
      status: session.user.status,
      mustChangePassword: session.user.mustChangePassword,
      roles: session.user.roleAssignments.map((r) => ({
        roleCode: r.roleCode,
        eventId: r.eventId,
      })),
    },
  };
}

export async function registerUser(
  input: RegisterInput,
  meta: RequestMeta,
): Promise<{ message: string }> {
  const env = getEnv();
  const prisma = getPrisma();
  const normalizedEmail = input.email.toLowerCase();

  const existing = await userRepo.findUserByEmail(normalizedEmail);
  if (existing) {
    // Kullanici varligini sizdirmamak icin ayni genel mesaj donulur
    await recordAudit({
      actorUserId: null,
      action: 'auth.register.duplicate_ignored',
      resourceType: 'user',
      outcome: 'failure',
      ipAddress: meta.ipAddress,
    });
    return {
      message: 'Kayıt talebiniz alındı. Aktivasyon bağlantısı e-posta adresinize gönderildi.',
    };
  }

  const passwordHash = await hashPassword(input.password);
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.ACTIVATION_TOKEN_TTL_HOURS * 3600 * 1000);
  const activationUrl = `${env.APP_ORIGIN}/activate?token=${encodeURIComponent(rawToken)}`;

  const encryptedPayload = encryptOutboxPayload(
    {
      fullName: input.fullName,
      actionUrl: activationUrl,
      expiresHours: env.ACTIVATION_TOKEN_TTL_HOURS,
    },
    env.OUTBOX_ENCRYPTION_KEY,
  );

  const outbox = await prisma.$transaction(async (tx) => {
    const user = await userRepo.createUser(
      {
        email: normalizedEmail,
        fullName: input.fullName,
        phone: input.phone || null,
        status: 'inactive',
        mustChangePassword: false,
        passwordHash,
      },
      tx,
    );

    await tx.roleAssignment.create({
      data: {
        userId: user.id,
        roleCode: 'applicant',
        eventId: null,
      },
    });

    await tokenRepo.issueOneTimeToken(
      {
        userId: user.id,
        purpose: 'activation',
        tokenHash,
        expiresAt,
        now,
      },
      tx,
    );

    const createdOutbox = await outboxRepo.createEmailOutbox(
      {
        recipientEmail: normalizedEmail,
        templateKey: 'account_activation',
        subject: 'Jam Atlas — Hesabınızı Etkinleştirin',
        encryptedPayload,
      },
      tx,
    );

    await recordAudit(
      {
        actorUserId: user.id,
        action: 'auth.register',
        resourceType: 'user',
        resourceId: user.id,
        outcome: 'success',
        ipAddress: meta.ipAddress,
      },
      tx,
    );

    return createdOutbox;
  });

  await enqueueEmailOutboxProcessing(outbox.id);

  return {
    message: 'Kayıt talebiniz alındı. Aktivasyon bağlantısı e-posta adresinize gönderildi.',
  };
}

export async function activateAccount(
  input: ActivateAccountInput,
  meta: RequestMeta,
): Promise<{ message: string }> {
  const prisma = getPrisma();
  const tokenHash = hashToken(input.token);
  const now = new Date();

  const activatedUserId = await prisma.$transaction(async (tx) => {
    const consumed = await tokenRepo.consumeOneTimeTokenAtomic(
      { tokenHash, purpose: 'activation', now },
      tx,
    );
    if (!consumed) {
      return null;
    }

    await userRepo.updateUserStatus(consumed.userId, 'active', tx);
    await recordAudit(
      {
        actorUserId: consumed.userId,
        action: 'auth.activate',
        resourceType: 'user',
        resourceId: consumed.userId,
        outcome: 'success',
        ipAddress: meta.ipAddress,
      },
      tx,
    );

    return consumed.userId;
  });

  if (!activatedUserId) {
    await recordAudit({
      action: 'auth.activate',
      resourceType: 'one_time_token',
      outcome: 'failure',
      ipAddress: meta.ipAddress,
    });
    throw new ValidationError('Aktivasyon bağlantısı geçersiz veya süresi dolmuş.');
  }

  return { message: 'Hesabınız başarıyla etkinleştirildi. Artık giriş yapabilirsiniz.' };
}

export async function login(input: LoginInput, meta: RequestMeta) {
  const env = getEnv();
  const now = new Date();
  const normalizedEmail = input.email.toLowerCase();
  const emailBucket = `login:email:${normalizedEmail}`;
  const ipBucket = `login:ip:${meta.ipAddress}`;

  const rateCheck = await rateLimitRepo.isRateLimitBlocked([emailBucket, ipBucket], now);
  if (rateCheck.blocked) {
    await recordAudit({
      action: 'auth.login.rate_limited',
      resourceType: 'session',
      outcome: 'denied',
      ipAddress: meta.ipAddress,
      metadata: { retryAfterSeconds: rateCheck.retryAfterSeconds },
    });
    throw new RateLimitError(
      `Çok fazla başarısız giriş denemesi. Lütfen ${rateCheck.retryAfterSeconds} saniye sonra tekrar deneyin.`,
    );
  }

  const user = await userRepo.findUserByEmail(normalizedEmail);
  // Kullanici yoksa bile Argon2id suresi kadar dogrulama yaparak timing sizintisini azalt
  const passwordValid = await verifyPassword(user?.passwordHash ?? null, input.password);

  if (!user || !passwordValid || user.status !== 'active') {
    await rateLimitRepo.incrementRateLimitBucket({
      bucketKey: emailBucket,
      maxAttempts: env.AUTH_RATE_LIMIT_MAX_ATTEMPTS,
      windowMinutes: env.AUTH_RATE_LIMIT_WINDOW_MINUTES,
      now,
    });
    await rateLimitRepo.incrementRateLimitBucket({
      bucketKey: ipBucket,
      maxAttempts: env.AUTH_RATE_LIMIT_MAX_ATTEMPTS * 3,
      windowMinutes: env.AUTH_RATE_LIMIT_WINDOW_MINUTES,
      now,
    });

    await recordAudit({
      actorUserId: user?.id ?? null,
      action: 'auth.login.failed',
      resourceType: 'session',
      outcome: 'failure',
      ipAddress: meta.ipAddress,
      metadata: {
        reason: !user
          ? 'invalid_credentials'
          : user.status !== 'active'
            ? 'inactive'
            : 'invalid_credentials',
      },
    });

    throw new UnauthorizedError('E-posta veya parola hatalı.');
  }

  await rateLimitRepo.clearRateLimitBuckets([emailBucket]);

  const rawSessionToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawSessionToken);
  const expiresAt = new Date(now.getTime() + env.SESSION_TTL_HOURS * 3600 * 1000);

  const session = await sessionRepo.createSession({
    userId: user.id,
    tokenHash,
    expiresAt,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  const fullUser = await userRepo.findUserWithRolesById(user.id);

  await recordAudit({
    actorUserId: user.id,
    action: 'auth.login.success',
    resourceType: 'session',
    resourceId: session.id,
    outcome: 'success',
    ipAddress: meta.ipAddress,
  });

  return {
    sessionId: session.id,
    rawSessionToken,
    expiresAt,
    user: fullUser,
  };
}

export async function logout(
  rawSessionToken: string | undefined,
  actor: ActorContext | null,
  meta: RequestMeta,
): Promise<void> {
  if (!rawSessionToken) return;
  const now = new Date();
  await sessionRepo.revokeSessionByTokenHash(hashToken(rawSessionToken), now);
  if (actor) {
    await recordAudit({
      actorUserId: actor.userId,
      action: 'auth.logout',
      resourceType: 'session',
      outcome: 'success',
      ipAddress: meta.ipAddress,
    });
  }
}

export async function logoutAllSessions(
  actor: ActorContext | null,
  meta: RequestMeta,
): Promise<{ revokedCount: number }> {
  assertCan(actor, 'session:revoke', 'session', null, { ownerUserId: actor?.userId });
  const now = new Date();
  const revokedCount = await sessionRepo.revokeAllUserSessions(actor!.userId, now);

  await recordAudit({
    actorUserId: actor!.userId,
    action: 'auth.logout_all',
    resourceType: 'session',
    outcome: 'success',
    ipAddress: meta.ipAddress,
    metadata: { revokedCount },
  });

  return { revokedCount };
}

export async function listUserSessions(actor: ActorContext | null, targetUserId: string) {
  assertCan(actor, 'session:list', 'session', null, { ownerUserId: targetUserId });
  return sessionRepo.listUserSessions(targetUserId);
}

export async function revokeSessionById(
  actor: ActorContext | null,
  sessionId: string,
  meta: RequestMeta,
): Promise<void> {
  const session = await sessionRepo.findSessionById(sessionId);
  if (!session) {
    // IDOR durumunda kayit varligini ya da sahipligini sizdirmamak icin once policy/notfound sirasi
    assertCan(actor, 'session:revoke', 'session', null, {});
    return;
  }

  assertCan(actor, 'session:revoke', 'session', null, { ownerUserId: session.userId });
  await sessionRepo.revokeSessionById(session.id, new Date());

  await recordAudit({
    actorUserId: actor!.userId,
    action: 'auth.session.revoked',
    resourceType: 'session',
    resourceId: session.id,
    outcome: 'success',
    ipAddress: meta.ipAddress,
  });
}

export async function changePassword(
  actor: ActorContext | null,
  input: ChangePasswordInput,
  meta: RequestMeta,
) {
  if (!actor) {
    throw new UnauthorizedError('Kimlik dogrulamasi gerekiyor.');
  }
  assertCan(actor, 'user:update', 'user', null, { ownerUserId: actor.userId });

  const env = getEnv();
  const prisma = getPrisma();
  const user = await userRepo.findUserById(actor.userId);
  if (!user || user.status !== 'active') {
    throw new UnauthorizedError('Oturum gecersiz.');
  }

  const validCurrent = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!validCurrent) {
    await recordAudit({
      actorUserId: actor.userId,
      action: 'auth.password.change_failed',
      resourceType: 'user',
      resourceId: actor.userId,
      outcome: 'failure',
      ipAddress: meta.ipAddress,
    });
    throw new UnauthorizedError('Mevcut parola hatalı.');
  }

  if (input.currentPassword === input.newPassword) {
    throw new ValidationError('Yeni parola mevcut parola ile aynı olamaz.');
  }

  const newHash = await hashPassword(input.newPassword);
  const now = new Date();
  const rawSessionToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawSessionToken);
  const expiresAt = new Date(now.getTime() + env.SESSION_TTL_HOURS * 3600 * 1000);

  const newSession = await prisma.$transaction(async (tx) => {
    await userRepo.updateUserPassword(actor.userId, newHash, false, tx);
    // Mevcut tum oturumlari iptal et
    const revokedCount = await sessionRepo.revokeAllUserSessions(actor.userId, now, tx);
    // Aktif kullanici icin yeni dondurulmus oturum ac
    const createdSession = await sessionRepo.createSession(
      {
        userId: actor.userId,
        tokenHash,
        expiresAt,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      tx,
    );

    await recordAudit(
      {
        actorUserId: actor.userId,
        action: 'auth.password.changed',
        resourceType: 'user',
        resourceId: actor.userId,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { revokedSessions: revokedCount },
      },
      tx,
    );

    return createdSession;
  });

  const fullUser = await userRepo.findUserWithRolesById(actor.userId);
  return { sessionId: newSession.id, rawSessionToken, expiresAt, user: fullUser };
}

export async function requestPasswordReset(
  email: string,
  meta: RequestMeta,
): Promise<{ message: string }> {
  const env = getEnv();
  const prisma = getPrisma();
  const normalizedEmail = email.toLowerCase();
  const genericMessage =
    'Eğer bu e-posta adresine kayıtlı etkin bir hesap varsa şifre sıfırlama bağlantısı gönderilmiştir.';

  const user = await userRepo.findUserByEmail(normalizedEmail);
  if (!user || user.status !== 'active') {
    await recordAudit({
      action: 'auth.password.reset_requested_ignored',
      resourceType: 'one_time_token',
      outcome: 'failure',
      ipAddress: meta.ipAddress,
    });
    return { message: genericMessage };
  }

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.RESET_TOKEN_TTL_MINUTES * 60 * 1000);
  const resetUrl = `${env.APP_ORIGIN}/reset-password?token=${encodeURIComponent(rawToken)}`;

  const encryptedPayload = encryptOutboxPayload(
    {
      fullName: user.fullName,
      actionUrl: resetUrl,
      expiresMinutes: env.RESET_TOKEN_TTL_MINUTES,
    },
    env.OUTBOX_ENCRYPTION_KEY,
  );

  const outbox = await prisma.$transaction(async (tx) => {
    await tokenRepo.issueOneTimeToken(
      {
        userId: user.id,
        purpose: 'reset',
        tokenHash,
        expiresAt,
        now,
      },
      tx,
    );

    const createdOutbox = await outboxRepo.createEmailOutbox(
      {
        recipientEmail: user.email,
        templateKey: 'password_reset',
        subject: 'Jam Atlas — Parola Sıfırlama Talebi',
        encryptedPayload,
      },
      tx,
    );

    await recordAudit(
      {
        actorUserId: user.id,
        action: 'auth.password.reset_requested',
        resourceType: 'one_time_token',
        outcome: 'success',
        ipAddress: meta.ipAddress,
      },
      tx,
    );

    return createdOutbox;
  });

  await enqueueEmailOutboxProcessing(outbox.id);
  return { message: genericMessage };
}

export async function resetPassword(
  input: ResetPasswordInput,
  meta: RequestMeta,
): Promise<{ message: string }> {
  const prisma = getPrisma();
  const tokenHash = hashToken(input.token);
  const newHash = await hashPassword(input.newPassword);
  const now = new Date();

  const resetUserId = await prisma.$transaction(async (tx) => {
    const consumed = await tokenRepo.consumeOneTimeTokenAtomic(
      { tokenHash, purpose: 'reset', now },
      tx,
    );
    if (!consumed) {
      return null;
    }

    await userRepo.updateUserPassword(consumed.userId, newHash, false, tx);
    const revokedCount = await sessionRepo.revokeAllUserSessions(consumed.userId, now, tx);

    await recordAudit(
      {
        actorUserId: consumed.userId,
        action: 'auth.password.reset_completed',
        resourceType: 'user',
        resourceId: consumed.userId,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { revokedSessions: revokedCount },
      },
      tx,
    );

    return consumed.userId;
  });

  if (!resetUserId) {
    await recordAudit({
      action: 'auth.password.reset_failed',
      resourceType: 'one_time_token',
      outcome: 'failure',
      ipAddress: meta.ipAddress,
    });
    throw new ValidationError('Şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş.');
  }

  return { message: 'Parolanız güncellendi. Yeni parolanızla giriş yapabilirsiniz.' };
}
