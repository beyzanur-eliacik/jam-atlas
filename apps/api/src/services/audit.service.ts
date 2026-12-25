import type { AuditOutcome, Prisma } from '@prisma/client';
import type { ActorContext } from '@jam-atlas/shared';
import { assertCan } from '../policies/policy.service.js';
import * as auditRepo from '../repositories/audit.repository.js';
import type { DbClient } from '../repositories/user.repository.js';

const FORBIDDEN_METADATA_KEYS = new Set([
  'password',
  'currentpassword',
  'newpassword',
  'temporarypassword',
  'passwordhash',
  'token',
  'rawtoken',
  'resettoken',
  'activationtoken',
  'csrftoken',
  'tokenhash',
  'secret',
  'cookie',
  'authorization',
]);

function sanitizeMetadata(input: Record<string, unknown> | undefined): Prisma.InputJsonValue {
  if (!input) return {};
  const clean: Record<string, Prisma.InputJsonValue> = {};

  for (const [key, value] of Object.entries(input)) {
    if (FORBIDDEN_METADATA_KEYS.has(key.toLowerCase())) {
      continue;
    }
    if (value === undefined) continue;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      clean[key] = value;
    } else if (Array.isArray(value)) {
      clean[key] = value.filter(
        (item): item is string | number | boolean =>
          typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean',
      );
    }
  }

  return clean;
}

export async function recordAudit(
  params: {
    actorUserId?: string | null;
    action: string;
    resourceType: string;
    resourceId?: string | null;
    eventId?: string | null;
    outcome: AuditOutcome;
    ipAddress?: string | null;
    metadata?: Record<string, unknown>;
  },
  db?: DbClient,
): Promise<void> {
  await auditRepo.createAuditLog(
    {
      actorUserId: params.actorUserId ?? null,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId ?? null,
      eventId: params.eventId ?? null,
      outcome: params.outcome,
      ipAddress: params.ipAddress ?? null,
      metadata: sanitizeMetadata(params.metadata),
    },
    db,
  );
}

export async function listAuditLogsForActor(
  actor: ActorContext | null,
  params: { eventId?: string | null; limit?: number },
) {
  assertCan(actor, 'audit_log:list', 'audit_log', params.eventId ?? null);
  return auditRepo.listAuditLogs({
    eventId: params.eventId ?? null,
    limit: params.limit ?? 50,
  });
}
