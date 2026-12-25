import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('etkinlik, kopyalama ve degismez gorsel tema snapshotlari (Kabul Testi 20)', () => {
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
    const res = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ email, password: pass });
    expect(res.status).toBe(200);
    return { agent, csrfToken: res.body.csrfToken as string };
  }

  it('yeni tema yeni snapshot uretir, eski etkinligi etkilemez ve snapshot DB de degistirilemez (Kabul 20)', async () => {
    const pwHash = await hashPassword(pass);
    const admin = await prisma.user.create({
      data: { email: 'admin@jamatlas.local', fullName: 'Admin', passwordHash: pwHash },
    });
    const orgOld = await prisma.user.create({
      data: { email: 'org.old@ogr.balikesir.edu.tr', fullName: 'Org Old', passwordHash: pwHash },
    });

    await prisma.roleAssignment.create({
      data: { userId: admin.id, roleCode: 'system_admin', eventId: null },
    });

    const adminSess = await loginAs('admin@jamatlas.local');

    // 1. Eski etkinlik olustur ve yayimla
    const oldCreate = await adminSess.agent
      .post('/api/events')
      .set('X-CSRF-Token', adminSess.csrfToken)
      .send({
        slug: 'jam-2025',
        title: 'BAUN Jam 2025',
        year: 2025,
        programmerQuota: 20,
        designerQuota: 10,
      });
    expect(oldCreate.status).toBe(201);
    const oldEventId = oldCreate.body.event.id as string;

    await adminSess.agent
      .patch(`/api/events/${oldEventId}`)
      .set('X-CSRF-Token', adminSess.csrfToken)
      .send({ status: 'archived' });

    const oldThemeRes = await adminSess.agent
      .post(`/api/events/${oldEventId}/themes`)
      .set('X-CSRF-Token', adminSess.csrfToken)
      .send({
        primaryColor: '#1b6b45',
        accentColor: '#9f3b1e',
        surfaceColor: '#fcfaf4',
        publishImmediately: true,
      });
    expect(oldThemeRes.status).toBe(201);
    const oldSnapshotId = oldThemeRes.body.snapshot.id as string;

    // 2. Eski etkinlikten 2026 etkinligine ayar ve tema kopyala
    const cloneRes = await adminSess.agent
      .post(`/api/events/${oldEventId}/clone`)
      .set('X-CSRF-Token', adminSess.csrfToken)
      .send({ slug: 'jam-2026', title: 'BAUN Jam 2026', year: 2026 });
    expect(cloneRes.status).toBe(201);
    const newEventId = cloneRes.body.event.id as string;

    await adminSess.agent
      .patch(`/api/events/${newEventId}`)
      .set('X-CSRF-Token', adminSess.csrfToken)
      .send({ status: 'published' });

    // 3. Yeni etkinlige farkli tema yayimla (taslak on izleme + yayin)
    const previewTheme = await adminSess.agent
      .post(`/api/events/${newEventId}/themes`)
      .set('X-CSRF-Token', adminSess.csrfToken)
      .send({
        primaryColor: '#7b2cbf',
        accentColor: '#ff6d00',
        surfaceColor: '#ffffff',
        publishImmediately: false,
      });
    expect(previewTheme.status).toBe(201);

    // Public ziyaretci henuz eski yayinlanmis temayi gorur, ?preview=1 yasak
    const publicDetailBefore = await request(app).get('/api/events/by-slug/jam-2026?preview=1');
    expect(publicDetailBefore.body.event.isPreviewMode).toBe(false);
    expect(publicDetailBefore.body.event.activeThemeSnapshot.primaryColor).toBe('#1b6b45');

    // Admin ?preview=1 ile taslagi gorur
    const adminPreview = await adminSess.agent.get('/api/events/by-slug/jam-2026?preview=1');
    expect(adminPreview.body.event.isPreviewMode).toBe(true);
    expect(adminPreview.body.event.activeThemeSnapshot.primaryColor).toBe('#7b2cbf');

    // Simdi yeni temayi aktif et -> eski etkinlik 2025 temasinin degismedigini kanitla
    const actRes = await adminSess.agent
      .post(`/api/events/${newEventId}/themes/${previewTheme.body.snapshot.id}/activate`)
      .set('X-CSRF-Token', adminSess.csrfToken);
    expect(actRes.status).toBe(200);

    const oldCheck = await request(app).get('/api/events/by-slug/jam-2025');
    expect(oldCheck.body.event.activeThemeSnapshot.id).toBe(oldSnapshotId);
    expect(oldCheck.body.event.activeThemeSnapshot.primaryColor).toBe('#1b6b45');

    // 4. Snapshot kaydi DB trigger i ile UPDATE edilemez
    await expect(
      prisma.$executeRaw`UPDATE "event_theme_snapshots" SET "primary_color" = '#000000' WHERE "id" = ${oldSnapshotId}::uuid`,
    ).rejects.toThrow(/degismezdir/);

    // 5. Baska etkinligin organizatoru diger etkinligin temasini degistiremez
    await prisma.roleAssignment.create({
      data: { userId: orgOld.id, roleCode: 'organizer', eventId: oldEventId },
    });
    const orgSess = await loginAs('org.old@ogr.balikesir.edu.tr');
    const crossTheme = await orgSess.agent
      .post(`/api/events/${newEventId}/themes`)
      .set('X-CSRF-Token', orgSess.csrfToken)
      .send({
        primaryColor: '#000000',
        accentColor: '#111111',
        surfaceColor: '#222222',
      });
    expect(crossTheme.status).toBe(403);
  });
});
