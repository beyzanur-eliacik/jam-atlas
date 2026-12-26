import crypto from 'node:crypto';
import type { ActorContext } from '@jam-atlas/shared';
import { attendanceRepository } from '../repositories/attendance.repository.js';
import { trainingRepository } from '../repositories/training.repository.js';
import { assertCan } from '../policies/policy.service.js';
import { AppError, NotFoundError, UnauthorizedError } from '../lib/errors.js';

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
  const attendedCount = records.filter(
    (r) => r.status === 'PRESENT' || r.status === 'LATE' || r.status === 'EXCUSED',
  ).length;
  const ratePercent = Math.round((attendedCount / totalRequiredSessions) * 10000) / 100;
  return {
    ratePercent,
    attendedCount,
    totalRequiredSessions,
    meetsThreshold: ratePercent >= thresholdPercent,
  };
}

export const attendanceService = {
  issueQr: async (actor: ActorContext | null, sessionId: string, ttlSeconds: number) => {
    const session = await trainingRepository.getSessionById(sessionId);
    if (!session) throw new NotFoundError('Eğitim oturumu bulunamadı.');
    assertCan(actor, 'attendance:manage', 'attendance', session.eventId);

    const rawToken = crypto.randomBytes(24).toString('base64url');
    const tokenHash = hashQrToken(rawToken);
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
    await attendanceRepository.createQrToken({
      sessionId,
      tokenHash,
      expiresAt,
      createdById: actor!.userId,
    });
    return { token: rawToken, expiresAt };
  },

  checkInByQr: async (actor: ActorContext | null, sessionId: string, rawToken: string) => {
    if (!actor) throw new UnauthorizedError('Yoklama için oturum açmalısınız.');
    const session = await trainingRepository.getSessionById(sessionId);
    if (!session) throw new NotFoundError('Eğitim oturumu bulunamadı.');
    assertCan(actor, 'attendance:checkin_qr', 'attendance', session.eventId);

    const tokenRow = await attendanceRepository.findQrTokenByHash(hashQrToken(rawToken));
    if (!tokenRow || tokenRow.sessionId !== sessionId || tokenRow.revokedAt) {
      throw new AppError({ statusCode: 400, code: 'VALIDATION_ERROR', message: 'Geçersiz QR kod' });
    }
    if (tokenRow.expiresAt.getTime() < Date.now()) {
      throw new AppError({
        statusCode: 410,
        code: 'CONFLICT',
        message: 'QR kodunun süresi dolmuş',
      });
    }
    const existing = await attendanceRepository.findRecord(sessionId, actor.userId);
    if (existing) {
      throw new AppError({
        statusCode: 409,
        code: 'CONFLICT',
        message: 'Bu oturum için zaten yoklama kaydınız var',
      });
    }
    return attendanceRepository.createRecordWithAudit({
      sessionId,
      userId: actor.userId,
      status: 'PRESENT',
      method: 'QR',
      recordedById: actor.userId,
    });
  },

  recordManual: async (
    actor: ActorContext | null,
    sessionId: string,
    input: {
      userId: string;
      status: 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT';
      note?: string;
      reason?: string;
    },
  ) => {
    const session = await trainingRepository.getSessionById(sessionId);
    if (!session) throw new NotFoundError('Eğitim oturumu bulunamadı.');
    assertCan(actor, 'attendance:manage', 'attendance', session.eventId);

    const existing = await attendanceRepository.findRecord(sessionId, input.userId);
    if (!existing) {
      return attendanceRepository.createRecordWithAudit({
        sessionId,
        userId: input.userId,
        status: input.status,
        method: 'MANUAL',
        note: input.note,
        recordedById: actor!.userId,
        reason: input.reason,
      });
    }
    return attendanceRepository.updateRecordWithAudit({
      recordId: existing.id,
      previousStatus: existing.status,
      newStatus: input.status,
      changedById: actor!.userId,
      note: input.note,
      reason: input.reason,
    });
  },

  listSessionAttendance: async (actor: ActorContext | null, sessionId: string) => {
    const session = await trainingRepository.getSessionById(sessionId);
    if (!session) throw new NotFoundError('Eğitim oturumu bulunamadı.');
    assertCan(actor, 'attendance:read_event', 'attendance', session.eventId);
    return attendanceRepository.listBySession(sessionId);
  },

  getUserSummary: async (actor: ActorContext | null, eventId: string, thresholdPercent = 75) => {
    if (!actor) throw new UnauthorizedError('Yoklama özetinizi görmek için oturum açmalısınız.');
    assertCan(actor, 'attendance:read_own', 'attendance', eventId, { ownerUserId: actor.userId });

    const [records, totalRequiredSessions] = await Promise.all([
      attendanceRepository.listUserRecordsForEvent(eventId, actor.userId),
      attendanceRepository.countRequiredSessionsForEvent(eventId),
    ]);
    return {
      ...calculateAttendanceRate(records, totalRequiredSessions, thresholdPercent),
      records,
    };
  },
};
