import type {
  ActorContext,
  CreateTempUserInput,
  SetUserStatusInput,
  UpdateProfileInput,
} from '@jam-atlas/shared';
import { getEnv } from '../config/env.js';
import { enqueueEmailOutboxProcessing } from '../lib/boss.js';
import { ConflictError, NotFoundError } from '../lib/errors.js';
import { generateTemporaryPassword, hashPassword } from '../lib/password.js';
import { getPrisma } from '../lib/prisma.js';
import { encryptOutboxPayload } from '../lib/tokens.js';
import { assertCan } from '../policies/policy.service.js';
import * as outboxRepo from '../repositories/outbox.repository.js';
import * as roleRepo from '../repositories/role.repository.js';
import * as sessionRepo from '../repositories/session.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import { recordAudit } from './audit.service.js';
import type { RequestMeta } from './auth.service.js';

export async function getUserProfile(actor: ActorContext | null, targetUserId: string) {
  assertCan(actor, 'user:read', 'user', null, { ownerUserId: targetUserId });
  const user = await userRepo.findUserWithRolesById(targetUserId);
  if (!user) {
    throw new NotFoundError('Kullanıcı bulunamadı.');
  }
  return user;
}

export async function updateUserProfile(
  actor: ActorContext | null,
  targetUserId: string,
  input: UpdateProfileInput,
  meta: RequestMeta,
) {
  assertCan(actor, 'user:update', 'user', null, { ownerUserId: targetUserId });

  const existing = await userRepo.findUserById(targetUserId);
  if (!existing) {
    throw new NotFoundError('Kullanıcı bulunamadı.');
  }

  const updated = await userRepo.updateUserProfile(targetUserId, {
    fullName: input.fullName,
    phone: input.phone ?? null,
    bio: input.bio ?? null,
  });

  await recordAudit({
    actorUserId: actor!.userId,
    action: 'user.profile.updated',
    resourceType: 'user',
    resourceId: targetUserId,
    outcome: 'success',
    ipAddress: meta.ipAddress,
  });

  return updated;
}

export async function listUsersDirectory(actor: ActorContext | null, eventId?: string | null) {
  assertCan(actor, 'user:list', 'user', eventId ?? null);
  return userRepo.listUsersDirectory();
}

export async function setUserStatus(
  actor: ActorContext | null,
  targetUserId: string,
  input: SetUserStatusInput,
  meta: RequestMeta,
) {
  assertCan(actor, 'user:set_status', 'user', null);

  const existing = await userRepo.findUserById(targetUserId);
  if (!existing) {
    throw new NotFoundError('Kullanıcı bulunamadı.');
  }

  const prisma = getPrisma();
  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    const res = await userRepo.updateUserStatus(targetUserId, input.status, tx);
    let revokedSessions = 0;
    if (input.status === 'inactive') {
      // Hesap pasiflestirildiginde tum aktif oturumlar derhal iptal edilir
      revokedSessions = await sessionRepo.revokeAllUserSessions(targetUserId, now, tx);
    }

    await recordAudit(
      {
        actorUserId: actor!.userId,
        action: 'user.status.changed',
        resourceType: 'user',
        resourceId: targetUserId,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { newStatus: input.status, revokedSessions },
      },
      tx,
    );

    return res;
  });

  return updated;
}

export async function createUserWithTemporaryPassword(
  actor: ActorContext | null,
  input: CreateTempUserInput,
  meta: RequestMeta,
) {
  assertCan(actor, 'user:create_temp', 'user', input.eventId ?? null);

  const normalizedEmail = input.email.toLowerCase();
  const existing = await userRepo.findUserByEmail(normalizedEmail);
  if (existing) {
    throw new ConflictError('Bu e-posta adresi ile kayıtlı kullanıcı zaten var.');
  }

  const roleDef = await roleRepo.findRoleDefinitionByCode(input.roleCode);
  if (!roleDef) {
    throw new NotFoundError('Belirtilen rol tanımı bulunamadı.');
  }

  const env = getEnv();
  const prisma = getPrisma();
  const tempPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(tempPassword);

  const encryptedPayload = encryptOutboxPayload(
    {
      fullName: input.fullName,
      temporaryPassword: tempPassword,
      loginUrl: `${env.APP_ORIGIN}/login`,
    },
    env.OUTBOX_ENCRYPTION_KEY,
  );

  const { user, outbox } = await prisma.$transaction(async (tx) => {
    const createdUser = await userRepo.createUser(
      {
        email: normalizedEmail,
        fullName: input.fullName,
        status: 'active',
        mustChangePassword: true,
        passwordHash,
      },
      tx,
    );

    await roleRepo.createRoleAssignment(
      {
        userId: createdUser.id,
        roleCode: input.roleCode,
        eventId: roleDef.scope === 'global' ? null : (input.eventId ?? null),
        assignedBy: actor!.userId,
      },
      tx,
    );

    const createdOutbox = await outboxRepo.createEmailOutbox(
      {
        recipientEmail: normalizedEmail,
        templateKey: 'temporary_password',
        subject: 'Jam Atlas — Hesabınız Oluşturuldu (Geçici Parola)',
        encryptedPayload,
      },
      tx,
    );

    await recordAudit(
      {
        actorUserId: actor!.userId,
        action: 'user.created_temp',
        resourceType: 'user',
        resourceId: createdUser.id,
        eventId: input.eventId ?? null,
        outcome: 'success',
        ipAddress: meta.ipAddress,
        metadata: { roleCode: input.roleCode },
      },
      tx,
    );

    return { user: createdUser, outbox: createdOutbox };
  });

  await enqueueEmailOutboxProcessing(outbox.id);

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    status: user.status,
    mustChangePassword: user.mustChangePassword,
  };
}
