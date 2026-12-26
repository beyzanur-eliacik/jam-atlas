import { z } from 'zod';
export const TeamRoleSchema = z.enum(['LEADER', 'MEMBER']);
export const InviteStatusSchema = z.enum(['PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED']);
export const HeartbeatMoodSchema = z.enum(['GREAT', 'GOOD', 'STRUGGLING', 'BLOCKED']);
export const HeartbeatHealthSchema = z.enum(['ACTIVE', 'SLOW', 'SILENT']);
export const creativeInputUpsertSchema = z.object({
  ideaTitle: z.string().min(2).max(120),
  pitch: z.string().min(5).max(1000),
  preferredRole: z.string().min(2).max(60),
  skills: z.array(z.string().min(1)).default([]),
  availability: z.string().max(120).optional(),
  colors: z
    .array(z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/))
    .max(2)
    .default([]),
  concepts: z.array(z.string().min(1).max(60)).max(2).default([]),
  oneLiner: z.string().max(240).optional(),
});
export type CreativeInputUpsertInput = z.infer<typeof creativeInputUpsertSchema>;
export const updateJamConfigSchema = z.object({
  randomSeed: z.number().int().min(0).max(1000000).optional(),
  weightTechOverlap: z.number().min(0).max(10).optional(),
  enableTechOverlap: z.boolean().optional(),
  weightSkillBalance: z.number().min(0).max(10).optional(),
  enableSkillBalance: z.boolean().optional(),
  weightColorHarmony: z.number().min(0).max(10).optional(),
  enableColorHarmony: z.boolean().optional(),
  weightConceptMatch: z.number().min(0).max(10).optional(),
  enableConceptMatch: z.boolean().optional(),
  weightDiversity: z.number().min(0).max(10).optional(),
  enableDiversity: z.boolean().optional(),
  weightNewAcquaintance: z.number().min(0).max(10).optional(),
  enableNewAcquaintance: z.boolean().optional(),
  activeThresholdHours: z.number().int().min(1).max(168).optional(),
  slowThresholdHours: z.number().int().min(1).max(336).optional(),
});
export type UpdateJamConfigInput = z.infer<typeof updateJamConfigSchema>;
export const createTeamSchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(80),
  description: z.string().max(500).optional(),
  maxMembers: z.number().int().min(2).max(10).default(5),
  tableNumber: z.string().max(20).optional(),
  githubRepoUrl: z.string().url().optional(),
});
export type CreateTeamInput = z.infer<typeof createTeamSchema>;
export const createTeamInviteSchema = z.object({
  inviteeId: z.string().uuid(),
  message: z.string().max(300).optional(),
});
export type CreateTeamInviteInput = z.infer<typeof createTeamInviteSchema>;
export const respondTeamInviteSchema = z.object({ action: z.enum(['ACCEPT', 'DECLINE']) });
export type RespondTeamInviteInput = z.infer<typeof respondTeamInviteSchema>;
export const createHeartbeatSchema = z.object({
  mood: HeartbeatMoodSchema,
  summary: z.string().min(3).max(500),
  blockers: z.string().max(500).optional(),
});
export type CreateHeartbeatInput = z.infer<typeof createHeartbeatSchema>;

export const upsertJamThemeSchema = z.object({
  jamThemeTitle: z.string().trim().min(2).max(160),
  jamThemeDescription: z.string().trim().min(5).max(3000),
  jamThemeRevealAt: z.string().datetime(),
});
export type UpsertJamThemeInput = z.infer<typeof upsertJamThemeSchema>;

export const autoFormTeamsSchema = z.object({
  teamCount: z.number().int().min(1).max(100),
  minDesignersPerTeam: z.number().int().min(0).max(5).default(1),
  maxMembersPerTeam: z.number().int().min(2).max(10).default(4),
});
export type AutoFormTeamsInput = z.infer<typeof autoFormTeamsSchema>;
