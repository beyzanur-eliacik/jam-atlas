import { mediaRepository } from '../repositories/media.repository.js';
import type { CreateCertificateInput, CreateMediaAssetInput, CreateSponsorInput } from '@jam-atlas/shared';

export const mediaService = {
  listMedia(eventId: string) {
    return mediaRepository.listMediaByEvent(eventId);
  },
  createMedia(eventId: string, data: CreateMediaAssetInput) {
    return mediaRepository.createMedia(eventId, data);
  },
  listCertificates(eventId: string) {
    return mediaRepository.listCertificatesByEvent(eventId);
  },
  issueCertificate(eventId: string, data: CreateCertificateInput) {
    return mediaRepository.createCertificate(eventId, data);
  },
  verifyCertificate(code: string) {
    return mediaRepository.verifyCertificate(code);
  },
  async listSponsorsWithBudget(eventId: string) {
    const sponsors = await mediaRepository.listSponsorsByEvent(eventId);
    const totalBudget = sponsors.reduce((acc, s) => acc + s.contributionAmount, 0);
    return { sponsors, totalBudget };
  },
  createSponsor(eventId: string, data: CreateSponsorInput) {
    return mediaRepository.createSponsor(eventId, data);
  },
};
