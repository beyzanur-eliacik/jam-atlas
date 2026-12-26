import { getPrisma } from '../lib/prisma.js';

export const attendanceRepository = {
  createQrToken: (data: {
    sessionId: string;
    tokenHash: string;
    expiresAt: Date;
    createdById: string;
  }) => getPrisma().attendanceQrToken.create({ data }),

  findQrTokenByHash: (tokenHash: string) =>
    getPrisma().attendanceQrToken.findUnique({ where: { tokenHash } }),

  findRecord: (sessionId: string, userId: string) =>
    getPrisma().attendanceRecord.findUnique({
      where: { sessionId_userId: { sessionId, userId } },
    }),

  createRecordWithAudit: (data: {
    sessionId: string;
    userId: string;
    status: 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT';
    method: 'MANUAL' | 'QR';
    note?: string;
    recordedById: string;
    reason?: string;
  }) =>
    getPrisma().$transaction(async (tx) => {
      const record = await tx.attendanceRecord.create({
        data: {
          sessionId: data.sessionId,
          userId: data.userId,
          status: data.status,
          method: data.method,
          note: data.note,
          recordedById: data.recordedById,
        },
      });
      await tx.attendanceAuditLog.create({
        data: {
          recordId: record.id,
          previousStatus: null,
          newStatus: data.status,
          changedById: data.recordedById,
          reason: data.reason ?? (data.method === 'QR' ? 'QR check-in' : 'Manual record'),
        },
      });
      return record;
    }),

  updateRecordWithAudit: (data: {
    recordId: string;
    previousStatus: 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT';
    newStatus: 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT';
    changedById: string;
    note?: string;
    reason?: string;
  }) =>
    getPrisma().$transaction(async (tx) => {
      const updated = await tx.attendanceRecord.update({
        where: { id: data.recordId },
        data: { status: data.newStatus, note: data.note },
      });
      await tx.attendanceAuditLog.create({
        data: {
          recordId: data.recordId,
          previousStatus: data.previousStatus,
          newStatus: data.newStatus,
          changedById: data.changedById,
          reason: data.reason ?? 'Manual update',
        },
      });
      return updated;
    }),

  listBySession: (sessionId: string) =>
    getPrisma().attendanceRecord.findMany({
      where: { sessionId },
      include: { audits: { orderBy: { changedAt: 'desc' } } },
    }),

  listUserRecordsForEvent: (eventId: string, userId: string) =>
    getPrisma().attendanceRecord.findMany({
      where: { userId, session: { eventId, isAttendanceRequired: true } },
    }),

  countRequiredSessionsForEvent: (eventId: string) =>
    getPrisma().trainingSession.count({
      where: { eventId, isAttendanceRequired: true },
    }),
};
