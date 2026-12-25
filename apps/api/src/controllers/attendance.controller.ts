import type { Request, Response, NextFunction } from 'express';
import { attendanceService } from '../services/attendance.service.js';

export const attendanceController = {
  issueQr: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const actorId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await attendanceService.issueQr(String(req.params.sessionId), actorId, req.body.ttlSeconds ?? 180);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  checkInByQr: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await attendanceService.checkInByQr(String(req.params.sessionId), userId, req.body.token);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  recordManual: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const actorId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await attendanceService.recordManual(String(req.params.sessionId), actorId, req.body);
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  listSessionAttendance: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await attendanceService.listSessionAttendance(String(req.params.sessionId));
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  getUserSummary: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await attendanceService.getUserSummary(String(req.params.eventId), userId);
      res.json(data);
    } catch (err) {
      next(err);
    }
  },
};
