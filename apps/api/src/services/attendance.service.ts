import crypto from 'node:crypto';
import { attendanceRepository } from '../repositories/attendance.repository.js';
import { AppError } from '../lib/errors.js';

export function hashQrToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function calculateAttendanceRate(
  records: Array<{ status: 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT' }>,
  totalRequiredSessions: number,
  thresholdPercent: number,
) {
  if (totalRequiredSessions <= 0) {
    return { ratePercent: 100, attendedCount: 0, totalRequiredSessions: 0, meetsThreshold: true };
  }
  const attendedCount = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE' || r.status === 'EXCUSED').length;
  const ratePercent = Math.round((attendedCount / totalRequiredSessions) * 10000) / 100;
  return { ratePercent, attendedCount, totalRequiredSessions, meetsThreshold: ratePercent >= thresholdPercent };
}

export const attendanceService = {
  issueQr: async (sessionId: string, createdById: string, ttlSeconds: number) => {
    const rawToken = crypto.randomBytes(24).toString('base64url');
    const tokenHash = hashQrToken(rawToken);
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
    await attendanceRepository.createQrToken({ sessionId, tokenHash, expiresAt, createdById });
    return { token: rawToken, expiresAt };
  },

  checkInByQr: async (sessionId: string, userId: string, rawToken: string) => {
    const tokenRow = await attendanceRepository.findQrTokenByHash(hashQrToken(rawToken));
    if (!tokenRow || tokenRow.sessionId !== sessionId || tokenRow.revokedAt) {
      throw new AppError({ statusCode: 400, code: 'VALIDATION_ERROR', message: 'Geçersiz QR kod' });
    }
    if (tokenRow.expiresAt.getTime() < Date.now()) {
      throw new AppError({ statusCode: 410, code: 'CONFLICT', message: 'QR kodunun süresi dolmuş' });
    }
    const existing = await attendanceRepository.findRecord(sessionId, userId);
    if (existing) {
      throw new AppError({ statusCode: 409, code: 'CONFLICT', message: 'Bu oturum için zaten yoklama kaydınız var' });
    }
    return attendanceRepository.createRecordWithAudit({
      sessionId,
      userId,
      status: 'PRESENT',
      method: 'QR',
      recordedById: userId,
    });
  },

  recordManual: async (sessionId: string, actorId: string, input: {
    userId: string;
    status: 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT';
    note?: string;
    reason?: string;
  }) => {
    const existing = await attendanceRepository.findRecord(sessionId, input.userId);
    if (!existing) {
      return attendanceRepository.createRecordWithAudit({
        sessionId,
        userId: input.userId,
        status: input.status,
        method: 'MANUAL',
        note: input.note,
        recordedById: actorId,
        reason: input.reason,
      });
    }
    return attendanceRepository.updateRecordWithAudit({
      recordId: existing.id,
      previousStatus: existing.status,
      newStatus: input.status,
      changedById: actorId,
      note: input.note,
      reason: input.reason,
    });
  },

  listSessionAttendance: (sessionId: string) => attendanceRepository.listBySession(sessionId),

  getUserSummary: async (eventId: string, userId: string, thresholdPercent = 75) => {
    const [records, totalRequiredSessions] = await Promise.all([
      attendanceRepository.listUserRecordsForEvent(eventId, userId),
      attendanceRepository.countRequiredSessionsForEvent(eventId),
    ]);
    return {
      ...calculateAttendanceRate(records, totalRequiredSessions, thresholdPercent),
      records,
    };
  },
};
