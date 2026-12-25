import { z } from 'zod';

export const healthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string(),
  timestamp: z.string().datetime(),
  checks: z.object({
    database: z.enum(['up', 'down']),
  }),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const sampleEchoJobSchema = z.object({
  requestId: z.string().min(1),
  message: z.string().min(1).max(200),
  createdAt: z.string().datetime(),
});

export type SampleEchoJobPayload = z.infer<typeof sampleEchoJobSchema>;

export const JOB_NAMES = {
  SAMPLE_ECHO: 'system.sample-echo',
  PROCESS_EMAIL_OUTBOX: 'email.process-outbox',
} as const;

export const USER_ROLES = [
  'system_admin',
  'organizer',
  'instructor',
  'assistant_instructor',
  'jury',
  'participant',
  'applicant',
] as const;

export type UserRole = (typeof USER_ROLES)[number];
