import path from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL zorunludur'),
    TEST_DATABASE_URL: z.string().min(1).optional(),
    PORT: z.coerce.number().int().min(1).max(65535).optional(),
    API_PORT: z.coerce.number().int().min(1).max(65535).optional(),
    API_HOST: z.string().min(1).default('0.0.0.0'),
    APP_ORIGIN: z.string().url('APP_ORIGIN gecerli bir URL olmalidir'),
    GAMES_ORIGIN: z.string().url('GAMES_ORIGIN gecerli bir URL olmalidir'),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    SESSION_SECRET: z.string().min(32, 'SESSION_SECRET en az 32 karakter olmalidir'),
    CSRF_SECRET: z.string().min(32, 'CSRF_SECRET en az 32 karakter olmalidir'),
    OUTBOX_ENCRYPTION_KEY: z.string().min(32, 'OUTBOX_ENCRYPTION_KEY en az 32 karakter olmalidir'),
    ALLOWED_STUDENT_EMAIL_DOMAINS: z.string().min(1).default('ogr.balikesir.edu.tr'),
    SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(168),
    RESET_TOKEN_TTL_MINUTES: z.coerce.number().int().min(5).max(1440).default(30),
    ACTIVATION_TOKEN_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(48),
    AUTH_RATE_LIMIT_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(50).default(5),
    AUTH_RATE_LIMIT_WINDOW_MINUTES: z.coerce.number().int().min(1).max(120).default(15),
    S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
    S3_REGION: z.string().min(1).default('us-east-1'),
    S3_ACCESS_KEY: z.string().min(1).default('minioadmin'),
    S3_SECRET_KEY: z.string().min(1).default('minioadmin123'),
    S3_BUCKET_PUBLIC: z.string().min(1).default('public'),
    S3_BUCKET_PRIVATE: z.string().min(1).default('private'),
    S3_BUCKET_GAMES: z.string().min(1).default('games'),
    PUBLIC_STORAGE_BASE_URL: z.string().url().default('http://localhost:9000/public'),
    SIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(30).max(900).default(120),
    GITHUB_API_BASE_URL: z.string().url().default('https://api.github.com'),
    GITHUB_API_TOKEN: z.string().optional(),
    GITHUB_CACHE_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(24),
    GITHUB_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(500).max(15000).default(3000),
  })
  .transform((data) => ({
    ...data,
    API_PORT: data.API_PORT ?? data.PORT ?? 4000,
  }));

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
