import { Writable } from 'node:stream';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { getEnv } from '../../src/config/env.js';
import { createLogger } from '../../src/lib/logger.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { decryptOutboxPayload } from '../../src/lib/tokens.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('kimlik dogrulama, tek kullanimlik token (Kabul 05), CSRF ve hiz siniri entegrasyonu', () => {
  const prisma = createTestPrismaClient();
  const app = createApp();
  const env = getEnv();

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await resetTestDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await disconnectPrisma();
  });

  async function getAnonAgentWithCsrf() {
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf');
    expect(csrfRes.status).toBe(200);
    return { agent, csrfToken: csrfRes.body.csrfToken as string };
  }

  it('CSRF tokensiz veya hatali Origin ile yazma isteklerini reddeder', async () => {
    const { agent, csrfToken } = await getAnonAgentWithCsrf();

    const missingCsrf = await agent
      .post('/api/auth/login')
      .send({ email: 'test@ogr.balikesir.edu.tr', password: 'Password1234' });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe('FORBIDDEN');

    const badOrigin = await agent
      .post('/api/auth/login')
      .set('Origin', 'https://evil.example.com')
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'test@ogr.balikesir.edu.tr', password: 'Password1234' });
    expect(badOrigin.status).toBe(403);
  });

  it('kayit + aktivasyon tokeni yalnizca bir kez kullanilir ve suresi dolunca reddedilir (Kabul 05)', async () => {
    const { agent, csrfToken } = await getAnonAgentWithCsrf();
    const email = 'yeni.ogrenci@ogr.balikesir.edu.tr';

    const regRes = await agent.post('/api/auth/register').set('X-CSRF-Token', csrfToken).send({
      email,
      password: 'GucluParola2026!',
      fullName: 'Sentetik Ogrenci',
    });
    expect(regRes.status).toBe(201);

    // Aktivasyon oncesi giris reddedilmeli (kullanici varligi sizdirilmaz)
    const preActivateLogin = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email, password: 'GucluParola2026!' });
    expect(preActivateLogin.status).toBe(401);
    expect(preActivateLogin.body.error.message).toBe('E-posta veya parola hatalı.');

    const outbox = await prisma.emailOutbox.findFirstOrThrow({
      where: { recipientEmail: email, templateKey: 'account_activation' },
    });
    const decrypted = decryptOutboxPayload<{ actionUrl: string }>(
      outbox.encryptedPayload!,
      env.OUTBOX_ENCRYPTION_KEY,
    );
    const token = new URL(decrypted.actionUrl).searchParams.get('token')!;

    // Ilk aktivasyon basarili
    const act1 = await agent
      .post('/api/auth/activate')
      .set('X-CSRF-Token', csrfToken)
      .send({ token });
    expect(act1.status).toBe(200);

    // Ikinci kullanim reddedilir
    const act2 = await agent
      .post('/api/auth/activate')
      .set('X-CSRF-Token', csrfToken)
      .send({ token });
    expect(act2.status).toBe(400);

    // Suresi dolmus yeni aktivasyon tokeni reddedilir
    const u2 = await prisma.user.create({
      data: {
        email: 'expired.act@ogr.balikesir.edu.tr',
        fullName: 'Suresi Dolmus',
        status: 'inactive',
        passwordHash: await hashPassword('GucluParola2026!'),
      },
    });
    const { generateOpaqueToken, hashToken } = await import('../../src/lib/tokens.js');
    const expiredRaw = generateOpaqueToken(32);
    const createdAt = new Date(Date.now() - 3600 * 1000);
    const expiresAt = new Date(Date.now() - 60 * 1000);
    await prisma.oneTimeToken.create({
      data: {
        userId: u2.id,
        purpose: 'activation',
        tokenHash: hashToken(expiredRaw),
        createdAt,
        expiresAt,
      },
    });

    const expiredAct = await agent
      .post('/api/auth/activate')
      .set('X-CSRF-Token', csrfToken)
      .send({ token: expiredRaw });
    expect(expiredAct.status).toBe(400);
  });

  it('sifre sifirlama tokeni tek kullanimliktir, suresi dolunca reddedilir ve mevcut oturumlari iptal eder (Kabul 05)', async () => {
    const email = 'reset.user@ogr.balikesir.edu.tr';
    const user = await prisma.user.create({
      data: {
        email,
        fullName: 'Reset Kullanicisi',
        status: 'active',
        passwordHash: await hashPassword('IlkParola2026!'),
      },
    });

    const { agent, csrfToken } = await getAnonAgentWithCsrf();
    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email, password: 'IlkParola2026!' });
    expect(loginRes.status).toBe(200);

    // Olmayan e-posta ile sifirlama istegi ayni mesaji donmeli (enumeration yok)
    const unknownReset = await agent
      .post('/api/auth/forgot-password')
      .set('X-CSRF-Token', loginRes.body.csrfToken)
      .send({ email: 'olmayan@ogr.balikesir.edu.tr' });
    expect(unknownReset.status).toBe(200);

    const forgotRes = await agent
      .post('/api/auth/forgot-password')
      .set('X-CSRF-Token', loginRes.body.csrfToken)
      .send({ email });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.message).toBe(unknownReset.body.message);

    const outbox = await prisma.emailOutbox.findFirstOrThrow({
      where: { recipientEmail: email, templateKey: 'password_reset' },
    });
    const decrypted = decryptOutboxPayload<{ actionUrl: string }>(
      outbox.encryptedPayload!,
      env.OUTBOX_ENCRYPTION_KEY,
    );
    const resetToken = new URL(decrypted.actionUrl).searchParams.get('token')!;

    // Sifirlama islemi basarili
    const resetRes = await agent
      .post('/api/auth/reset-password')
      .set('X-CSRF-Token', loginRes.body.csrfToken)
      .send({ token: resetToken, newPassword: 'YeniParola2026!' });
    expect(resetRes.status).toBe(200);

    // Onceki oturum iptal edilmis olmali
    const meAfterReset = await agent.get('/api/auth/me');
    expect(meAfterReset.body.user).toBeNull();

    // Ayni sifirlama tokeni ikinci kez kullanilamaz
    const { agent: anon2, csrfToken: csrf2 } = await getAnonAgentWithCsrf();
    const reuseRes = await anon2
      .post('/api/auth/reset-password')
      .set('X-CSRF-Token', csrf2)
      .send({ token: resetToken, newPassword: 'BaskaParola2026!' });
    expect(reuseRes.status).toBe(400);

    // Suresi dolmus reset token reddedilir
    const { generateOpaqueToken, hashToken } = await import('../../src/lib/tokens.js');
    const expiredReset = generateOpaqueToken(32);
    await prisma.oneTimeToken.create({
      data: {
        userId: user.id,
        purpose: 'reset',
        tokenHash: hashToken(expiredReset),
        createdAt: new Date(Date.now() - 3600 * 1000),
        expiresAt: new Date(Date.now() - 1000),
      },
    });
    const expiredRes = await anon2
      .post('/api/auth/reset-password')
      .set('X-CSRF-Token', csrf2)
      .send({ token: expiredReset, newPassword: 'BaskaParola2026!' });
    expect(expiredRes.status).toBe(400);
  });

  it('gecici sifre ile ilk giriste must_change_password kapisi calisir ve gecici sifre tekrar kullanilamaz (Kabul 05)', async () => {
    const email = 'gecici.sifre@ogr.balikesir.edu.tr';
    const tempPass = 'GeciciParola2026!';
    const user = await prisma.user.create({
      data: {
        email,
        fullName: 'Gecici Kullanici',
        status: 'active',
        mustChangePassword: true,
        passwordHash: await hashPassword(tempPass),
      },
    });
    await prisma.roleAssignment.create({
      data: { userId: user.id, roleCode: 'applicant', eventId: null },
    });

    const { agent, csrfToken } = await getAnonAgentWithCsrf();
    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email, password: tempPass });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.mustChangePassword).toBe(true);

    // Kapi diger uclari engeller
    const blockedProfile = await agent.get(`/api/users/${user.id}`);
    expect(blockedProfile.status).toBe(403);

    // Zorunlu sifre degisimi
    const cpRes = await agent
      .post('/api/auth/change-password')
      .set('X-CSRF-Token', loginRes.body.csrfToken)
      .send({ currentPassword: tempPass, newPassword: 'KaliciParola2026!' });
    expect(cpRes.status).toBe(200);
    expect(cpRes.body.user.mustChangePassword).toBe(false);

    // Artik profil acilir
    const okProfile = await agent.get(`/api/users/${user.id}`);
    expect(okProfile.status).toBe(200);

    // Gecici sifre bir daha kullanilamaz
    const { agent: agent2, csrfToken: csrf2 } = await getAnonAgentWithCsrf();
    const retryTemp = await agent2
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrf2)
      .send({ email, password: tempPass });
    expect(retryTemp.status).toBe(401);
  });

  it('basarisiz girislerde hesap + IP bazli hiz siniri uygular', async () => {
    const email = 'ratelimit@ogr.balikesir.edu.tr';
    await prisma.user.create({
      data: {
        email,
        fullName: 'Rate Limit Test',
        status: 'active',
        passwordHash: await hashPassword('DogruParola2026!'),
      },
    });

    const { agent, csrfToken } = await getAnonAgentWithCsrf();
    for (let i = 0; i < env.AUTH_RATE_LIMIT_MAX_ATTEMPTS; i += 1) {
      const res = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfToken)
        .send({ email, password: 'YanlisParola123!' });
      expect(res.status).toBe(401);
    }

    const blocked = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email, password: 'DogruParola2026!' });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });

  it('logger cikislarinda parola ve token bilgisi gecmez', () => {
    const chunks: string[] = [];
    const destination = new Writable({
      write(chunk: Buffer | string, _enc, cb) {
        chunks.push(chunk.toString());
        cb();
      },
    });
    const log = createLogger({ level: 'info', destination });
    log.info({
      password: 'plain-password-123',
      newPassword: 'new-password-456',
      temporaryPassword: 'temp-password-789',
      resetToken: 'reset-token-abc',
      activationToken: 'activation-token-def',
      csrfToken: 'csrf-token-ghi',
    });

    const serialized = chunks.join('');
    expect(serialized).not.toContain('plain-password-123');
    expect(serialized).not.toContain('new-password-456');
    expect(serialized).not.toContain('temp-password-789');
    expect(serialized).not.toContain('reset-token-abc');
    expect(serialized).not.toContain('activation-token-def');
    expect(serialized).not.toContain('csrf-token-ghi');
  });
});
