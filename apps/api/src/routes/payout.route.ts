import { Router } from 'express';
import { createInstructorRateSchema, createPayoutAdjustmentSchema } from '@jam-atlas/shared';
import { validateBody } from '../middlewares/validate.middleware.js';
import { payoutController } from '../controllers/payout.controller.js';

export const payoutRouter: Router = Router();

payoutRouter.post(
  '/events/:eventId/payouts/rates',
  validateBody(createInstructorRateSchema),
  payoutController.setRateCard,
);
payoutRouter.post(
  '/events/:eventId/training/sessions/:sessionId/payouts/calculate',
  payoutController.calculateSessionPayout,
);
payoutRouter.post(
  '/events/:eventId/payouts/adjustments',
  validateBody(createPayoutAdjustmentSchema),
  payoutController.createAdjustment,
);
payoutRouter.get('/events/:eventId/payouts', payoutController.listEventLedger);
payoutRouter.get('/events/:eventId/payouts/me', payoutController.listOwnLedger);
payoutRouter.get('/events/:eventId/payouts/export.csv', payoutController.exportCsv);
