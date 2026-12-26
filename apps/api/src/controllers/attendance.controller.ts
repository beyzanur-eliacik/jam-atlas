import type {
  CreateAttendanceQrInput,
  ManualAttendanceInput,
  QrCheckinInput,
} from '@jam-atlas/shared';
import type { Request, Response, NextFunction } from 'express';
import { attendanceService } from '../services/attendance.service.js';

export const attendanceController = {
  issueQr: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as CreateAttendanceQrInput;
      const data = await attendanceService.issueQr(
        req.actor,
        String(req.params.sessionId),
        body.ttlSeconds ?? 180,
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  checkInByQr: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as QrCheckinInput;
      const data = await attendanceService.checkInByQr(
        req.actor,
        String(req.params.sessionId),
        body.token,
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  recordManual: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as ManualAttendanceInput;
      const data = await attendanceService.recordManual(
        req.actor,
        String(req.params.sessionId),
        body,
      );
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  listSessionAttendance: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await attendanceService.listSessionAttendance(
        req.actor,
        String(req.params.sessionId),
      );
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  getUserSummary: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await attendanceService.getUserSummary(req.actor, String(req.params.eventId));
      res.json(data);
    } catch (err) {
      next(err);
    }
  },
};
