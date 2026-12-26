import type {
  ActorContext,
  CreateCertificateInput,
  CreateMediaAssetInput,
  CreateSponsorInput,
} from '@jam-atlas/shared';
import { getEnv } from '../config/env.js';
import { NotFoundError } from '../lib/errors.js';
import { buildSimplePdf } from '../lib/pdf.js';
import { assertCan } from '../policies/policy.service.js';
import { mediaRepository } from '../repositories/media.repository.js';
import { recordAudit } from './audit.service.js';

export const mediaService = {
  listMedia(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'media:read', 'media', eventId);
    return mediaRepository.listMediaByEvent(eventId);
  },
  createMedia(actor: ActorContext | null, eventId: string, data: CreateMediaAssetInput) {
    assertCan(actor, 'media:manage', 'media', eventId);
    return mediaRepository.createMedia(eventId, data);
  },
  listCertificates(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'certificate:list', 'certificate', eventId);
    return mediaRepository.listCertificatesByEvent(eventId);
  },
  issueCertificate(actor: ActorContext | null, eventId: string, data: CreateCertificateInput) {
    assertCan(actor, 'certificate:issue', 'certificate', eventId);
    return mediaRepository.createCertificate(eventId, data);
  },
  async revokeCertificate(actor: ActorContext | null, certificateId: string) {
    const existing = await mediaRepository.findCertificateById(certificateId);
    if (!existing) {
      throw new NotFoundError('Sertifika bulunamadı.');
    }
    assertCan(actor, 'certificate:revoke', 'certificate', existing.eventId);
    const updated = await mediaRepository.revokeCertificate(certificateId);
    await recordAudit({
      actorUserId: actor!.userId,
      action: 'certificate.revoked',
      resourceType: 'certificate',
      resourceId: certificateId,
      eventId: existing.eventId,
      outcome: 'success',
      metadata: { code: existing.code },
    });
    return updated;
  },
  async verifyCertificate(code: string) {
    const cert = await mediaRepository.verifyCertificate(code);
    if (!cert) {
      throw new NotFoundError('Sertifika bulunamadı.');
    }
    return {
      ...cert,
      valid: cert.revokedAt === null,
      status: cert.revokedAt ? ('REVOKED' as const) : ('ACTIVE' as const),
    };
  },
  async generateCertificatePdf(code: string) {
    const cert = await mediaRepository.verifyCertificate(code);
    if (!cert) {
      throw new NotFoundError('Sertifika bulunamadı.');
    }
    const env = getEnv();
    const verifyUrl = `${env.APP_ORIGIN.replace(/\/+$/, '')}/api/certificates/verify/${cert.code}`;
    const recipient = cert.user.fullName || cert.user.email;
    const statusText = cert.revokedAt ? 'IPTAL EDILDI (GECERSIZ)' : 'GECERLI / DOGRULANMIS';
    return buildSimplePdf(`Jam Atlas Katilim Belgesi - ${cert.event.title}`, [
      `Belge Kodu: ${cert.code}`,
      `Durum: ${statusText}`,
      `Katilimci: ${recipient}`,
      `Rol: ${cert.role}`,
      `Duzenlenme Tarihi: ${cert.issuedAt.toISOString()}`,
      ...(cert.revokedAt ? [`Iptal Tarihi: ${cert.revokedAt.toISOString()}`] : []),
      `QR / Dogrulama Adresi: ${verifyUrl}`,
    ]);
  },
  async listSponsorsWithBudget(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'sponsor:read', 'sponsor', eventId);
    const sponsors = await mediaRepository.listSponsorsByEvent(eventId);
    const totalBudget = sponsors.reduce((acc, s) => acc + s.contributionAmount, 0);
    return { sponsors, totalBudget };
  },
  createSponsor(actor: ActorContext | null, eventId: string, data: CreateSponsorInput) {
    assertCan(actor, 'sponsor:manage', 'sponsor', eventId);
    return mediaRepository.createSponsor(eventId, data);
  },
};
