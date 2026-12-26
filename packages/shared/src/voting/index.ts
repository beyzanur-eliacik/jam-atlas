import { z } from 'zod';

export const createVotingCriterionSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(400).optional(),
  weight: z.number().positive().max(10).default(1.0),
  maxScore: z.number().int().min(1).max(10).default(5),
  sortOrder: z.number().int().min(0).default(0),
});
export type CreateVotingCriterionInput = z.infer<typeof createVotingCriterionSchema>;

export const castVoteSchema = z.object({
  criterionId: z.string().uuid(),
  score: z.number().int().min(1).max(10),
  comment: z.string().max(1000).optional(),
});
export type CastVoteInput = z.infer<typeof castVoteSchema>;
