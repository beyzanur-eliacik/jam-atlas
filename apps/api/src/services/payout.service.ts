import type { ActorContext } from '@jam-atlas/shared';
import { payoutRepository } from '../repositories/payout.repository.js';
import { trainingRepository } from '../repositories/training.repository.js';
import { assertCan } from '../policies/policy.service.js';
import { NotFoundError, UnauthorizedError } from '../lib/errors.js';

export function calculatePayoutAmount(hourlyRate: number, minutes: number): number {
  return Math.round(((hourlyRate * minutes) / 60) * 100) / 100;
}

export const payoutService = {
  setRateCard: (
    actor: ActorContext | null,
    eventId: string,
    input: {
      userId: string;
      sessionId?: string;
      roleType: 'LEAD' | 'ASSISTANT';
      hourlyRate: number;
      currency: string;
    },
  ) => {
    assertCan(actor, 'instructor_rate:manage', 'instructor_rate', eventId);
    return payoutRepository.createRateCard({ eventId, createdById: actor!.userId, ...input });
  },

  calculateAndRecordSessionPayout: async (
    actor: ActorContext | null,
    eventId: string,
    sessionId: string,
  ) => {
    assertCan(actor, 'instructor_payout:calculate', 'instructor_payout', eventId);
    const session = await trainingRepository.getSessionById(sessionId);
    if (!session || session.eventId !== eventId) {
      throw new NotFoundError('Oturum bulunamadı.');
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
        createdById: actor!.userId,
      });
      entries.push(entry);
    }
    return entries;
  },

  createAdjustment: async (
    actor: ActorContext | null,
    eventId: string,
    input: {
      refLedgerId: string;
      amountDelta: number;
      status: 'PENDING' | 'APPROVED' | 'PAID';
      note: string;
    },
  ) => {
    assertCan(actor, 'instructor_payout:adjust', 'instructor_payout', eventId);
    const ref = await payoutRepository.findLedgerById(input.refLedgerId);
    if (!ref || ref.eventId !== eventId) {
      throw new NotFoundError('Referans hakediş kaydı bulunamadı.');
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
      createdById: actor!.userId,
    });
  },

  listEventLedger: (actor: ActorContext | null, eventId: string) => {
    assertCan(actor, 'instructor_payout:list_event', 'instructor_payout', eventId);
    return payoutRepository.listByEvent(eventId);
  },

  listOwnLedger: (actor: ActorContext | null, eventId: string) => {
    if (!actor) throw new UnauthorizedError('Hakediş kaydınızı görmek için oturum açmalısınız.');
    assertCan(actor, 'instructor_payout:read_own', 'instructor_payout', eventId, {
      ownerUserId: actor.userId,
    });
    return payoutRepository.listByEventAndInstructor(eventId, actor.userId);
  },

  exportCsv: async (actor: ActorContext | null, eventId: string) => {
    assertCan(actor, 'instructor_payout:export', 'instructor_payout', eventId);
    const rows = await payoutRepository.listByEvent(eventId);
    const header =
      'id,session_id,instructor_id,entry_type,applied_hourly_rate,applied_minutes,amount,currency,status,note,created_at';
    const lines = rows.map(
      (r: {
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
          r.id,
          r.sessionId,
          r.instructorId,
          r.entryType,
          r.appliedHourlyRate.toString(),
          r.appliedMinutes,
          r.amount.toString(),
          r.currency,
          r.status,
          `"${(r.note ?? '').replace(/"/g, '""')}"`,
          r.createdAt.toISOString(),
        ].join(','),
    );
    return [header, ...lines].join('\n');
  },
};
