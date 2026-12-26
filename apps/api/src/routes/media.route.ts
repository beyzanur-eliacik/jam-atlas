import { Router } from 'express';
import { mediaController } from '../controllers/media.controller.js';

export const mediaRouter: Router = Router();

mediaRouter.get('/events/:eventId/media', mediaController.listMedia);
mediaRouter.post('/events/:eventId/media', mediaController.createMedia);
mediaRouter.get('/events/:eventId/certificates', mediaController.listCertificates);
mediaRouter.post('/events/:eventId/certificates', mediaController.issueCertificate);
mediaRouter.get('/certificates/verify/:code', mediaController.verifyCertificate);
mediaRouter.get('/events/:eventId/sponsors', mediaController.listSponsors);
mediaRouter.post('/events/:eventId/sponsors', mediaController.createSponsor);
