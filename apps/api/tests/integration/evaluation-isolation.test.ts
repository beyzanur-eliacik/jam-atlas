import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setGithubAdapterForTests } from '../../src/adapters/github.adapter.js';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/lib/password.js';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { hashToken } from '../../src/lib/tokens.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('organizator puan/not izolasyonu ve GitHub kesinti dayanikliligi (KT 03, 15)', () => {
  const prisma = createTestPrismaClient();
  const app = createApp();
  const pass = 'TestParola2026!';

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await resetTestDatabase(prisma);
    setGithubAdapterForTests(null);
  });

  afterAll(async () => {
    setGithubAdapterForTests(null);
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

  it('organizatorler yalnizca kendi puan/notlarini gorur ve GitHub kesintisinde sistem calismaya devam eder', async () => {
    const pwHash = await hashPassword(pass);
    const [evt2025, evt2026, org1, org2] = await Promise.all([
      prisma.event.create({
        data: { slug: 'jam-2025-iso', title: 'Jam 2025', year: 2025, status: 'archived' },
      }),
      prisma.event.create({
        data: { slug: 'jam-2026-iso', title: 'Jam 2026', year: 2026, status: 'published' },
      }),
      prisma.user.create({
        data: { email: 'org1@ogr.balikesir.edu.tr', fullName: 'Org 1', passwordHash: pwHash },
      }),
      prisma.user.create({
        data: { email: 'org2@ogr.balikesir.edu.tr', fullName: 'Org 2', passwordHash: pwHash },
      }),
    ]);

    await prisma.roleAssignment.createMany({
      data: [
        { userId: org1.id, roleCode: 'organizer', eventId: evt2026.id },
        { userId: org2.id, roleCode: 'organizer', eventId: evt2026.id },
      ],
    });

    // Onceki yil reddedilmis aday + 2. sinif
    await prisma.application.create({
      data: {
        eventId: evt2025.id,
        trackingTokenHash: hashToken('prev-2025-iso'),
        email: 'aday.iso@ogr.balikesir.edu.tr',
        fullName: 'Sentetik Aday',
        roleTrack: 'programmer',
        studyYear: 1,
        status: 'rejected',
      },
    });

    const app2026 = await prisma.application.create({
      data: {
        eventId: evt2026.id,
        trackingTokenHash: hashToken('curr-2026-iso'),
        email: 'aday.iso@ogr.balikesir.edu.tr',
        fullName: 'Sentetik Aday',
        roleTrack: 'programmer',
        studyYear: 2,
        githubUsername: 'sentetik-gh',
        status: 'submitted',
      },
    });

    // GitHub API kesintisi simule et (KT 15)
    setGithubAdapterForTests({
      fetchProfileSummary: () =>
        Promise.resolve({
          status: 'unavailable',
          profileData: {},
          computedScore: 0,
          lastError: 'HTTP 503',
        }),
    });

    const s1 = await loginAs('org1@ogr.balikesir.edu.tr');
    const s2 = await loginAs('org2@ogr.balikesir.edu.tr');

    const ghRes = await s1.agent
      .post(`/api/applications/${app2026.id}/github-refresh`)
      .set('X-CSRF-Token', s1.csrfToken);
    expect(ghRes.status).toBe(200);
    expect(ghRes.body.status).toBe('unavailable');
    expect(ghRes.body.degraded).toBe(true);

    // Org 1 kendi puanini ve gizli notunu yazar
    const rev1 = await s1.agent
      .put(`/api/applications/${app2026.id}/review`)
      .set('X-CSRF-Token', s1.csrfToken)
      .send({
        criterionScores: { motivation: 90, experience: 80, team_fit: 100 },
        privateNote: 'ORG1_GIZLI_NOTU',
      });
    expect(rev1.status).toBe(200);

    // Org 2 henuz puan yazmadi -> liste ve detayda Org 1 in notu/puani ASLA gorunmemeli (KT 03)
    const list2Before = await s2.agent.get(`/api/applications/manage/${evt2026.id}`);
    expect(list2Before.status).toBe(200);
    expect(list2Before.body.applications[0].myReview).toBeNull();
    expect(JSON.stringify(list2Before.body)).not.toContain('ORG1_GIZLI_NOTU');

    // Org 2 kendi puanini ve kendi gizli notunu yazar
    const rev2 = await s2.agent
      .put(`/api/applications/${app2026.id}/review`)
      .set('X-CSRF-Token', s2.csrfToken)
      .send({
        criterionScores: { motivation: 70, experience: 60, team_fit: 80 },
        privateNote: 'ORG2_GIZLI_NOTU',
      });
    expect(rev2.status).toBe(200);

    // Org 1 listeyi cektiginde yalnizca kendi notunu gorur, Org 2 notunu goremez
    const detail1 = await s1.agent.get(`/api/applications/${app2026.id}`);
    expect(detail1.status).toBe(200);
    expect(detail1.body.application.myReview.privateNote).toBe('ORG1_GIZLI_NOTU');
    expect(JSON.stringify(detail1.body)).not.toContain('ORG2_GIZLI_NOTU');
    // 2. sinif (10) + onceki yil red (15) oncelik bonuslari breakdown'da yer alir
    expect(detail1.body.application.selectionScoreBreakdown.priorityYearApplied).toBe(true);
    expect(detail1.body.application.selectionScoreBreakdown.previousRejectedApplied).toBe(true);
  });
});
