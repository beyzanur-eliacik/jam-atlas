import type {
  ActorContext,
  BuiltinRoleCode,
  PolicyAction,
  PolicyResource,
  PolicyResourceContext,
} from '@jam-atlas/shared';
import { ForbiddenError } from '../lib/errors.js';
import { PERMISSION_MATRIX } from './permission-matrix.js';

function isBuiltinRole(roleCode: string): roleCode is BuiltinRoleCode {
  return Object.prototype.hasOwnProperty.call(PERMISSION_MATRIX, roleCode);
}

/**
 * Tek yetkilendirme giris noktasi. Varsayilan karar DENY dir.
 * Route'larda degil, service katmani girislerinde cagirilir.
 */
export function can(
  actor: ActorContext | null,
  action: PolicyAction,
  resource: PolicyResource,
  eventId: string | null = null,
  context?: PolicyResourceContext,
): boolean {
  if (!actor || actor.status !== 'active') {
    return false;
  }

  for (const assignment of actor.roles) {
    if (!isBuiltinRole(assignment.roleCode)) {
      continue;
    }

    const rules = PERMISSION_MATRIX[assignment.roleCode];
    for (const rule of rules) {
      if (rule.action !== action || rule.resource !== resource) {
        continue;
      }

      if (rule.scope === 'global') {
        if (assignment.eventId === null) {
          return true;
        }
        continue;
      }

      if (rule.scope === 'own') {
        if (context?.ownerUserId && context.ownerUserId === actor.userId) {
          return true;
        }
        continue;
      }

      if (rule.scope === 'event') {
        // Etkinlik kapsamli kurallar mutlaka gecerli bir eventId eslesmesi gerektirir
        if (!eventId || assignment.eventId !== eventId) {
          continue;
        }
        // Organizator yalnizca etkinlik rollerini atayabilir/kaldirabilir; global system_admin atayamaz
        if (
          (action === 'role_assignment:assign' || action === 'role_assignment:revoke') &&
          context?.targetRoleCode === 'system_admin'
        ) {
          continue;
        }
        return true;
      }
    }
  }

  return false;
}

export function assertCan(
  actor: ActorContext | null,
  action: PolicyAction,
  resource: PolicyResource,
  eventId: string | null = null,
  context?: PolicyResourceContext,
): void {
  if (!can(actor, action, resource, eventId, context)) {
    throw new ForbiddenError('Bu islem icin yetkiniz bulunmuyor.');
  }
}
