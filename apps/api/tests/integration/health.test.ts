import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('GET /health entegrasyon testi', () => {
  const prisma = createTestPrismaClient();
  const app = createApp();

  beforeAll(async () => {
    await resetTestDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await disconnectPrisma();
  });

  it('veritabani acikken 200 ve ok durumunu dondurur', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.checks.database).toBe('up');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('bilinmeyen rota icin 404 AppError formati dondurur', async () => {
    const res = await request(app).get('/api/olmayan-uc-nokta');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
