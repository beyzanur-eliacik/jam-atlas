import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';

const validRawEnv = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://jam_atlas:pass@localhost:5432/jam_atlas_dev',
  API_PORT: '4000',
  API_HOST: '0.0.0.0',
  APP_ORIGIN: 'http://localhost:5173',
  GAMES_ORIGIN: 'http://games.localhost:8080',
  LOG_LEVEL: 'silent',
  SESSION_SECRET: 'a'.repeat(32),
  CSRF_SECRET: 'b'.repeat(32),
  OUTBOX_ENCRYPTION_KEY: 'c'.repeat(32),
  ALLOWED_STUDENT_EMAIL_DOMAINS: 'ogr.balikesir.edu.tr',
};

describe('env dogrulamasi', () => {
  it('gecerli degiskenlerle basarili sekilde ayristirir', () => {
    const parsed = parseEnv(validRawEnv);
    expect(parsed.API_PORT).toBe(4000);
    expect(parsed.NODE_ENV).toBe('test');
    expect(parsed.ALLOWED_STUDENT_EMAIL_DOMAINS).toBe('ogr.balikesir.edu.tr');
  });

  it('DATABASE_URL eksikse hata firlatir', () => {
    const { DATABASE_URL: _, ...withoutDb } = validRawEnv;
    expect(() => parseEnv(withoutDb)).toThrow(/DATABASE_URL/);
  });

  it('kisa SESSION_SECRET degerini reddeder', () => {
    expect(() => parseEnv({ ...validRawEnv, SESSION_SECRET: 'kisa' })).toThrow(/SESSION_SECRET/);
  });

  it('API_PORT yoksa PORT degiskenini kullanir', () => {
    const { API_PORT: _, ...withoutApiPort } = validRawEnv;
    const parsed = parseEnv({ ...withoutApiPort, PORT: '10000' });
    expect(parsed.API_PORT).toBe(10000);
  });
});
