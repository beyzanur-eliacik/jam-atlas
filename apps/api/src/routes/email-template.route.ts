import { upsertEmailTemplateSchema } from '@jam-atlas/shared';
import { Router, type Router as ExpressRouter } from 'express';
import * as templateController from '../controllers/email-template.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';

export const emailTemplateRouter: ExpressRouter = Router();

emailTemplateRouter.get('/', templateController.handleListEmailTemplates);
emailTemplateRouter.put(
  '/',
  validateBody(upsertEmailTemplateSchema),
  templateController.handleUpsertEmailTemplate,
);
