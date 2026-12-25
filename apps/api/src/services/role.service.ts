import type { ActorContext, AssignRoleInput } from '@jam-atlas/shared';
import { Prisma } from '@prisma/client';
import { ConflictError, NotFoundError, ValidationError } from '../lib/errors.js';
import { assertCan } from '../policies/policy.service.js';
import * as roleRepo from '../repositories/role.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import { recordAudit } from './audit.service.js';
import type { RequestMeta } from './auth.service.js';

export async function listRoleDefinitions(actor: ActorContext | null, eventId?: string | null) {
  assertCan(actor, 'role_assignment:list', 'role_assignment', eventId ?? null);
  return roleRepo.listRoleDefinitions();
}

export async function listAccessibleEvents(actor: ActorContext | null) {
  if (!actor) return [];
  const allEvents = await roleRepo.listEvents();
  const isGlobalAdmin = actor.roles.some(
    (r) => r.roleCode === 'system_admin' && r.eventId === null,
  );
  if (isGlobalAdmin) {
    return allEvents;
  }
  const allowedIds = new Set(actor.roles.map((r) => r.eventId).filter(Boolean));
  return allEvents.filter((evt) => allowedIds.has(evt.id));
}

export async function listEventRoleAssignments(actor: ActorContext | null, eventId: string) {
  assertCan(actor, 'role_assignment:list', 'role_assignment', eventId);

  const event = await roleRepo.findEventById(eventId);
  if (!event) {
    throw new NotFoundError('Etkinlik bulunamadı.');
  }

  return roleRepo.listRoleAssignmentsByEvent(eventId);
}

export async function assignRole(
  actor: ActorContext | null,
  input: AssignRoleInput,
  meta: RequestMeta,
) {
  const eventId = input.eventId ?? null;
  assertCan(actor, 'role_assignment:assign', 'role_assignment', eventId, {
    targetRoleCode: input.roleCode,
  });

  const [targetUser, roleDef] = await Promise.all([
    userRepo.findUserById(input.userId),
    roleRepo.findRoleDefinitionByCode(input.roleCode),
  ]);

  if (!targetUser) {
    throw new NotFoundError('Kullanıcı bulunamadı.');
  }
  if (!roleDef) {
    throw new NotFoundError('Rol tanımı bulunamadı.');
  }

  if (roleDef.scope === 'global' && eventId !== null) {
    throw new ValidationError(`"${roleDef.code}" global bir roldür, etkinliğe özel atanamaz.`);
  }
  if (roleDef.scope === 'event' && eventId === null) {
    throw new ValidationError(`"${roleDef.code}" etkinlik rolüdür, bir etkinlik belirtilmelidir.`);
  }

  if (eventId !== null) {
    const event = await roleRepo.findEventById(eventId);
    if (!event) {
      throw new NotFoundError('Etkinlik bulunamadı.');
    }
  }

  try {
    const created = await roleRepo.createRoleAssignment({
      userId: input.userId,
      roleCode: input.roleCode,
      eventId,
      assignedBy: actor!.userId,
    });

    await recordAudit({
      actorUserId: actor!.userId,
      action: 'role.assigned',
      resourceType: 'role_assignment',
      resourceId: created.id,
      eventId,
      outcome: 'success',
      ipAddress: meta.ipAddress,
      metadata: { targetUserId: input.userId, roleCode: input.roleCode },
    });

    return created;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ConflictError('Bu kullanıcıya aynı bağlamda bu rol zaten atanmış.');
    }
    throw err;
  }
}

export async function revokeRole(
  actor: ActorContext | null,
  assignmentId: string,
  meta: RequestMeta,
): Promise<void> {
  const assignment = await roleRepo.findRoleAssignmentById(assignmentId);
  if (!assignment) {
    assertCan(actor, 'role_assignment:revoke', 'role_assignment', null);
    throw new NotFoundError('Rol ataması bulunamadı.');
  }

  assertCan(actor, 'role_assignment:revoke', 'role_assignment', assignment.eventId, {
    targetRoleCode: assignment.roleCode,
  });

  await roleRepo.deleteRoleAssignment(assignment.id);

  await recordAudit({
    actorUserId: actor!.userId,
    action: 'role.revoked',
    resourceType: 'role_assignment',
    resourceId: assignment.id,
    eventId: assignment.eventId,
    outcome: 'success',
    ipAddress: meta.ipAddress,
    metadata: { targetUserId: assignment.userId, roleCode: assignment.roleCode },
  });
}
