import { z } from 'zod';

export const trainingInstructorRoleSchema = z.enum(['LEAD', 'ASSISTANT']);
export const sessionInstructorRoleSchema = trainingInstructorRoleSchema;
export const materialTypeSchema = z.enum(['NOTE', 'SLIDE', 'PDF', 'CODE', 'VIDEO', 'LINK']);

export const createSessionSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().max(2000).optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  plannedMinutes: z.number().int().positive().max(1440),
  location: z.string().max(200).optional(),
  isAttendanceRequired: z.boolean().default(true),
  instructors: z
    .array(
      z.object({
        userId: z.string().uuid(),
        role: trainingInstructorRoleSchema.default('LEAD'),
      }),
    )
    .default([]),
});

export const updateSessionActualMinutesSchema = z.object({
  actualMinutes: z.number().int().min(0).max(1440),
});

export const createMaterialSchema = z.object({
  type: materialTypeSchema,
  title: z.string().min(2).max(160),
  url: z.string().url().optional(),
  storedFileId: z.string().uuid().optional(),
});

export const createQuestionSchema = z.object({
  question: z.string().min(5).max(1500),
});

export const answerQuestionSchema = z.object({
  answer: z.string().min(2).max(2000),
});

export const createEvaluationSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionActualMinutesInput = z.infer<typeof updateSessionActualMinutesSchema>;
export type CreateMaterialInput = z.infer<typeof createMaterialSchema>;
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type AnswerQuestionInput = z.infer<typeof answerQuestionSchema>;
export type CreateEvaluationInput = z.infer<typeof createEvaluationSchema>;
