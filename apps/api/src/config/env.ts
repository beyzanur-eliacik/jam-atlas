import path from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL zorunludur'),
  TEST_DATABASE_URL: z.string().min(1).optional(),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_HOST: z.string().min(1).default('0.0.0.0'),
  APP_ORIGIN: z.string().url('APP_ORIGIN gecerli bir URL olmalidir'),
  GAMES_ORIGIN: z.string().url('GAMES_ORIGIN gecerli bir URL olmalidir'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET en az 32 karakter olmalidir'),
  CSRF_SECRET: z.string().min(32, 'CSRF_SECRET en az 32 karakter olmalidir'),
  ALLOWED_STUDENT_EMAIL_DOMAINS: z.string().min(1).default('ogr.balikesir.edu.tr'),
});

export type ApiEnv = z.infer<typeof envSchema>;

export function parseEnv(raw: Record<string, string | undefined>): ApiEnv {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Gecersiz ortam degiskenleri (env): ${details}`);
  }
  return parsed.data;
}

let cachedEnv: ApiEnv | null = null;

export function getEnv(): ApiEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  // Monorepo kokundeki .env dosyasini yukle (varsa; mevcut env degerlerini ezmez)
  loadDotenv({ path: path.resolve(process.cwd(), '../../.env'), quiet: true });
  loadDotenv({ path: path.resolve(process.cwd(), '.env'), quiet: true });

  cachedEnv = parseEnv(process.env);
  return cachedEnv;
}

export function resetEnvCacheForTests(): void {
  cachedEnv = null;
}
