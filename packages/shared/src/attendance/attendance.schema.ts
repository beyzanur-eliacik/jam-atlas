import { z } from 'zod';

export const attendanceStatusSchema = z.enum(['present', 'late', 'excused', 'absent']);
export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>;

export const attendanceSourceSchema = z.enum(['manual', 'qr']);
export type AttendanceSource = z.infer<typeof attendanceSourceSchema>;

export const createAttendanceQrSchema = z.object({
  ttlMinutes: z.number().int().min(1).max(240).optional(),
});
export type CreateAttendanceQrInput = z.infer<typeof createAttendanceQrSchema>;

export const qrCheckinSchema = z.object({
  token: z.string().trim().min(16).max(256),
});
export type QrCheckinInput = z.infer<typeof qrCheckinSchema>;

export const manualAttendanceSchema = z.object({
  participantUserId: z.string().uuid(),
  status: attendanceStatusSchema,
  note: z.string().trim().max(500).nullable().optional(),
  reason: z.string().trim().max(500).optional(),
});
export type ManualAttendanceInput = z.infer<typeof manualAttendanceSchema>;

export const bulkManualAttendanceSchema = z.object({
  items: z.array(manualAttendanceSchema).min(1).max(200),
});
export type BulkManualAttendanceInput = z.infer<typeof bulkManualAttendanceSchema>;
