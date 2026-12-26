import {
  createCertificateSchema,
  createMediaAssetSchema,
  createSponsorSchema,
} from '@jam-atlas/shared';
import { Router, type Router as ExpressRouter } from 'express';
import { mediaController } from '../controllers/media.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';

export const mediaRouter: ExpressRouter = Router();

mediaRouter.get('/events/:eventId/media', mediaController.listMedia);
mediaRouter.post(
  '/events/:eventId/media',
  validateBody(createMediaAssetSchema),
  mediaController.createMedia,
);
mediaRouter.get('/events/:eventId/certificates', mediaController.listCertificates);
mediaRouter.post(
  '/events/:eventId/certificates',
  validateBody(createCertificateSchema),
  mediaController.issueCertificate,
);
mediaRouter.post('/certificates/:certificateId/revoke', mediaController.revokeCertificate);
mediaRouter.get('/certificates/:code/pdf', mediaController.downloadCertificatePdf);
mediaRouter.get('/certificates/verify/:code', mediaController.verifyCertificate);
mediaRouter.get('/events/:eventId/sponsors', mediaController.listSponsors);
mediaRouter.post(
  '/events/:eventId/sponsors',
  validateBody(createSponsorSchema),
  mediaController.createSponsor,
);
