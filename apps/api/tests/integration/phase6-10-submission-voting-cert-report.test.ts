import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setStorageAdapterForTests } from '../../src/adapters/storage.adapter.js';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('Faz 6-10: teslim suresi, HTML5 izolasyon, juri oylama, sertifika iptal ve raporlar (KT 13, 14, 15, 22, 23, 24)', () => {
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
        return Promise.resolve({ bucket: 'private', objectKey: params.objectKey });
      },
      putGameObject(params) {
        return Promise.resolve({
          bucket: 'games',
          objectKey: params.objectKey,
          publicUrl: `http://games.localhost:8080/${params.objectKey}`,
        });
      },
      createSignedDownloadUrl(params) {
        return Promise.resolve(`http://localhost:9000/${params.bucket}/${params.objectKey}`);
      },
    });
  });

  beforeEach(async () => {
    await resetTestDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await disconnectPrisma();
  });

  async function loginAs(email: string) {
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf');
    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ email, password: pass });
    expect(loginRes.status).toBe(200);
    return {
      agent,
      csrfToken: loginRes.body.csrfToken as string,
      userId: loginRes.body.user.id as string,
    };
  }

  it('sure sonrasi teslimi engeller ve HTML5 oyun buildlerini izole eder (KT 13 & 23)', async () => {
    const pwHash = await hashPassword(pass);
    const [activeEvent, expiredEvent, organizer, participant] = await Promise.all([
      prisma.event.create({
        data: {
          slug: 'aktif-jam',
          title: 'Aktif Jam',
          status: 'published',
          jamEndsAt: new Date(Date.now() + 3600_000),
        },
      }),
      prisma.event.create({
        data: {
          slug: 'bitmis-jam',
          title: 'Bitmis Jam',
          status: 'published',
          jamEndsAt: new Date(Date.now() - 60_000),
        },
      }),
      prisma.user.create({
        data: { email: 'org.sub@balikesir.edu.tr', fullName: 'Org Sub', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'kat.sub@ogr.balikesir.edu.tr', fullName: 'Kat Sub', passwordHash: pwHash },
      }),
    ]);

    await prisma.roleAssignment.createMany({
      data: [
        { userId: organizer.id, roleCode: 'organizer', eventId: activeEvent.id },
        { userId: organizer.id, roleCode: 'organizer', eventId: expiredEvent.id },
        { userId: participant.id, roleCode: 'participant', eventId: activeEvent.id },
        { userId: participant.id, roleCode: 'participant', eventId: expiredEvent.id },
      ],
    });

    const [activeTeam, expiredTeam] = await Promise.all([
      prisma.team.create({
        data: {
          eventId: activeEvent.id,
          name: 'Aktif Takim',
          slug: 'aktif-takim',
          members: { create: { userId: participant.id, role: 'LEADER' } },
        },
      }),
      prisma.team.create({
        data: {
          eventId: expiredEvent.id,
          name: 'Bitmis Takim',
          slug: 'bitmis-takim',
          members: { create: { userId: participant.id, role: 'LEADER' } },
        },
      }),
    ]);

    const partSess = await loginAs('kat.sub@ogr.balikesir.edu.tr');

    // KT 13: Sure dolmus etkinlikte teslim engellenir
    const lateSub = await partSess.agent
      .post(`/api/events/${expiredEvent.id}/submissions`)
      .set('X-CSRF-Token', partSess.csrfToken)
      .send({
        teamId: expiredTeam.id,
        title: 'Gec Kalan Oyun',
        slug: 'gec-kalan-oyun',
        summary: 'Sure sonrasi teslim denemesi.',
      });
    expect(lateSub.status).toBe(400);

    // Aktif etkinlikte teslim basarili
    const subRes = await partSess.agent
      .post(`/api/events/${activeEvent.id}/submissions`)
      .set('X-CSRF-Token', partSess.csrfToken)
      .send({
        teamId: activeTeam.id,
        title: 'Deniz Feneri',
        slug: 'deniz-feneri',
        summary: 'Izole HTML5 oyunu.',
      });
    expect(subRes.status).toBe(201);
    const submissionId = subRes.body.id as string;

    // KT 23: Ana uygulama origin'i (APP_ORIGIN=http://localhost:5173) uzerinden build reddedilir
    const sameOriginBuild = await partSess.agent
      .post(`/api/submissions/${submissionId}/builds`)
      .set('X-CSRF-Token', partSess.csrfToken)
      .send({
        platform: 'WEB',
        version: '1.0.0',
        entryUrl: 'http://localhost:5173/evil.html',
        isPlayable: true,
      });
    expect(sameOriginBuild.status).toBe(400);

    // allow-same-origin bayragi sunucuda otomatik temizlenir
    const safeBuild = await partSess.agent
      .post(`/api/submissions/${submissionId}/builds`)
      .set('X-CSRF-Token', partSess.csrfToken)
      .send({
        platform: 'WEB',
        version: '1.0.0',
        entryUrl: 'http://games.localhost:8080/game/index.html',
        isPlayable: true,
        sandboxFlags: 'allow-scripts allow-same-origin allow-pointer-lock',
      });
    expect(safeBuild.status).toBe(201);
    expect(safeBuild.body.sandboxFlags).not.toContain('allow-same-origin');

    // Multipart upload games kovasina / GAMES_ORIGIN adresine yuklenir
    const uploadRes = await partSess.agent
      .post(`/api/submissions/${submissionId}/builds/upload`)
      .set('X-CSRF-Token', partSess.csrfToken)
      .attach('file', Buffer.from('<!doctype html><h1>Jam Game</h1>', 'utf8'), {
        filename: 'index.html',
        contentType: 'text/html',
      });
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.entryUrl).toContain('http://games.localhost:8080/');
  });

  it('juri oy izolasyonu, hatali agirlik reddi, es zamanli oylama, sertifika iptal ve PDF raporunu dogrular (KT 14, 15, 22, 24)', async () => {
    const pwHash = await hashPassword(pass);
    const [event, organizer, jury1, jury2, participant] = await Promise.all([
      prisma.event.create({
        data: { slug: 'oylama-evt', title: 'Oylama Kampi', status: 'published' },
      }),
      prisma.user.create({
        data: { email: 'org.vote@balikesir.edu.tr', fullName: 'Org Vote', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'jury1@jamatlas.local', fullName: 'Juri 1', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'jury2@jamatlas.local', fullName: 'Juri 2', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: {
          email: 'kat.vote@ogr.balikesir.edu.tr',
          fullName: 'Kat Vote',
          passwordHash: pwHash,
        },
      }),
    ]);

    await prisma.roleAssignment.createMany({
      data: [
        { userId: organizer.id, roleCode: 'organizer', eventId: event.id },
        { userId: jury1.id, roleCode: 'jury', eventId: event.id },
        { userId: jury2.id, roleCode: 'jury', eventId: event.id },
        { userId: participant.id, roleCode: 'participant', eventId: event.id },
      ],
    });

    const team = await prisma.team.create({
      data: {
        eventId: event.id,
        name: 'Juri Test Ekibi',
        slug: 'juri-test-ekibi',
        members: { create: { userId: participant.id, role: 'LEADER' } },
      },
    });
    const submission = await prisma.gameSubmission.create({
      data: {
        eventId: event.id,
        teamId: team.id,
        title: 'Pusula',
        slug: 'pusula',
        summary: 'Test oyunu',
        status: 'PUBLISHED',
      },
    });

    const orgSess = await loginAs('org.vote@balikesir.edu.tr');
    const j1Sess = await loginAs('jury1@jamatlas.local');
    const j2Sess = await loginAs('jury2@jamatlas.local');
    const partSess = await loginAs('kat.vote@ogr.balikesir.edu.tr');

    // KT 15: Hatali agirlik (0 veya negatif) reddedilir
    const badCrit = await orgSess.agent
      .post(`/api/events/${event.id}/voting/criteria`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({ name: 'Bozuk', weight: 0, maxScore: 5 });
    expect(badCrit.status).toBe(400);

    const critRes = await orgSess.agent
      .post(`/api/events/${event.id}/voting/criteria`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({ name: 'Oynanis', weight: 2, maxScore: 5 });
    expect(critRes.status).toBe(201);
    const criterionId = critRes.body.id as string;

    // KT 14 & 24: Juri 1 govdeye jury2 id yazsa bile yalnizca kendi adina oy atar; es zamanli oylar tutarlidir
    const [v1, v2] = await Promise.all([
      j1Sess.agent
        .post(`/api/submissions/${submission.id}/votes`)
        .set('X-CSRF-Token', j1Sess.csrfToken)
        .send({ criterionId, score: 5, voterId: jury2.id }),
      j2Sess.agent
        .post(`/api/submissions/${submission.id}/votes`)
        .set('X-CSRF-Token', j2Sess.csrfToken)
        .send({ criterionId, score: 3 }),
    ]);
    expect(v1.status).toBe(201);
    expect(v2.status).toBe(201);
    expect(v1.body.voterId).toBe(jury1.id);
    expect(v2.body.voterId).toBe(jury2.id);

    const resultsRes = await orgSess.agent.get(`/api/events/${event.id}/voting/results`);
    expect(resultsRes.status).toBe(200);
    expect(resultsRes.body[0].voteCount).toBe(2);
    expect(resultsRes.body[0].weightedAverage).toBe(4);

    // KT 22: Sertifika olusturma, iptal etme, dogrulama ve PDF indirme
    const certRes = await orgSess.agent
      .post(`/api/events/${event.id}/certificates`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({ userId: participant.id, role: 'Katilimci' });
    expect(certRes.status).toBe(201);
    const certId = certRes.body.id as string;
    const certCode = certRes.body.code as string;

    const verifyOk = await request(app).get(`/api/certificates/verify/${certCode}`);
    expect(verifyOk.status).toBe(200);
    expect(verifyOk.body.valid).toBe(true);

    const revokeRes = await orgSess.agent
      .post(`/api/certificates/${certId}/revoke`)
      .set('X-CSRF-Token', orgSess.csrfToken);
    expect(revokeRes.status).toBe(200);

    const verifyRevoked = await request(app).get(`/api/certificates/verify/${certCode}`);
    expect(verifyRevoked.status).toBe(200);
    expect(verifyRevoked.body.valid).toBe(false);
    expect(verifyRevoked.body.status).toBe('REVOKED');

    const certPdf = await request(app).get(`/api/certificates/${certCode}/pdf`);
    expect(certPdf.status).toBe(200);
    expect(certPdf.headers['content-type']).toContain('application/pdf');
    expect(Buffer.from(certPdf.body).toString('ascii')).toContain('%PDF-1.4');

    // Rapor PDF disa aktarma (yalnizca organizator/admin; katilimci 403)
    const partReportForbidden = await partSess.agent.get(
      `/api/events/${event.id}/export?format=pdf`,
    );
    expect(partReportForbidden.status).toBe(403);

    const orgReportPdf = await orgSess.agent.get(`/api/events/${event.id}/export?format=pdf`);
    expect(orgReportPdf.status).toBe(200);
    expect(orgReportPdf.headers['content-type']).toContain('application/pdf');
  });
});
