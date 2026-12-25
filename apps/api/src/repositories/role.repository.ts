import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function listRoleDefinitions(db: DbClient = getPrisma()) {
  return db.roleDefinition.findMany({
    orderBy: { createdAt: 'asc' },
  });
}

export async function findRoleDefinitionByCode(code: string, db: DbClient = getPrisma()) {
  return db.roleDefinition.findUnique({ where: { code } });
}

export async function listEvents(db: DbClient = getPrisma()) {
  return db.event.findMany({
    select: { id: true, slug: true, title: true, status: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });
}

export async function findEventById(eventId: string, db: DbClient = getPrisma()) {
  return db.event.findUnique({
    where: { id: eventId },
    select: { id: true, slug: true, title: true, status: true },
  });
}

export async function listRoleAssignmentsByEvent(eventId: string, db: DbClient = getPrisma()) {
  return db.roleAssignment.findMany({
    where: { eventId },
    select: {
      id: true,
      userId: true,
      roleCode: true,
      eventId: true,
      assignedBy: true,
      createdAt: true,
      user: { select: { id: true, email: true, fullName: true, status: true } },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function findRoleAssignmentById(id: string, db: DbClient = getPrisma()) {
  return db.roleAssignment.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      roleCode: true,
      eventId: true,
    },
  });
}

export async function createRoleAssignment(
  data: {
    userId: string;
    roleCode: string;
    eventId: string | null;
    assignedBy: string | null;
  },
  db: DbClient = getPrisma(),
) {
  return db.roleAssignment.create({
    data: {
      userId: data.userId,
      roleCode: data.roleCode,
      eventId: data.eventId,
      assignedBy: data.assignedBy,
    },
    select: {
      id: true,
      userId: true,
      roleCode: true,
      eventId: true,
      assignedBy: true,
      createdAt: true,
      user: { select: { id: true, email: true, fullName: true, status: true } },
    },
  });
}

export async function deleteRoleAssignment(id: string, db: DbClient = getPrisma()): Promise<void> {
  await db.roleAssignment.delete({ where: { id } });
}
