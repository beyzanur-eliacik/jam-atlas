import { getPrisma } from '../lib/prisma.js';

export const payoutRepository = {
  createRateCard: (data: {
    eventId: string;
    userId: string;
    sessionId?: string;
    roleType: 'LEAD' | 'ASSISTANT';
    hourlyRate: number;
    currency: string;
    createdById: string;
  }) => getPrisma().instructorRateCard.create({ data }),

  findEffectiveRate: (eventId: string, userId: string, sessionId: string) =>
    getPrisma().instructorRateCard.findFirst({
      where: {
        eventId,
        userId,
        OR: [{ sessionId }, { sessionId: null }],
      },
      orderBy: [{ sessionId: 'desc' }, { effectiveFrom: 'desc' }],
    }),

  appendLedgerEntry: (data: {
    eventId: string;
    sessionId: string;
    instructorId: string;
    refLedgerId?: string;
    entryType: 'ORIGINAL' | 'ADJUSTMENT';
    appliedHourlyRate: number;
    appliedMinutes: number;
    amount: number;
    currency: string;
    status: 'PENDING' | 'APPROVED' | 'PAID';
    note?: string;
    createdById: string;
  }) => getPrisma().instructorPayoutLedger.create({ data }),

  findLedgerById: (id: string) => getPrisma().instructorPayoutLedger.findUnique({ where: { id } }),

  listByEvent: (eventId: string) =>
    getPrisma().instructorPayoutLedger.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
    }),

  listByEventAndInstructor: (eventId: string, instructorId: string) =>
    getPrisma().instructorPayoutLedger.findMany({
      where: { eventId, instructorId },
      orderBy: { createdAt: 'desc' },
    }),
};
