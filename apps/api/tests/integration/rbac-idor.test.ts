import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('RBAC, etkinlik izolasyonu, pasiflestirme ve IDOR korumasi', () => {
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

  it('farkli etkinligin organizatoru baska etkinlige erisemez ve bir etkinlige birden fazla organizator atanabilir', async () => {
    const pwHash = await hashPassword(pass);
    const [eventA, eventB, admin, orgA, targetUser] = await Promise.all([
      prisma.event.create({ data: { slug: 'evt-a', title: 'Etkinlik A', status: 'published' } }),
      prisma.event.create({ data: { slug: 'evt-b', title: 'Etkinlik B', status: 'published' } }),
      prisma.user.create({
        data: { email: 'admin@jamatlas.local', fullName: 'Admin', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'org.a@ogr.balikesir.edu.tr', fullName: 'Org A', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: {
          email: 'katilimci@ogr.balikesir.edu.tr',
          fullName: 'Katilimci',
          passwordHash: pwHash,
        },
      }),
    ]);

    await prisma.roleAssignment.createMany({
      data: [
        { userId: admin.id, roleCode: 'system_admin', eventId: null },
        { userId: orgA.id, roleCode: 'organizer', eventId: eventA.id },
      ],
    });

    const orgSession = await loginAs('org.a@ogr.balikesir.edu.tr');

    // Org A kendi etkinligine ikinci bir organizator atayabilir
    const assignOwn = await orgSession.agent
      .post(`/api/roles/events/${eventA.id}/assignments`)
      .set('X-CSRF-Token', orgSession.csrfToken)
      .send({ userId: targetUser.id, roleCode: 'organizer', eventId: eventA.id });
    expect(assignOwn.status).toBe(201);

    // Org A kendi etkinliginde system_admin atayamaz
    const escalateRes = await orgSession.agent
      .post(`/api/roles/events/${eventA.id}/assignments`)
      .set('X-CSRF-Token', orgSession.csrfToken)
      .send({ userId: targetUser.id, roleCode: 'system_admin', eventId: eventA.id });
    expect(escalateRes.status).toBe(403);

    // Org A baska etkinlige (Event B) erisemez (okuma, rol atama, denetim logu)
    const readOtherEvent = await orgSession.agent.get(`/api/roles/events/${eventB.id}/assignments`);
    expect(readOtherEvent.status).toBe(403);

    const assignOtherEvent = await orgSession.agent
      .post(`/api/roles/events/${eventB.id}/assignments`)
      .set('X-CSRF-Token', orgSession.csrfToken)
      .send({ userId: targetUser.id, roleCode: 'jury', eventId: eventB.id });
    expect(assignOtherEvent.status).toBe(403);

    const auditOtherEvent = await orgSession.agent.get(`/api/audit-logs?eventId=${eventB.id}`);
    expect(auditOtherEvent.status).toBe(403);
  });

  it('IDOR: baska kullanicinin profilini ve oturumunu okuma/degistirme reddedilir', async () => {
    const pwHash = await hashPassword(pass);
    const [userA, userB] = await Promise.all([
      prisma.user.create({
        data: { email: 'user.a@ogr.balikesir.edu.tr', fullName: 'User A', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'user.b@ogr.balikesir.edu.tr', fullName: 'User B', passwordHash: pwHash },
      }),
    ]);
    await prisma.roleAssignment.createMany({
      data: [
        { userId: userA.id, roleCode: 'applicant', eventId: null },
        { userId: userB.id, roleCode: 'applicant', eventId: null },
      ],
    });

    const sessionA = await loginAs('user.a@ogr.balikesir.edu.tr');
    const sessionB = await loginAs('user.b@ogr.balikesir.edu.tr');

    const bSessions = await prisma.session.findFirstOrThrow({ where: { userId: userB.id } });

    expect((await sessionA.agent.get(`/api/users/${userB.id}`)).status).toBe(403);
    expect(
      (
        await sessionA.agent
          .patch(`/api/users/${userB.id}/profile`)
          .set('X-CSRF-Token', sessionA.csrfToken)
          .send({ fullName: 'Ele Gecirilmis Ad' })
      ).status,
    ).toBe(403);
    expect((await sessionA.agent.get(`/api/auth/sessions/user/${userB.id}`)).status).toBe(403);
    expect(
      (
        await sessionA.agent
          .delete(`/api/auth/sessions/${bSessions.id}`)
          .set('X-CSRF-Token', sessionA.csrfToken)
      ).status,
    ).toBe(403);

    // Kendi profilini guncelleyebilir
    const selfUpdate = await sessionB.agent
      .patch(`/api/users/${userB.id}/profile`)
      .set('X-CSRF-Token', sessionB.csrfToken)
      .send({ fullName: 'User B Guncel', bio: 'Oyun tasarimcisi' });
    expect(selfUpdate.status).toBe(200);
  });

  it('pasiflestirilen kullanicinin oturumu derhal gecersiz olur', async () => {
    const pwHash = await hashPassword(pass);
    const [admin, victim] = await Promise.all([
      prisma.user.create({
        data: { email: 'sysadmin@jamatlas.local', fullName: 'Sys Admin', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'victim@ogr.balikesir.edu.tr', fullName: 'Victim', passwordHash: pwHash },
      }),
    ]);
    await prisma.roleAssignment.createMany({
      data: [
        { userId: admin.id, roleCode: 'system_admin', eventId: null },
        { userId: victim.id, roleCode: 'applicant', eventId: null },
      ],
    });

    const adminSession = await loginAs('sysadmin@jamatlas.local');
    const victimSession = await loginAs('victim@ogr.balikesir.edu.tr');

    expect((await victimSession.agent.get(`/api/users/${victim.id}`)).status).toBe(200);

    const deactivateRes = await adminSession.agent
      .patch(`/api/users/${victim.id}/status`)
      .set('X-CSRF-Token', adminSession.csrfToken)
      .send({ status: 'inactive' });
    expect(deactivateRes.status).toBe(200);

    // Kurbanin aktif oturumu artik gecersiz
    const afterDeactivateMe = await victimSession.agent.get('/api/auth/me');
    expect(afterDeactivateMe.body.user).toBeNull();
    expect((await victimSession.agent.get(`/api/users/${victim.id}`)).status).toBe(403);
  });
});
