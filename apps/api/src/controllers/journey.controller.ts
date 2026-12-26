import type { Request, Response, NextFunction } from 'express';
import { journeyService } from '../services/journey.service.js';

export const journeyController = {
  async getMyJourney(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as Request & { user?: { id: string } }).user?.id;
      if (!userId) {
        res.status(401).json({ message: 'Kişisel yolculuğunuzu görmek için oturum açmalısınız.' });
        return;
      }

      const data = await journeyService.getPersonalJourney(String(req.params.eventId), userId);
      if (!data) {
        res.status(404).json({ message: 'Etkinlik bulunamadı.' });
        return;
      }

      res.json(data);
    } catch (e) { next(e); }
  },
};
