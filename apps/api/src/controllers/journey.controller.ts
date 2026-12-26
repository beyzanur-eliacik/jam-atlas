import type { Request, Response, NextFunction } from 'express';
import { journeyService } from '../services/journey.service.js';

export const journeyController = {
  getMyJourney: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await journeyService.getPersonalJourney(req.actor, String(req.params.eventId));
      res.json(data);
    } catch (e) {
      next(e);
    }
  },
};
