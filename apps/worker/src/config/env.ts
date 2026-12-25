import path from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

const workerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL zorunludur'),
  TEST_DATABASE_URL: z.string().min(1).optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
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
