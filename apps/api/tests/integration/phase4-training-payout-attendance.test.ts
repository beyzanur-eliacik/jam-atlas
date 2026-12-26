import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { hashQrToken } from '../../src/services/attendance.service.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('Faz 4: egitim, yoklama ve hakedis entegrasyonu (KT 07, 08, 16, 17, 18)', () => {
  const prisma = createTestPrismaClient();
  const app = createApp();
  const pass = 'TestParola2026!';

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

  it('suresi dolmus QR ve mukerrer yoklamayi reddeder (Kabul 07 & 08)', async () => {
    const pwHash = await hashPassword(pass);
    const [event, organizer, participant] = await Promise.all([
      prisma.event.create({
        data: { slug: 'yoklama-evt', title: 'Yoklama Kampi', status: 'published' },
      }),
      prisma.user.create({
        data: { email: 'org.yok@balikesir.edu.tr', fullName: 'Org Yok', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: {
          email: 'kat.yok@ogr.balikesir.edu.tr',
          fullName: 'Katilimci Yok',
          passwordHash: pwHash,
        },
      }),
    ]);

    await prisma.roleAssignment.createMany({
      data: [
        { userId: organizer.id, roleCode: 'organizer', eventId: event.id },
        { userId: participant.id, roleCode: 'participant', eventId: event.id },
      ],
    });

    const orgSess = await loginAs('org.yok@balikesir.edu.tr');
    const partSess = await loginAs('kat.yok@ogr.balikesir.edu.tr');

    const sessionRes = await orgSess.agent
      .post(`/api/events/${event.id}/training/sessions`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({
        title: 'Unity Temelleri',
        startsAt: new Date(Date.now() + 3600_000).toISOString(),
        endsAt: new Date(Date.now() + 7200_000).toISOString(),
        plannedMinutes: 60,
        isAttendanceRequired: true,
        instructors: [],
      });
    expect(sessionRes.status).toBe(201);
    const sessionId = sessionRes.body.id as string;

    // 1. Suresi dolmus QR token olustur (KT 07)
    const expiredRawToken = 'expired-qr-token-1234567890';
    await prisma.attendanceQrToken.create({
      data: {
        sessionId,
        tokenHash: hashQrToken(expiredRawToken),
        expiresAt: new Date(Date.now() - 60_000),
        createdById: organizer.id,
      },
    });

    const expiredRes = await partSess.agent
      .post(`/api/training/sessions/${sessionId}/attendance/qr/check-in`)
      .set('X-CSRF-Token', partSess.csrfToken)
      .send({ token: expiredRawToken });
    expect(expiredRes.status).toBe(410);

    // 2. Gecerli QR olustur, yoklama al ve mukerrer denemeyi reddet (KT 08)
    const qrIssueRes = await orgSess.agent
      .post(`/api/training/sessions/${sessionId}/attendance/qr`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({ ttlSeconds: 300 });
    expect(qrIssueRes.status).toBe(201);
    const activeToken = qrIssueRes.body.token as string;

    const firstCheckin = await partSess.agent
      .post(`/api/training/sessions/${sessionId}/attendance/qr/check-in`)
      .set('X-CSRF-Token', partSess.csrfToken)
      .send({ token: activeToken });
    expect(firstCheckin.status).toBe(201);

    const dupCheckin = await partSess.agent
      .post(`/api/training/sessions/${sessionId}/attendance/qr/check-in`)
      .set('X-CSRF-Token', partSess.csrfToken)
      .send({ token: activeToken });
    expect(dupCheckin.status).toBe(409);
  });

  it('hakedis defterini korur, duzeltmeyi denetler ve ucret gizliligini saglar (KT 16, 17, 18)', async () => {
    const pwHash = await hashPassword(pass);
    const [event, organizer, instA, instB] = await Promise.all([
      prisma.event.create({
        data: { slug: 'ucret-evt', title: 'Egitim Ucret', status: 'published' },
      }),
      prisma.user.create({
        data: { email: 'org.pay@balikesir.edu.tr', fullName: 'Org Pay', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'egitmen.a@balikesir.edu.tr', fullName: 'Egitmen A', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'egitmen.b@balikesir.edu.tr', fullName: 'Egitmen B', passwordHash: pwHash },
      }),
    ]);

    await prisma.roleAssignment.createMany({
      data: [
        { userId: organizer.id, roleCode: 'organizer', eventId: event.id },
        { userId: instA.id, roleCode: 'instructor', eventId: event.id },
        { userId: instB.id, roleCode: 'instructor', eventId: event.id },
      ],
    });

    const orgSess = await loginAs('org.pay@balikesir.edu.tr');
    const instASess = await loginAs('egitmen.a@balikesir.edu.tr');
    const instBSess = await loginAs('egitmen.b@balikesir.edu.tr');

    const sessRes = await orgSess.agent
      .post(`/api/events/${event.id}/training/sessions`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({
        title: 'Shader Atolyesi',
        startsAt: new Date(Date.now() + 3600_000).toISOString(),
        endsAt: new Date(Date.now() + 7200_000).toISOString(),
        plannedMinutes: 60,
        isAttendanceRequired: true,
        instructors: [{ userId: instA.id, role: 'LEAD' }],
      });
    expect(sessRes.status).toBe(201);
    const sessionId = sessRes.body.id as string;

    // Sure duzeltmesi (KT 17)
    const actualRes = await orgSess.agent
      .patch(`/api/training/sessions/${sessionId}/actual-minutes`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({ actualMinutes: 90 });
    expect(actualRes.status).toBe(200);
    expect(actualRes.body.actualMinutes).toBe(90);

    // Tarife tanimla ve hakedis hesapla
    const rateRes = await orgSess.agent
      .post(`/api/events/${event.id}/payouts/rates`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({ userId: instA.id, roleType: 'LEAD', hourlyRate: 400, currency: 'TRY' });
    expect(rateRes.status).toBe(201);

    const calcRes = await orgSess.agent
      .post(`/api/events/${event.id}/training/sessions/${sessionId}/payouts/calculate`)
      .set('X-CSRF-Token', orgSess.csrfToken);
    expect(calcRes.status).toBe(201);
    expect(calcRes.body).toHaveLength(1);
    const ledgerId = calcRes.body[0].id as string;
    expect(Number(calcRes.body[0].amount)).toBe(600); // 90 dk * 400 / 60

    // KT 16: InstructorPayoutLedger append-only DB trigger UPDATE/DELETE'i engeller
    await expect(
      prisma.$executeRaw`UPDATE "InstructorPayoutLedger" SET amount = 9999 WHERE id = ${ledgerId}`,
    ).rejects.toThrow(/append-only/i);
    await expect(
      prisma.$executeRaw`DELETE FROM "InstructorPayoutLedger" WHERE id = ${ledgerId}`,
    ).rejects.toThrow(/append-only/i);

    // Duzeltme kaydi ayri satirda eklenir (KT 16 & 17)
    const adjRes = await orgSess.agent
      .post(`/api/events/${event.id}/payouts/adjustments`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({
        refLedgerId: ledgerId,
        amountDelta: 150,
        status: 'APPROVED',
        note: 'Ek mentorluk suresi duzeltmesi',
      });
    expect(adjRes.status).toBe(201);

    // KT 18: Baskasinin ucreti okunamaz
    const instAListAll = await instASess.agent.get(`/api/events/${event.id}/payouts`);
    expect(instAListAll.status).toBe(403);

    const instBOwn = await instBSess.agent.get(`/api/events/${event.id}/payouts/me`);
    expect(instBOwn.status).toBe(200);
    expect(instBOwn.body).toHaveLength(0);

    const instAOwn = await instASess.agent.get(`/api/events/${event.id}/payouts/me`);
    expect(instAOwn.status).toBe(200);
    expect(instAOwn.body).toHaveLength(2);
  });
});
