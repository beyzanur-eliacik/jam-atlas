import { z } from 'zod';

export const creativeInputUpsertSchema = z.object({
  ideaTitle: z.string().trim().min(3).max(120),
  pitch: z.string().trim().min(10).max(2000),
  preferredRole: z.string().trim().min(2).max(60),
  skills: z.array(z.string().trim().min(1).max(40)).min(1).max(15),
  availability: z.string().trim().max(300).optional(),
});

export const createTeamSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(1000).optional(),
  maxMembers: z.number().int().min(2).max(8).default(4),
  tableNumber: z.string().trim().max(20).optional(),
});

export const createTeamInviteSchema = z.object({
  inviteeId: z.string().min(1),
  message: z.string().trim().max(300).optional(),
});

export const respondTeamInviteSchema = z.object({
  action: z.enum(['ACCEPT', 'DECLINE']),
});

export const createHeartbeatSchema = z.object({
  mood: z.enum(['GREAT', 'GOOD', 'STRUGGLING', 'BLOCKED']),
  summary: z.string().trim().min(5).max(1000),
  blockers: z.string().trim().max(1000).optional(),
});

export type CreativeInputUpsertInput = z.infer<typeof creativeInputUpsertSchema>;
export type CreateTeamInput = z.infer<typeof createTeamSchema>;
export type CreateTeamInviteInput = z.infer<typeof createTeamInviteSchema>;
export type RespondTeamInviteInput = z.infer<typeof respondTeamInviteSchema>;
export type CreateHeartbeatInput = z.infer<typeof createHeartbeatSchema>;