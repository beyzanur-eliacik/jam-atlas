import type { ActorContext, UpsertEmailTemplateInput } from '@jam-atlas/shared';
import { assertCan } from '../policies/policy.service.js';
import * as templateRepo from '../repositories/email-template.repository.js';
import { recordAudit } from './audit.service.js';
import type { RequestMeta } from './auth.service.js';

export async function listEmailTemplates(actor: ActorContext | null, eventId: string | null) {
  assertCan(actor, 'email_template:manage', 'email_template', eventId);
  return templateRepo.listTemplatesForEvent(eventId);
}

export async function upsertEmailTemplate(
  actor: ActorContext | null,
  input: UpsertEmailTemplateInput,
  meta: RequestMeta,
) {
  const eventId = input.eventId ?? null;
  assertCan(actor, 'email_template:manage', 'email_template', eventId);

  const saved = await templateRepo.upsertEmailTemplate({
    eventId,
    templateKey: input.templateKey,
    subjectTemplate: input.subjectTemplate,
    bodyTemplate: input.bodyTemplate,
    isActive: input.isActive,
    updatedBy: actor!.userId,
  });

  await recordAudit({
    actorUserId: actor!.userId,
    action: 'email_template.upserted',
    resourceType: 'email_template',
    resourceId: saved.id,
    eventId,
    outcome: 'success',
    ipAddress: meta.ipAddress,
    metadata: { templateKey: input.templateKey },
  });

  return saved;
}
