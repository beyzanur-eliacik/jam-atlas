import path from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

const workerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL zorunludur'),
  TEST_DATABASE_URL: z.string().min(1).optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  OUTBOX_ENCRYPTION_KEY: z.string().min(32, 'OUTBOX_ENCRYPTION_KEY en az 32 karakter olmalidir'),
  SMTP_HOST: z.string().min(1).default('localhost'),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),
  SMTP_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((val) => val === 'true'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().min(1).default('no-reply@jamatlas.local'),
});

export type WorkerEnv = z.infer<typeof workerEnvSchema>;

export function getWorkerEnv(): WorkerEnv {
  loadDotenv({ path: path.resolve(process.cwd(), '../../.env'), quiet: true });
  loadDotenv({ path: path.resolve(process.cwd(), '.env'), quiet: true });

  const parsed = workerEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Gecersiz worker ortam degiskenleri: ${details}`);
  }
  return parsed.data;
}
