import crypto from 'node:crypto';
import { getPrisma } from '../lib/prisma.js';
import type {
  CreateCertificateInput,
  CreateMediaAssetInput,
  CreateSponsorInput,
} from '@jam-atlas/shared';

export const mediaRepository = {
  listMediaByEvent(eventId: string) {
    return getPrisma().mediaAsset.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
    });
  },
  createMedia(eventId: string, data: CreateMediaAssetInput) {
    return getPrisma().mediaAsset.create({
      data: { eventId, ...data },
    });
  },
  listCertificatesByEvent(eventId: string) {
    return getPrisma().certificate.findMany({
      where: { eventId },
      include: { user: { select: { id: true, email: true } } },
      orderBy: { issuedAt: 'desc' },
    });
  },
  createCertificate(eventId: string, data: CreateCertificateInput) {
    const code = data.code ?? `JA-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    return getPrisma().certificate.create({
      data: { eventId, userId: data.userId, role: data.role, code },
      include: { user: { select: { id: true, email: true } } },
    });
  },
  verifyCertificate(code: string) {
    return getPrisma().certificate.findUnique({
      where: { code },
      include: {
        event: { select: { id: true, title: true } },
        user: { select: { id: true, email: true, fullName: true } },
      },
    });
  },
  findCertificateById(id: string) {
    return getPrisma().certificate.findUnique({
      where: { id },
    });
  },
  revokeCertificate(id: string) {
    return getPrisma().certificate.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  },
  listSponsorsByEvent(eventId: string) {
    return getPrisma().sponsor.findMany({
      where: { eventId },
      orderBy: [{ contributionAmount: 'desc' }, { createdAt: 'desc' }],
    });
  },
  createSponsor(eventId: string, data: CreateSponsorInput) {
    return getPrisma().sponsor.create({
      data: { eventId, ...data },
    });
  },
};
