import type { Request, Response, NextFunction } from 'express';
import { createCertificateSchema, createMediaAssetSchema, createSponsorSchema } from '@jam-atlas/shared';
import { mediaService } from '../services/media.service.js';

export const mediaController = {
  async listMedia(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await mediaService.listMedia(String(req.params.eventId));
      res.json(items);
    } catch (e) { next(e); }
  },
  async createMedia(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createMediaAssetSchema.parse(req.body);
      const created = await mediaService.createMedia(String(req.params.eventId), parsed);
      res.status(201).json(created);
    } catch (e) { next(e); }
  },
  async listCertificates(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await mediaService.listCertificates(String(req.params.eventId));
      res.json(items);
    } catch (e) { next(e); }
  },
  async issueCertificate(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createCertificateSchema.parse(req.body);
      const created = await mediaService.issueCertificate(String(req.params.eventId), parsed);
      res.status(201).json(created);
    } catch (e) { next(e); }
  },
  async verifyCertificate(req: Request, res: Response, next: NextFunction) {
    try {
      const cert = await mediaService.verifyCertificate(String(req.params.code));
      if (!cert) { res.status(404).json({ message: 'Sertifika bulunamadı.' }); return; }
      res.json(cert);
    } catch (e) { next(e); }
  },
  async listSponsors(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await mediaService.listSponsorsWithBudget(String(req.params.eventId));
      res.json(data);
    } catch (e) { next(e); }
  },
  async createSponsor(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createSponsorSchema.parse(req.body);
      const created = await mediaService.createSponsor(String(req.params.eventId), parsed);
      res.status(201).json(created);
    } catch (e) { next(e); }
  },
};
