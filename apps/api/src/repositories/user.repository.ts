import type { Prisma, User, UserStatus } from '@prisma/client';
import { getPrisma } from '../lib/prisma.js';

export type DbClient = Prisma.TransactionClient | ReturnType<typeof getPrisma>;

export async function findUserByEmail(
  email: string,
  db: DbClient = getPrisma(),
): Promise<User | null> {
  return db.user.findUnique({ where: { email: email.toLowerCase() } });
}

export async function findUserById(id: string, db: DbClient = getPrisma()): Promise<User | null> {
  return db.user.findUnique({ where: { id } });
}

export async function findUserWithRolesById(id: string, db: DbClient = getPrisma()) {
  return db.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      bio: true,
      status: true,
      mustChangePassword: true,
      createdAt: true,
      updatedAt: true,
      roleAssignments: {
        select: {
          id: true,
          roleCode: true,
          eventId: true,
          event: { select: { id: true, slug: true, title: true, status: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });
}

export async function listUsersDirectory(db: DbClient = getPrisma()) {
  return db.user.findMany({
    select: {
      id: true,
      email: true,
      fullName: true,
      status: true,
      mustChangePassword: true,
      createdAt: true,
      roleAssignments: {
        select: {
          id: true,
          roleCode: true,
          eventId: true,
          event: { select: { id: true, slug: true, title: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function createUser(
  data: {
    email: string;
    fullName: string;
    phone?: string | null;
    bio?: string | null;
    status?: UserStatus;
    mustChangePassword?: boolean;
    passwordHash: string;
  },
  db: DbClient = getPrisma(),
): Promise<User> {
  return db.user.create({
    data: {
      email: data.email.toLowerCase(),
      fullName: data.fullName,
      phone: data.phone ?? null,
      bio: data.bio ?? null,
      status: data.status ?? 'active',
      mustChangePassword: data.mustChangePassword ?? false,
      passwordHash: data.passwordHash,
    },
  });
}

export async function updateUserProfile(
  userId: string,
  data: { fullName: string; phone?: string | null; bio?: string | null },
  db: DbClient = getPrisma(),
) {
  return db.user.update({
    where: { id: userId },
    data: {
      fullName: data.fullName,
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
      ...(data.bio !== undefined ? { bio: data.bio } : {}),
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      bio: true,
      status: true,
      mustChangePassword: true,
      updatedAt: true,
    },
  });
}

export async function updateUserPassword(
  userId: string,
  passwordHash: string,
  mustChangePassword: boolean,
  db: DbClient = getPrisma(),
): Promise<void> {
  await db.user.update({
    where: { id: userId },
    data: { passwordHash, mustChangePassword },
  });
}

export async function updateUserStatus(
  userId: string,
  status: UserStatus,
  db: DbClient = getPrisma(),
) {
  return db.user.update({
    where: { id: userId },
    data: { status },
    select: {
      id: true,
      email: true,
      fullName: true,
      status: true,
      mustChangePassword: true,
    },
  });
}
