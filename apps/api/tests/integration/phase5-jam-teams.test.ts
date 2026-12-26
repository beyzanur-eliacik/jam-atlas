import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('Faz 5: takim sert kurallari, tema erken okuma engeli ve ayrilan uye (KT 10, 11, 12, 15)', () => {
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

  it('yetersiz tasarimciyla tutarsiz takim uretmez ve hatali agirliklari reddeder (KT 10 & 15)', async () => {
    const pwHash = await hashPassword(pass);
    const [event, organizer, dev1, dev2, dev3, designer1] = await Promise.all([
      prisma.event.create({
        data: { slug: 'takim-evt', title: 'Takim Kampi', status: 'published' },
      }),
      prisma.user.create({
        data: { email: 'org.team@balikesir.edu.tr', fullName: 'Org Team', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'dev1@ogr.balikesir.edu.tr', fullName: 'Dev 1', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'dev2@ogr.balikesir.edu.tr', fullName: 'Dev 2', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'dev3@ogr.balikesir.edu.tr', fullName: 'Dev 3', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'des1@ogr.balikesir.edu.tr', fullName: 'Designer 1', passwordHash: pwHash },
      }),
    ]);

    await prisma.roleAssignment.createMany({
      data: [
        { userId: organizer.id, roleCode: 'organizer', eventId: event.id },
        { userId: dev1.id, roleCode: 'participant', eventId: event.id },
        { userId: dev2.id, roleCode: 'participant', eventId: event.id },
        { userId: dev3.id, roleCode: 'participant', eventId: event.id },
        { userId: designer1.id, roleCode: 'participant', eventId: event.id },
      ],
    });

    await prisma.creativeInput.createMany({
      data: [
        {
          eventId: event.id,
          userId: dev1.id,
          ideaTitle: 'Fikir 1',
          pitch: 'Aciklama 1',
          preferredRole: 'Programcı',
          skills: ['Unity', 'C#'],
        },
        {
          eventId: event.id,
          userId: dev2.id,
          ideaTitle: 'Fikir 2',
          pitch: 'Aciklama 2',
          preferredRole: 'Programcı',
          skills: ['Godot', 'C#'],
        },
        {
          eventId: event.id,
          userId: dev3.id,
          ideaTitle: 'Fikir 3',
          pitch: 'Aciklama 3',
          preferredRole: 'Programcı',
          skills: ['React', 'TS'],
        },
        {
          eventId: event.id,
          userId: designer1.id,
          ideaTitle: 'Fikir 4',
          pitch: 'Aciklama 4',
          preferredRole: 'Tasarımcı',
          skills: ['Blender', 'PixelArt'],
        },
      ],
    });

    const orgSess = await loginAs('org.team@balikesir.edu.tr');

    // KT 15: Hatali agirlik reddedilir
    const badWeightRes = await orgSess.agent
      .put(`/api/events/${event.id}/jam-config`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({ weightTechOverlap: -2 });
    expect(badWeightRes.status).toBe(400);

    // KT 10: 1 tasarimci varken her takimda min 1 tasarimci kuraliyla 2 takim istenirse reddedilir
    const invalidForm = await orgSess.agent
      .post(`/api/events/${event.id}/teams/auto-form/preview`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({ teamCount: 2, minDesignersPerTeam: 1, maxMembersPerTeam: 4 });
    expect(invalidForm.status).toBe(400);

    // 1 takim icin preview -> onay calisir
    const validForm = await orgSess.agent
      .post(`/api/events/${event.id}/teams/auto-form/confirm`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({ teamCount: 1, minDesignersPerTeam: 1, maxMembersPerTeam: 4 });
    expect(validForm.status).toBe(201);
    expect(validForm.body.teams[0].members).toHaveLength(4);
  });

  it('tema aciklanmadan erken okumayi engeller ve ayrilan uyenin yetkisini kaldirir (KT 11 & 12)', async () => {
    const pwHash = await hashPassword(pass);
    const [event, organizer, member1, member2] = await Promise.all([
      prisma.event.create({ data: { slug: 'tema-evt', title: 'Tema Jam', status: 'published' } }),
      prisma.user.create({
        data: { email: 'org.jam@balikesir.edu.tr', fullName: 'Org Jam', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'm1@ogr.balikesir.edu.tr', fullName: 'Uye 1', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'm2@ogr.balikesir.edu.tr', fullName: 'Uye 2', passwordHash: pwHash },
      }),
    ]);

    await prisma.roleAssignment.createMany({
      data: [
        { userId: organizer.id, roleCode: 'organizer', eventId: event.id },
        { userId: member1.id, roleCode: 'participant', eventId: event.id },
        { userId: member2.id, roleCode: 'participant', eventId: event.id },
      ],
    });

    const orgSess = await loginAs('org.jam@balikesir.edu.tr');
    const m1Sess = await loginAs('m1@ogr.balikesir.edu.tr');
    const m2Sess = await loginAs('m2@ogr.balikesir.edu.tr');

    // KT 11: Aciklama saati gelecekteyse katilimci okuyamaz
    await orgSess.agent
      .put(`/api/events/${event.id}/jam-theme`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({
        jamThemeTitle: 'Gizli Fener',
        jamThemeDescription: 'Sureniz baslayinca aciklanacak tema.',
        jamThemeRevealAt: new Date(Date.now() + 3600_000).toISOString(),
      });

    const earlyRead = await m1Sess.agent.get(`/api/events/${event.id}/jam-theme`);
    expect(earlyRead.status).toBe(403);
    expect(earlyRead.body.title).toBeUndefined();

    // Organizator zamandan once de okuyabilir
    const orgEarlyRead = await orgSess.agent.get(`/api/events/${event.id}/jam-theme`);
    expect(orgEarlyRead.status).toBe(200);
    expect(orgEarlyRead.body.title).toBe('Gizli Fener');

    // Aciklama zamani gelince katilimci okur
    await orgSess.agent
      .put(`/api/events/${event.id}/jam-theme`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({
        jamThemeTitle: 'Gizli Fener',
        jamThemeDescription: 'Artik acik.',
        jamThemeRevealAt: new Date(Date.now() - 60_000).toISOString(),
      });
    const revealedRead = await m1Sess.agent.get(`/api/events/${event.id}/jam-theme`);
    expect(revealedRead.status).toBe(200);
    expect(revealedRead.body.title).toBe('Gizli Fener');

    // KT 12: Takim kur, ayrilan uye kalp atisi gonderemez/okuyamaz; baska takim goremez
    const teamRes = await m1Sess.agent
      .post(`/api/events/${event.id}/teams`)
      .set('X-CSRF-Token', m1Sess.csrfToken)
      .send({ name: 'Atlas Ekibi', slug: 'atlas-ekibi', maxMembers: 4 });
    expect(teamRes.status).toBe(201);
    const teamId = teamRes.body.id as string;

    const otherHbRead = await m2Sess.agent.get(`/api/teams/${teamId}/heartbeats`);
    expect(otherHbRead.status).toBe(403);

    const leaveRes = await m1Sess.agent
      .delete(`/api/teams/${teamId}/members/${member1.id}`)
      .set('X-CSRF-Token', m1Sess.csrfToken);
    expect(leaveRes.status).toBe(200);

    const postAfterLeave = await m1Sess.agent
      .post(`/api/teams/${teamId}/heartbeats`)
      .set('X-CSRF-Token', m1Sess.csrfToken)
      .send({ mood: 'GOOD', summary: 'Ayrildiktan sonra yetkisiz gonderi' });
    expect(postAfterLeave.status).toBe(403);
  });
});
