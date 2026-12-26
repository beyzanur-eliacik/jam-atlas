import type { CreateInstructorRateInput, CreatePayoutAdjustmentInput } from '@jam-atlas/shared';
import type { Request, Response, NextFunction } from 'express';
import { payoutService } from '../services/payout.service.js';

export const payoutController = {
  setRateCard: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await payoutService.setRateCard(
        req.actor,
        String(req.params.eventId),
        req.body as CreateInstructorRateInput,
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  calculateSessionPayout: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await payoutService.calculateAndRecordSessionPayout(
        req.actor,
        String(req.params.eventId),
        String(req.params.sessionId),
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  createAdjustment: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await payoutService.createAdjustment(
        req.actor,
        String(req.params.eventId),
        req.body as CreatePayoutAdjustmentInput,
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  listEventLedger: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await payoutService.listEventLedger(req.actor, String(req.params.eventId));
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  listOwnLedger: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await payoutService.listOwnLedger(req.actor, String(req.params.eventId));
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  exportCsv: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const csv = await payoutService.exportCsv(req.actor, String(req.params.eventId));
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="hakedis-${String(req.params.eventId)}.csv"`,
      );
      res.send(csv);
    } catch (err) {
      next(err);
    }
  },
};
