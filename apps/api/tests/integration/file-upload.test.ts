import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setStorageAdapterForTests } from '../../src/adapters/storage.adapter.js';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

describe('tema gorsel yukleme ve zararli dosya reddi entegrasyonu (Kabul Testi 19)', () => {
  const prisma = createTestPrismaClient();
  const app = createApp();
  const pass = 'TestParola2026!';

  beforeAll(async () => {
    await prisma.$connect();
    setStorageAdapterForTests({
      putPublicObject(params) {
        return Promise.resolve({
          bucket: 'public',
          objectKey: params.objectKey,
          publicUrl: `http://localhost:9000/public/${params.objectKey}`,
        });
      },
      putPrivateObject(params) {
        return Promise.resolve({
          bucket: 'private',
          objectKey: params.objectKey,
        });
      },
      putGameObject(params) {
        return Promise.resolve({
          bucket: 'games',
          objectKey: params.objectKey,
          publicUrl: `http://games.localhost:8080/${params.objectKey}`,
        });
      },
      createSignedDownloadUrl(params) {
        return Promise.resolve(
          `http://localhost:9000/${params.bucket}/${params.objectKey}?sig=test`,
        );
      },
    });
  });

  beforeEach(async () => {
    await resetTestDatabase(prisma);
  });

  afterAll(async () => {
    setStorageAdapterForTests(null);
    await prisma.$disconnect();
    await disconnectPrisma();
  });

  it('gercek PNG yuklemesini kabul eder, sahte PNG/zararli icerigi reddeder', async () => {
    const pwHash = await hashPassword(pass);
    const [evt, org] = await Promise.all([
      prisma.event.create({ data: { slug: 'jam-file', title: 'Jam File', status: 'draft' } }),
      prisma.user.create({
        data: {
          email: 'org.file@ogr.balikesir.edu.tr',
          fullName: 'Org File',
          passwordHash: pwHash,
        },
      }),
    ]);
    await prisma.roleAssignment.create({
      data: { userId: org.id, roleCode: 'organizer', eventId: evt.id },
    });

    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf');
    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ email: 'org.file@ogr.balikesir.edu.tr', password: pass });
    const csrf = loginRes.body.csrfToken as string;

    const okRes = await agent
      .post(`/api/files/events/${evt.id}/public-image`)
      .set('X-CSRF-Token', csrf)
      .attach('file', VALID_PNG, { filename: 'logo.png', contentType: 'image/png' });
    expect(okRes.status).toBe(201);
    expect(okRes.body.file.url).toContain(`/events/${evt.id}/themes/`);
    expect(okRes.body.file.url.endsWith('.png')).toBe(true);

    const evilRes = await agent
      .post(`/api/files/events/${evt.id}/public-image`)
      .set('X-CSRF-Token', csrf)
      .attach('file', Buffer.from('<script>alert(1)</script>'), {
        filename: 'xss.png',
        contentType: 'image/png',
      });
    expect(evilRes.status).toBe(400);
  });
});
