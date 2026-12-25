import { payoutRepository } from '../repositories/payout.repository.js';
import { trainingRepository } from '../repositories/training.repository.js';
import { AppError } from '../lib/errors.js';

export function calculatePayoutAmount(hourlyRate: number, minutes: number): number {
  return Math.round(((hourlyRate * minutes) / 60) * 100) / 100;
}

export const payoutService = {
  setRateCard: (eventId: string, createdById: string, input: {
    userId: string;
    sessionId?: string;
    roleType: 'LEAD' | 'ASSISTANT';
    hourlyRate: number;
    currency: string;
  }) => payoutRepository.createRateCard({ eventId, createdById, ...input }),

  calculateAndRecordSessionPayout: async (eventId: string, sessionId: string, actorId: string) => {
    const session = await trainingRepository.getSessionById(sessionId);
    if (!session || session.eventId !== eventId) {
      throw new AppError({ statusCode: 404, code: 'NOT_FOUND', message: 'Oturum bulunamadı' });
    }
    const minutes = session.actualMinutes ?? session.plannedMinutes;
    const entries = [];
    for (const inst of session.instructors) {
      const rate = await payoutRepository.findEffectiveRate(eventId, inst.userId, sessionId);
      if (!rate) continue;
      const hourlyRate = Number(rate.hourlyRate);
      const amount = calculatePayoutAmount(hourlyRate, minutes);
      const entry = await payoutRepository.appendLedgerEntry({
        eventId,
        sessionId,
        instructorId: inst.userId,
        entryType: 'ORIGINAL',
        appliedHourlyRate: hourlyRate,
        appliedMinutes: minutes,
        amount,
        currency: rate.currency,
        status: 'APPROVED',
        note: `Oturum hakediş hesabı (${minutes} dk)`,
        createdById: actorId,
      });
      entries.push(entry);
    }
    return entries;
  },

  createAdjustment: async (eventId: string, actorId: string, input: {
    refLedgerId: string;
    amountDelta: number;
    status: 'PENDING' | 'APPROVED' | 'PAID';
    note: string;
  }) => {
    const ref = await payoutRepository.findLedgerById(input.refLedgerId);
    if (!ref || ref.eventId !== eventId) {
      throw new AppError({ statusCode: 404, code: 'NOT_FOUND', message: 'Referans hakediş kaydı bulunamadı' });
    }
    return payoutRepository.appendLedgerEntry({
      eventId: ref.eventId,
      sessionId: ref.sessionId,
      instructorId: ref.instructorId,
      refLedgerId: ref.id,
      entryType: 'ADJUSTMENT',
      appliedHourlyRate: Number(ref.appliedHourlyRate),
      appliedMinutes: 0,
      amount: Math.round(input.amountDelta * 100) / 100,
      currency: ref.currency,
      status: input.status,
      note: input.note,
      createdById: actorId,
    });
  },

  listEventLedger: (eventId: string) => payoutRepository.listByEvent(eventId),

  listOwnLedger: (eventId: string, instructorId: string) =>
    payoutRepository.listByEventAndInstructor(eventId, instructorId),

  exportCsv: async (eventId: string) => {
    const rows = await payoutRepository.listByEvent(eventId);
    const header = 'id,session_id,instructor_id,entry_type,applied_hourly_rate,applied_minutes,amount,currency,status,note,created_at';
    const lines = rows.map((r: {
      id: string;
      sessionId: string;
      instructorId: string;
      entryType: string;
      appliedHourlyRate: { toString(): string };
      appliedMinutes: number;
      amount: { toString(): string };
      currency: string;
      status: string;
      note: string | null;
      createdAt: Date;
    }) =>
      [
        r.id, r.sessionId, r.instructorId, r.entryType, r.appliedHourlyRate.toString(),
        r.appliedMinutes, r.amount.toString(), r.currency, r.status,
        `"${(r.note ?? '').replace(/"/g, '""')}"`, r.createdAt.toISOString(),
      ].join(','),
    );
    return [header, ...lines].join('\n');
  },
};
