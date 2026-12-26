import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { hashToken } from '../../src/lib/tokens.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('es zamanli kabul kota kilidi, otomatik hesap ve yedek daveti (KT 04, 06)', () => {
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

  async function loginAs(email: string, customPass = pass) {
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf');
    const res = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ email, password: customPass });
    return { status: res.status, agent, csrfToken: res.body.csrfToken as string, body: res.body };
  }

  it('FOR UPDATE kilidiyle paralel kabulde kontenjan asilmaz; otomatik hesap ve yedek daveti calisir', async () => {
    const pwHash = await hashPassword(pass);
    const [evt, org] = await Promise.all([
      prisma.event.create({
        data: {
          slug: 'jam-quota-test',
          title: 'Jam Kota Testi',
          year: 2026,
          status: 'published',
          programmerQuota: 1,
          designerQuota: 1,
        },
      }),
      prisma.user.create({
        data: {
          email: 'org.quota@ogr.balikesir.edu.tr',
          fullName: 'Org Quota',
          passwordHash: pwHash,
        },
      }),
    ]);
    await prisma.roleAssignment.create({
      data: { userId: org.id, roleCode: 'organizer', eventId: evt.id },
    });

    const [a1, a2, a3] = await Promise.all([
      prisma.application.create({
        data: {
          eventId: evt.id,
          trackingTokenHash: hashToken('tok-q-1'),
          email: 'aday1.q@ogr.balikesir.edu.tr',
          fullName: 'Aday Bir',
          roleTrack: 'programmer',
          status: 'under_review',
          totalScore: 95,
        },
      }),
      prisma.application.create({
        data: {
          eventId: evt.id,
          trackingTokenHash: hashToken('tok-q-2'),
          email: 'aday2.q@ogr.balikesir.edu.tr',
          fullName: 'Aday Iki',
          roleTrack: 'programmer',
          status: 'under_review',
          totalScore: 90,
        },
      }),
      prisma.application.create({
        data: {
          eventId: evt.id,
          trackingTokenHash: hashToken('tok-q-3'),
          email: 'aday3.q@ogr.balikesir.edu.tr',
          fullName: 'Aday Uc',
          roleTrack: 'programmer',
          status: 'waitlisted',
          waitlistRank: 1,
          totalScore: 85,
        },
      }),
    ]);

    const sOrg1 = await loginAs('org.quota@ogr.balikesir.edu.tr');
    const sOrg2 = await loginAs('org.quota@ogr.balikesir.edu.tr');

    // 1. Kontenjan=1 iken iki paralel kabul istegi gonderilir; yalnizca biri basarili olmali (KT 04)
    const [r1, r2] = await Promise.all([
      sOrg1.agent
        .post(`/api/applications/${a1.id}/decide`)
        .set('X-CSRF-Token', sOrg1.csrfToken)
        .send({ action: 'accept' }),
      sOrg2.agent
        .post(`/api/applications/${a2.id}/decide`)
        .set('X-CSRF-Token', sOrg2.csrfToken)
        .send({ action: 'accept' }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const acceptedApp = r1.status === 200 ? a1 : a2;
    const acceptedUser = await prisma.user.findUnique({ where: { email: acceptedApp.email } });
    expect(acceptedUser).not.toBeNull();
    // Otomatik hesap acma: mustChangePassword = true ve outbox kaydi olusmus olmali (KT 06)
    expect(acceptedUser?.mustChangePassword).toBe(true);
    const outboxCount = await prisma.emailOutbox.count({
      where: { recipientEmail: acceptedApp.email },
    });
    expect(outboxCount).toBe(1);

    // 2. Kabul edilen aday daveti reddettigi anda siradaki yedek (a3) otomatik davet edilir
    await prisma.user.update({
      where: { id: acceptedUser!.id },
      data: { passwordHash: pwHash, mustChangePassword: false },
    });
    const sWinner = await loginAs(acceptedApp.email);
    expect(sWinner.status).toBe(200);

    const declineRes = await sWinner.agent
      .post(`/api/applications/${acceptedApp.id}/respond`)
      .set('X-CSRF-Token', sWinner.csrfToken)
      .send({ decision: 'decline' });
    expect(declineRes.status).toBe(200);
    expect(declineRes.body.status).toBe('declined');
    expect(declineRes.body.waitlistInvitedId).toBe(a3.id);

    const waitlistedAfter = await prisma.application.findUnique({ where: { id: a3.id } });
    expect(waitlistedAfter?.status).toBe('waitlist_invited');
    expect(waitlistedAfter?.userId).not.toBeNull();

    // 3. Yedekten davet edilen aday onayladiginda participant rolu atanir
    await prisma.user.update({
      where: { id: waitlistedAfter!.userId! },
      data: { passwordHash: pwHash, mustChangePassword: false },
    });
    const sWaitlist = await loginAs(a3.email);
    const confirmRes = await sWaitlist.agent
      .post(`/api/applications/${a3.id}/respond`)
      .set('X-CSRF-Token', sWaitlist.csrfToken)
      .send({ decision: 'accept' });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.status).toBe('confirmed');

    const participantRole = await prisma.roleAssignment.findFirst({
      where: { userId: waitlistedAfter!.userId!, eventId: evt.id, roleCode: 'participant' },
    });
    expect(participantRole).not.toBeNull();
  });
});
