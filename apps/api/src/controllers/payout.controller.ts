import type { Request, Response, NextFunction } from 'express';
import { payoutService } from '../services/payout.service.js';

export const payoutController = {
  setRateCard: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const actorId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await payoutService.setRateCard(String(req.params.eventId), actorId, req.body);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  calculateSessionPayout: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const actorId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await payoutService.calculateAndRecordSessionPayout(
        String(req.params.eventId),
        String(req.params.sessionId),
        actorId,
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  createAdjustment: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const actorId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await payoutService.createAdjustment(String(req.params.eventId), actorId, req.body);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  listEventLedger: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await payoutService.listEventLedger(String(req.params.eventId));
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  listOwnLedger: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await payoutService.listOwnLedger(String(req.params.eventId), userId);
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  exportCsv: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const csv = await payoutService.exportCsv(String(req.params.eventId));
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="hakedis-${String(req.params.eventId)}.csv"`);
      res.send(csv);
    } catch (err) {
      next(err);
    }
  },
};
