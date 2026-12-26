import { z } from 'zod';
import { trainingInstructorRoleSchema } from '../training/training.schema.js';

export const payoutRateUnitSchema = z.enum(['hourly', 'session']);
export type PayoutRateUnit = z.infer<typeof payoutRateUnitSchema>;

export const payoutEntryTypeSchema = z.enum(['ORIGINAL', 'ADJUSTMENT']);
export type PayoutEntryType = z.infer<typeof payoutEntryTypeSchema>;

export const payoutStatusSchema = z.enum(['PENDING', 'APPROVED', 'PAID']);
export type PayoutStatus = z.infer<typeof payoutStatusSchema>;

export const createInstructorRateSchema = z.object({
  userId: z.string().uuid(),
  sessionId: z.string().uuid().optional(),
  roleType: trainingInstructorRoleSchema.default('LEAD'),
  hourlyRate: z.number().finite().min(0).max(1_000_000),
  currency: z.string().trim().length(3).default('TRY'),
});
export type CreateInstructorRateInput = z.infer<typeof createInstructorRateSchema>;

export const calculatePayoutSchema = z.object({
  sessionId: z.string().uuid(),
  instructorUserId: z.string().uuid(),
  role: trainingInstructorRoleSchema,
  actualMinutes: z.number().int().min(0).max(1440),
  note: z.string().trim().max(500).optional(),
  approveImmediately: z.boolean().default(false),
});
export type CalculatePayoutInput = z.infer<typeof calculatePayoutSchema>;

export const approvePayoutSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type ApprovePayoutInput = z.infer<typeof approvePayoutSchema>;

export const markPayoutPaidSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type MarkPayoutPaidInput = z.infer<typeof markPayoutPaidSchema>;

export const createPayoutAdjustmentSchema = z.object({
  refLedgerId: z.string().uuid(),
  amountDelta: z
    .number()
    .finite()
    .min(-1_000_000)
    .max(1_000_000)
    .refine((v) => v !== 0, { message: 'Duzeltme tutari sifir olamaz.' }),
  status: payoutStatusSchema.default('APPROVED'),
  note: z.string().trim().min(5).max(500),
});
export type CreatePayoutAdjustmentInput = z.infer<typeof createPayoutAdjustmentSchema>;
