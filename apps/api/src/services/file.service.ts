import crypto from 'node:crypto';
import type { ActorContext } from '@jam-atlas/shared';
import { getStorageAdapter } from '../adapters/storage.adapter.js';
import { validatePublicImageFile } from '../lib/file-validation.js';
import { assertCan } from '../policies/policy.service.js';
import * as fileRepo from '../repositories/file.repository.js';
import { recordAudit } from './audit.service.js';
import type { RequestMeta } from './auth.service.js';

export async function uploadPublicEventImage(
  actor: ActorContext | null,
  params: {
    eventId: string;
    buffer: Buffer;
    declaredMimeType: string;
    originalName: string;
  },
  meta: RequestMeta,
) {
  assertCan(actor, 'file:upload_public', 'file', params.eventId);

  const validated = validatePublicImageFile({
    buffer: params.buffer,
    declaredMimeType: params.declaredMimeType,
    originalName: params.originalName,
  });

  // Rastgele UUID dosya adi ile yol gecisi / cakisma engellenir
  const objectKey = `events/${params.eventId}/themes/${crypto.randomUUID()}.${validated.extension}`;
  const uploaded = await getStorageAdapter().putPublicObject({
    objectKey,
    body: params.buffer,
    contentType: validated.mimeType,
  });

  const record = await fileRepo.createStoredFile({
    eventId: params.eventId,
    bucket: uploaded.bucket,
    objectKey: uploaded.objectKey,
    originalName: params.originalName.slice(0, 200),
    mimeType: validated.mimeType,
    sizeBytes: validated.sizeBytes,
    sha256: validated.sha256,
    uploadedBy: actor!.userId,
  });

  await recordAudit({
    actorUserId: actor!.userId,
    action: 'file.public_uploaded',
    resourceType: 'file',
    resourceId: record.id,
    eventId: params.eventId,
    outcome: 'success',
    ipAddress: meta.ipAddress,
    metadata: { mimeType: validated.mimeType, sizeBytes: validated.sizeBytes },
  });

  return {
    id: record.id,
    url: uploaded.publicUrl,
    mimeType: validated.mimeType,
    sizeBytes: validated.sizeBytes,
  };
}
