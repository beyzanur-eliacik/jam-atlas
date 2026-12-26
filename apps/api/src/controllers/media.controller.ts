import type {
  CreateCertificateInput,
  CreateMediaAssetInput,
  CreateSponsorInput,
} from '@jam-atlas/shared';
import type { Request, Response, NextFunction } from 'express';
import { mediaService } from '../services/media.service.js';

export const mediaController = {
  listMedia: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await mediaService.listMedia(req.actor, String(req.params.eventId));
      res.json(items);
    } catch (e) {
      next(e);
    }
  },
  createMedia: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const created = await mediaService.createMedia(
        req.actor,
        String(req.params.eventId),
        req.body as CreateMediaAssetInput,
      );
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  },
  listCertificates: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await mediaService.listCertificates(req.actor, String(req.params.eventId));
      res.json(items);
    } catch (e) {
      next(e);
    }
  },
  issueCertificate: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const created = await mediaService.issueCertificate(
        req.actor,
        String(req.params.eventId),
        req.body as CreateCertificateInput,
      );
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  },
  verifyCertificate: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cert = await mediaService.verifyCertificate(String(req.params.code));
      res.json(cert);
    } catch (e) {
      next(e);
    }
  },
  revokeCertificate: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await mediaService.revokeCertificate(
        req.actor,
        String(req.params.certificateId),
      );
      res.json(updated);
    } catch (e) {
      next(e);
    }
  },
  downloadCertificatePdf: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const code = String(req.params.code);
      const pdf = await mediaService.generateCertificatePdf(code);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="sertifika-${code}.pdf"`);
      res.send(pdf);
    } catch (e) {
      next(e);
    }
  },
  listSponsors: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await mediaService.listSponsorsWithBudget(req.actor, String(req.params.eventId));
      res.json(data);
    } catch (e) {
      next(e);
    }
  },
  createSponsor: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const created = await mediaService.createSponsor(
        req.actor,
        String(req.params.eventId),
        req.body as CreateSponsorInput,
      );
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  },
};
