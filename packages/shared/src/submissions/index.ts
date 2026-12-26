import { z } from 'zod';

export const SubmissionStatusSchema = z.enum(['DRAFT', 'SUBMITTED', 'PUBLISHED', 'ARCHIVED']);
export const BuildPlatformSchema = z.enum(['WEB', 'WINDOWS', 'MACOS', 'LINUX', 'ANDROID']);

export const createSubmissionSchema = z.object({
  teamId: z.string().uuid(),
  title: z.string().min(2).max(120),
  slug: z.string().min(2).max(120),
  summary: z.string().min(5).max(500),
  description: z.string().max(5000).optional(),
  coverUrl: z.string().url().optional(),
  repoUrl: z.string().url().optional(),
  videoUrl: z.string().url().optional(),
});
export type CreateSubmissionInput = z.infer<typeof createSubmissionSchema>;

export const updateSubmissionStatusSchema = z.object({
  status: SubmissionStatusSchema,
});
export type UpdateSubmissionStatusInput = z.infer<typeof updateSubmissionStatusSchema>;

export const createGameBuildSchema = z.object({
  platform: BuildPlatformSchema.default('WEB'),
  version: z.string().min(1).max(32).default('1.0.0'),
  entryUrl: z.string().url(),
  isPlayable: z.boolean().default(true),
  sandboxFlags: z.string().max(300).optional(),
});
export type CreateGameBuildInput = z.infer<typeof createGameBuildSchema>;
