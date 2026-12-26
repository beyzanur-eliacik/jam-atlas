import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setStorageAdapterForTests } from '../../src/adapters/storage.adapter.js';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

const VALID_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n', 'ascii');
const FAKE_PDF_EXE = Buffer.from('MZ\x90\x00\x03\x00\x00\x00zararli', 'binary');

describe('hesapsiz basvuru, domain, PDF private kova ve takip (KT 01, 02, 19)', () => {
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
          `http://localhost:9000/${params.bucket}/${params.objectKey}?X-Amz-Expires=${params.expiresInSeconds}`,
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

  it('hesapsiz basvuru alir, izinli domain ve PDF magic-byte dogrular, takip gunceller ve imzali URL verir', async () => {
    const now = Date.now();
    const evt = await prisma.event.create({
      data: {
        slug: 'baun-jam-apply',
        title: 'BAUN Jam Apply',
        year: 2026,
        status: 'published',
        visibility: 'public',
        applicationStartsAt: new Date(now - 3600_000),
        applicationEndsAt: new Date(now + 3600_000),
      },
    });

    const org = await prisma.user.create({
      data: {
        email: 'org.apply@ogr.balikesir.edu.tr',
        fullName: 'Org Apply',
        passwordHash: await hashPassword(pass),
      },
    });
    await prisma.roleAssignment.create({
      data: { userId: org.id, roleCode: 'organizer', eventId: evt.id },
    });

    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf');
    const csrfToken = csrfRes.body.csrfToken as string;

    // 1. Izin verilmeyen e-posta domaini reddedilir (KT 01)
    const badDomain = await agent
      .post(`/api/applications/events/${evt.slug}/submit`)
      .set('X-CSRF-Token', csrfToken)
      .field('email', 'disardan@gmail.com')
      .field('fullName', 'Sentetik Dis Aday')
      .field('roleTrack', 'programmer')
      .field('studentNumber', '20240001')
      .field('department', 'Bilgisayar Müh.')
      .field('studyYear', '2')
      .field('motivation', 'Katılmak istiyorum')
      .attach('transcript', VALID_PDF, { filename: 'tr.pdf', contentType: 'application/pdf' });
    expect(badDomain.status).toBe(400);

    // 2. Sahte PDF (EXE magic-byte) reddedilir (KT 02, 19)
    const badPdf = await agent
      .post(`/api/applications/events/${evt.slug}/submit`)
      .set('X-CSRF-Token', csrfToken)
      .field('email', 'aday.gecerli@ogr.balikesir.edu.tr')
      .field('fullName', 'Sentetik Aday')
      .field('roleTrack', 'programmer')
      .field('studentNumber', '20240002')
      .field('department', 'Bilgisayar Müh.')
      .field('studyYear', '2')
      .field('motivation', 'Katılmak istiyorum')
      .attach('transcript', FAKE_PDF_EXE, {
        filename: 'sahte.pdf',
        contentType: 'application/pdf',
      });
    expect(badPdf.status).toBe(400);

    // 3. Gecerli hesapsiz basvuru + private kova kaydi
    const okRes = await agent
      .post(`/api/applications/events/${evt.slug}/submit`)
      .set('X-CSRF-Token', csrfToken)
      .field('email', 'aday.gecerli@ogr.balikesir.edu.tr')
      .field('fullName', 'Sentetik Aday')
      .field('roleTrack', 'programmer')
      .field('studentNumber', '20240002')
      .field('department', 'Bilgisayar Müh.')
      .field('studyYear', '2')
      .field('motivation', 'İlk motivasyon metnim')
      .attach('transcript', VALID_PDF, {
        filename: 'transkript.pdf',
        contentType: 'application/pdf',
      });
    expect(okRes.status).toBe(201);
    const trackingToken = okRes.body.trackingToken as string;
    const applicationId = okRes.body.applicationId as string;

    const storedApp = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { transcriptFile: true },
    });
    expect(storedApp?.transcriptFile?.bucket).toBe('private');
    expect(storedApp?.trackingTokenHash).not.toBe(trackingToken);

    // 4. Takip tokeni ile goruntuleme ve sure icinde guncelleme
    const trackRes = await agent.get(
      `/api/applications/track?token=${encodeURIComponent(trackingToken)}`,
    );
    expect(trackRes.status).toBe(200);
    expect(trackRes.body.application.canEdit).toBe(true);

    const patchRes = await agent
      .patch('/api/applications/track')
      .set('X-CSRF-Token', csrfToken)
      .send({ token: trackingToken, motivation: 'Güncellenmiş motivasyon metni' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.application.motivation).toBe('Güncellenmiş motivasyon metni');

    // 5. Yetkisiz kisi imzali transkript URL alamaz; yetkili organizator kisa omurlu imzali URL alir
    const unauthUrl = await agent.get(`/api/applications/${applicationId}/transcript-url`);
    expect(unauthUrl.status).toBe(403);

    const orgAgent = request.agent(app);
    const orgCsrf = await orgAgent.get('/api/auth/csrf');
    const loginRes = await orgAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', orgCsrf.body.csrfToken)
      .send({ email: 'org.apply@ogr.balikesir.edu.tr', password: pass });
    expect(loginRes.status).toBe(200);

    const signedUrlRes = await orgAgent.get(`/api/applications/${applicationId}/transcript-url`);
    expect(signedUrlRes.status).toBe(200);
    expect(signedUrlRes.body.url).toContain('/private/transcripts/');
    expect(signedUrlRes.body.expiresInSeconds).toBe(120);

    // 6. Basvuru suresi dolunca token ile guncelleme engellenir
    await prisma.event.update({
      where: { id: evt.id },
      data: { applicationEndsAt: new Date(Date.now() - 1000) },
    });
    const expiredPatch = await agent
      .patch('/api/applications/track')
      .set('X-CSRF-Token', csrfToken)
      .send({ token: trackingToken, motivation: 'Geç kalan güncelleme' });
    expect(expiredPatch.status).toBe(409);
  });
});
