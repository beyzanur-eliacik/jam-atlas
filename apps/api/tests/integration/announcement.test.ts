import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { getEnv } from '../../src/config/env.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { decryptOutboxPayload } from '../../src/lib/tokens.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('duyuru, zamanli yayin, bildirim ve e-posta sablonu entegrasyonu', () => {
  const prisma = createTestPrismaClient();
  const app = createApp();
  const env = getEnv();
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
    const res = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ email, password: pass });
    expect(res.status).toBe(200);
    return { agent, csrfToken: res.body.csrfToken as string };
  }

  it('zamanlanmis duyuru vaktinden once gorunmez, ozel sablonla outbox a yazilir ve okundu isaretlenir', async () => {
    const pwHash = await hashPassword(pass);
    const [evt, org, participant] = await Promise.all([
      prisma.event.create({
        data: {
          slug: 'jam-duyuru',
          title: 'BAUN Jam Duyuru',
          status: 'published',
          visibility: 'public',
        },
      }),
      prisma.user.create({
        data: { email: 'org.ann@ogr.balikesir.edu.tr', fullName: 'Org Ann', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: {
          email: 'kat.ann@ogr.balikesir.edu.tr',
          fullName: 'Katilimci Ann',
          passwordHash: pwHash,
        },
      }),
    ]);

    await prisma.roleAssignment.createMany({
      data: [
        { userId: org.id, roleCode: 'organizer', eventId: evt.id },
        { userId: participant.id, roleCode: 'participant', eventId: evt.id },
      ],
    });

    const orgSess = await loginAs('org.ann@ogr.balikesir.edu.tr');
    const partSess = await loginAs('kat.ann@ogr.balikesir.edu.tr');

    // Ozel e-posta sablonu tanimla
    const tplRes = await orgSess.agent
      .put('/api/email-templates')
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({
        eventId: evt.id,
        templateKey: 'event_announcement',
        subjectTemplate: '[OZEL] {{eventTitle}} :: {{announcementTitle}}',
        bodyTemplate: 'Selam {{fullName}}! {{announcementBody}}',
      });
    expect(tplRes.status).toBe(200);

    // Gelecege planlanmis duyuru -> katilimci hemen gorememeli
    const futureDate = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const futureAnn = await orgSess.agent
      .post(`/api/announcements/events/${evt.id}`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({
        title: 'Gelecek Tema Duyurusu',
        body: 'Henuz zamani gelmedi.',
        scheduledAt: futureDate,
      });
    expect(futureAnn.status).toBe(201);

    const partViewFuture = await partSess.agent.get(`/api/announcements/events/${evt.id}`);
    expect(partViewFuture.body.announcements).toHaveLength(0);

    // Anlik e-postali duyuru
    const liveAnn = await orgSess.agent
      .post(`/api/announcements/events/${evt.id}`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({
        title: 'Kamp Basladi',
        body: 'Egitim salonuna bekliyoruz.',
        targetRoles: ['participant'],
        sendEmail: true,
      });
    expect(liveAnn.status).toBe(201);

    const partViewLive = await partSess.agent.get(`/api/announcements/events/${evt.id}`);
    expect(partViewLive.body.announcements).toHaveLength(1);
    expect(partViewLive.body.announcements[0].title).toBe('Kamp Basladi');

    // Bildirim okundu isaretleme
    const myNotifs = await partSess.agent.get('/api/announcements/notifications/me');
    expect(myNotifs.body.notifications).toHaveLength(1);
    const notifId = myNotifs.body.notifications[0].id as string;

    const readRes = await partSess.agent
      .patch(`/api/announcements/notifications/${notifId}/read`)
      .set('X-CSRF-Token', partSess.csrfToken);
    expect(readRes.status).toBe(200);
    expect(readRes.body.notification.readAt).not.toBeNull();

    // Outbox ozel sablonla olusmus olmali
    const outbox = await prisma.emailOutbox.findFirstOrThrow({
      where: { recipientEmail: 'kat.ann@ogr.balikesir.edu.tr' },
    });
    expect(outbox.subject).toBe('[OZEL] BAUN Jam Duyuru :: Kamp Basladi');
    const decrypted = decryptOutboxPayload<{ renderedBody: string }>(
      outbox.encryptedPayload!,
      env.OUTBOX_ENCRYPTION_KEY,
    );
    expect(decrypted.renderedBody).toContain('Selam Katilimci Ann!');
  });
});
