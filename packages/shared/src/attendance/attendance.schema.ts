import { z } from 'zod';

export const attendanceStatusSchema = z.enum(['PRESENT', 'LATE', 'EXCUSED', 'ABSENT']);
export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>;

export const attendanceSourceSchema = z.enum(['MANUAL', 'QR']);
export type AttendanceSource = z.infer<typeof attendanceSourceSchema>;

export const createAttendanceQrSchema = z.object({
  ttlSeconds: z.number().int().min(30).max(14400).optional(),
});
export type CreateAttendanceQrInput = z.infer<typeof createAttendanceQrSchema>;

export const qrCheckinSchema = z.object({
  token: z.string().trim().min(16).max(256),
});
export type QrCheckinInput = z.infer<typeof qrCheckinSchema>;

export const manualAttendanceSchema = z.object({
  userId: z.string().uuid(),
  status: attendanceStatusSchema,
  note: z.string().trim().max(500).optional(),
  reason: z.string().trim().max(500).optional(),
});
export type ManualAttendanceInput = z.infer<typeof manualAttendanceSchema>;

export const bulkManualAttendanceSchema = z.object({
  items: z.array(manualAttendanceSchema).min(1).max(200),
});
export type BulkManualAttendanceInput = z.infer<typeof bulkManualAttendanceSchema>;
