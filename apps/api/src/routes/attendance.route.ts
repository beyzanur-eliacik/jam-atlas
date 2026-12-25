import { Router } from 'express';
import {
  createAttendanceQrSchema,
  qrCheckinSchema,
  manualAttendanceSchema,
} from '@jam-atlas/shared';
import { validateBody } from '../middlewares/validate.middleware.js';
import { attendanceController } from '../controllers/attendance.controller.js';

export const attendanceRouter: Router = Router();

attendanceRouter.post(
  '/training/sessions/:sessionId/attendance/qr',
  validateBody(createAttendanceQrSchema),
  attendanceController.issueQr,
);
attendanceRouter.post(
  '/training/sessions/:sessionId/attendance/qr/check-in',
  validateBody(qrCheckinSchema),
  attendanceController.checkInByQr,
);
attendanceRouter.post(
  '/training/sessions/:sessionId/attendance/manual',
  validateBody(manualAttendanceSchema),
  attendanceController.recordManual,
);
attendanceRouter.get(
  '/training/sessions/:sessionId/attendance',
  attendanceController.listSessionAttendance,
);
attendanceRouter.get(
  '/events/:eventId/attendance/me',
  attendanceController.getUserSummary,
);
