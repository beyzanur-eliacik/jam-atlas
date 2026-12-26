import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { config as loadDotenv } from 'dotenv';
import { hashPassword } from '../src/lib/password.js';
import { hashToken } from '../src/lib/tokens.js';

loadDotenv({ path: path.resolve(process.cwd(), '../../.env'), quiet: true });
loadDotenv({ path: path.resolve(process.cwd(), '.env'), quiet: true });

if (process.env['NODE_ENV'] === 'production') {
  throw new Error(
    'GUVENLIK HATASI: Sentetik demo seed uretim (production) ortaminda calistirilamaz.',
  );
}

const prisma = new PrismaClient();

async function ensureThemeSnapshot(params: {
  eventId: string;
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  canvasColor: string;
  layoutVariant: string;
}) {
  const existing = await prisma.eventThemeSnapshot.findFirst({
    where: { eventId: params.eventId, version: 1 },
  });
  if (existing) {
    await prisma.event.update({
      where: { id: params.eventId },
      data: { activeThemeSnapshotId: existing.id },
    });
    return existing;
  }

  const created = await prisma.eventThemeSnapshot.create({
    data: {
      eventId: params.eventId,
      version: 1,
      primaryColor: params.primaryColor,
      accentColor: params.accentColor,
      surfaceColor: params.surfaceColor,
      canvasColor: params.canvasColor,
      fontDisplay: 'Fraunces',
      fontSans: 'IBM Plex Sans',
      layoutVariant: params.layoutVariant,
    },
  });
  await prisma.event.update({
    where: { id: params.eventId },
    data: { activeThemeSnapshotId: created.id },
  });
  return created;
}

async function main() {
  const demoPassword = 'DemoJamAtlas2026!';
  const tempPassword = 'TempJamAtlas2026!';
  const [demoHash, tempHash] = await Promise.all([
    hashPassword(demoPassword),
    hashPassword(tempPassword),
  ]);

  const now = Date.now();
  const dayMs = 24 * 3600 * 1000;

  const event2026 = await prisma.event.upsert({
    where: { slug: 'baun-jam-2026' },
    update: {
      title: 'BAÜN Oyun Geliştirme Kampı ve Jam 2026',
      year: 2026,
      status: 'published',
      visibility: 'public',
      description:
        'Balıkesir Üniversitesi Bilgisayar Mühendisliği 48 saatlik oyun geliştirme kampı ve Game Jam.',
      location: 'BAÜN Mühendislik Fakültesi B-Blok',
      contactEmail: 'jam-demo@balikesir.edu.tr',
      rulesMarkdown:
        'Takımlar 2 programcı + 1 tasarımcıdan oluşur. Üçüncü parti açık varlıklar belirtilmelidir.',
      programmerQuota: 32,
      designerQuota: 16,
      applicationStartsAt: new Date(now - 3 * dayMs),
      applicationEndsAt: new Date(now + 10 * dayMs),
      trainingStartsAt: new Date(now + 14 * dayMs),
      trainingEndsAt: new Date(now + 21 * dayMs),
      jamStartsAt: new Date(now + 24 * dayMs),
      jamEndsAt: new Date(now + 26 * dayMs),
      resultsAt: new Date(now + 28 * dayMs),
      config: {
        allowedStudentEmailDomains: ['ogr.balikesir.edu.tr'],
        attendanceThresholdPercent: 75,
        sponsors: [{ name: 'Sentetik Teknoloji A.Ş.', category: 'Ana Destekçi' }],
        featuredOrganizers: [{ name: 'Sentetik Organizatör (2026)', title: 'Kamp Koordinatörü' }],
        featuredInstructors: [{ name: 'Sentetik Eğitmen', title: 'Oyun Motorları & Mimari' }],
      },
    },
    create: {
      slug: 'baun-jam-2026',
      title: 'BAÜN Oyun Geliştirme Kampı ve Jam 2026',
      year: 2026,
      status: 'published',
      visibility: 'public',
      description:
        'Balıkesir Üniversitesi Bilgisayar Mühendisliği 48 saatlik oyun geliştirme kampı ve Game Jam.',
      location: 'BAÜN Mühendislik Fakültesi B-Blok',
      contactEmail: 'jam-demo@balikesir.edu.tr',
      rulesMarkdown: 'Takımlar 2 programcı + 1 tasarımcıdan oluşur.',
      programmerQuota: 32,
      designerQuota: 16,
      applicationStartsAt: new Date(now - 3 * dayMs),
      applicationEndsAt: new Date(now + 10 * dayMs),
      trainingStartsAt: new Date(now + 14 * dayMs),
      trainingEndsAt: new Date(now + 21 * dayMs),
      jamStartsAt: new Date(now + 24 * dayMs),
      jamEndsAt: new Date(now + 26 * dayMs),
      resultsAt: new Date(now + 28 * dayMs),
      config: {
        allowedStudentEmailDomains: ['ogr.balikesir.edu.tr'],
        attendanceThresholdPercent: 75,
        sponsors: [{ name: 'Sentetik Teknoloji A.Ş.', category: 'Ana Destekçi' }],
        featuredOrganizers: [{ name: 'Sentetik Organizatör (2026)', title: 'Kamp Koordinatörü' }],
        featuredInstructors: [{ name: 'Sentetik Eğitmen', title: 'Oyun Motorları & Mimari' }],
      },
    },
  });

  const event2025 = await prisma.event.upsert({
    where: { slug: 'oyun-kampi-2025' },
    update: {
      title: 'BAÜN Güz Oyun Kampı 2025',
      year: 2025,
      status: 'archived',
      visibility: 'public',
      description: '2025 Güz dönemi arşivlenmiş etkinlik ve teması.',
      location: 'BAÜN Çağış Yerleşkesi',
      programmerQuota: 24,
      designerQuota: 12,
    },
    create: {
      slug: 'oyun-kampi-2025',
      title: 'BAÜN Güz Oyun Kampı 2025',
      year: 2025,
      status: 'archived',
      visibility: 'public',
      description: '2025 Güz dönemi arşivlenmiş etkinlik ve teması.',
      location: 'BAÜN Çağış Yerleşkesi',
      programmerQuota: 24,
      designerQuota: 12,
    },
  });

  const eventYaz2026 = await prisma.event.upsert({
    where: { slug: 'baun-yaz-kampi-2026' },
    update: {
      title: 'BAÜN Yaz Prototip Kampı 2026',
      year: 2026,
      status: 'published',
      visibility: 'public',
      description: 'Aynı yıl içindeki ikinci etkinlik örneği (tasarım & hızlı prototipleme).',
      location: 'Çevrimiçi + BAÜN Lab',
      programmerQuota: 20,
      designerQuota: 10,
      applicationStartsAt: new Date(now + 40 * dayMs),
      applicationEndsAt: new Date(now + 55 * dayMs),
    },
    create: {
      slug: 'baun-yaz-kampi-2026',
      title: 'BAÜN Yaz Prototip Kampı 2026',
      year: 2026,
      status: 'published',
      visibility: 'public',
      description: 'Aynı yıl içindeki ikinci etkinlik örneği (tasarım & hızlı prototipleme).',
      location: 'Çevrimiçi + BAÜN Lab',
      programmerQuota: 20,
      designerQuota: 10,
      applicationStartsAt: new Date(now + 40 * dayMs),
      applicationEndsAt: new Date(now + 55 * dayMs),
    },
  });

  await Promise.all([
    ensureThemeSnapshot({
      eventId: event2026.id,
      primaryColor: '#125e8a',
      accentColor: '#c8521a',
      surfaceColor: '#fffdf8',
      canvasColor: '#f6f1e6',
      layoutVariant: 'atlas_classic',
    }),
    ensureThemeSnapshot({
      eventId: event2025.id,
      primaryColor: '#1b6b45',
      accentColor: '#9f3b1e',
      surfaceColor: '#fcfaf4',
      canvasColor: '#efe8d6',
      layoutVariant: 'minimal_camp',
    }),
    ensureThemeSnapshot({
      eventId: eventYaz2026.id,
      primaryColor: '#6f3296',
      accentColor: '#d46a1f',
      surfaceColor: '#fffdf9',
      canvasColor: '#f5eff8',
      layoutVariant: 'expedition_split',
    }),
  ]);

  if ((await prisma.eventFaq.count({ where: { eventId: event2026.id } })) === 0) {
    await prisma.eventFaq.createMany({
      data: [
        {
          eventId: event2026.id,
          question: 'Kimler başvurabilir?',
          answer:
            'Yalnızca @ogr.balikesir.edu.tr uzantılı e-postaya sahip BAÜN öğrencileri başvurabilir.',
          sortOrder: 1,
        },
        {
          eventId: event2026.id,
          question: 'Takımlar nasıl oluşturulur?',
          answer:
            'Yaratıcı girdiler alındıktan sonra 2 programcı + 1 tasarımcı dengesiyle oluşturulur.',
          sortOrder: 2,
        },
      ],
    });
  }

  const demoAccounts = [
    {
      email: 'admin.demo@jamatlas.local',
      fullName: 'Sentetik Sistem Yöneticisi',
      mustChangePassword: false,
      passwordHash: demoHash,
      roles: [{ roleCode: 'system_admin', eventId: null }],
    },
    {
      email: 'organizator.2026@ogr.balikesir.edu.tr',
      fullName: 'Sentetik Organizatör (2026)',
      mustChangePassword: false,
      passwordHash: demoHash,
      roles: [
        { roleCode: 'organizer', eventId: event2026.id },
        { roleCode: 'jury', eventId: event2025.id },
      ],
    },
    {
      email: 'organizator.2025@ogr.balikesir.edu.tr',
      fullName: 'Sentetik Organizatör (2025)',
      mustChangePassword: false,
      passwordHash: demoHash,
      roles: [{ roleCode: 'organizer', eventId: event2025.id }],
    },
    {
      email: 'egitmen.demo@balikesir.edu.tr',
      fullName: 'Sentetik Eğitmen',
      mustChangePassword: false,
      passwordHash: demoHash,
      roles: [{ roleCode: 'instructor', eventId: event2026.id }],
    },
    {
      email: 'yardimci.demo@ogr.balikesir.edu.tr',
      fullName: 'Sentetik Yardımcı Eğitmen',
      mustChangePassword: false,
      passwordHash: demoHash,
      roles: [{ roleCode: 'assistant_instructor', eventId: event2026.id }],
    },
    {
      email: 'juri.demo@jamatlas.local',
      fullName: 'Sentetik Jüri Üyesi',
      mustChangePassword: false,
      passwordHash: demoHash,
      roles: [{ roleCode: 'jury', eventId: event2026.id }],
    },
    {
      email: 'katilimci.demo@ogr.balikesir.edu.tr',
      fullName: 'Sentetik Katılımcı',
      mustChangePassword: false,
      passwordHash: demoHash,
      roles: [{ roleCode: 'participant', eventId: event2026.id }],
    },
    {
      email: 'basvuru.demo@ogr.balikesir.edu.tr',
      fullName: 'Sentetik Başvuru Sahibi',
      mustChangePassword: false,
      passwordHash: demoHash,
      roles: [{ roleCode: 'applicant', eventId: null }],
    },
    {
      email: 'ilk.giris.demo@ogr.balikesir.edu.tr',
      fullName: 'Sentetik İlk Giriş Kullanıcısı',
      mustChangePassword: true,
      passwordHash: tempHash,
      roles: [{ roleCode: 'participant', eventId: event2026.id }],
    },
  ];

  for (const acc of demoAccounts) {
    const user = await prisma.user.upsert({
      where: { email: acc.email },
      update: {
        fullName: acc.fullName,
        status: 'active',
        mustChangePassword: acc.mustChangePassword,
        passwordHash: acc.passwordHash,
      },
      create: {
        email: acc.email,
        fullName: acc.fullName,
        status: 'active',
        mustChangePassword: acc.mustChangePassword,
        passwordHash: acc.passwordHash,
      },
    });

    for (const r of acc.roles) {
      const existing = await prisma.roleAssignment.findFirst({
        where: { userId: user.id, roleCode: r.roleCode, eventId: r.eventId },
      });
      if (!existing) {
        await prisma.roleAssignment.create({
          data: { userId: user.id, roleCode: r.roleCode, eventId: r.eventId },
        });
      }
    }
  }

  await prisma.applicationFormSetting.upsert({
    where: { eventId: event2026.id },
    update: {},
    create: {
      eventId: event2026.id,
      allowedEmailDomains: ['ogr.balikesir.edu.tr'],
      fieldRules: {
        studentNumber: 'required',
        department: 'required',
        studyYear: 'required',
        githubUsername: 'optional',
        motivation: 'required',
        experienceSummary: 'optional',
      },
      requireTranscript: false,
      decisionWindowHours: 72,
      priorityYearBonus: 10,
      previousRejectedBonus: 15,
      githubScoreWeight: 20,
    },
  });

  if ((await prisma.selectionCriterion.count({ where: { eventId: event2026.id } })) === 0) {
    await prisma.selectionCriterion.createMany({
      data: [
        {
          eventId: event2026.id,
          code: 'motivation',
          label: 'Motivasyon ve Amaç',
          weight: 40,
          maxScore: 100,
          sortOrder: 1,
        },
        {
          eventId: event2026.id,
          code: 'experience',
          label: 'Deneyim ve Projeler',
          weight: 40,
          maxScore: 100,
          sortOrder: 2,
        },
        {
          eventId: event2026.id,
          code: 'team_fit',
          label: 'Ekip Uyumu ve İletişim',
          weight: 20,
          maxScore: 100,
          sortOrder: 3,
        },
      ],
    });
  }

  // Onceki yil reddedilen sentetik aday ornegi (2026 oncelik bonusu icin)
  await prisma.application.upsert({
    where: {
      eventId_email: {
        eventId: event2025.id,
        email: 'sentetik.aday1@ogr.balikesir.edu.tr',
      },
    },
    update: {},
    create: {
      eventId: event2025.id,
      trackingTokenHash: hashToken('seed-track-2025-aday1'),
      email: 'sentetik.aday1@ogr.balikesir.edu.tr',
      fullName: 'Sentetik Aday Bir',
      studentNumber: '2023000101',
      department: 'Bilgisayar Mühendisliği',
      studyYear: 2,
      roleTrack: 'programmer',
      githubUsername: 'octocat',
      motivation: '2025 kampında deneyim kazanmak istiyorum.',
      status: 'rejected',
    },
  });

  await prisma.application.upsert({
    where: {
      eventId_email: {
        eventId: event2026.id,
        email: 'sentetik.aday1@ogr.balikesir.edu.tr',
      },
    },
    update: {},
    create: {
      eventId: event2026.id,
      trackingTokenHash: hashToken('seed-track-2026-aday1'),
      email: 'sentetik.aday1@ogr.balikesir.edu.tr',
      fullName: 'Sentetik Aday Bir',
      studentNumber: '2023000101',
      department: 'Bilgisayar Mühendisliği',
      studyYear: 3,
      roleTrack: 'programmer',
      githubUsername: 'octocat',
      motivation: 'Geçen yıl reddedildim, bu yıl hazır olarak tekrar başvuruyorum.',
      status: 'submitted',
    },
  });

  console.log('Sentetik demo verileri yuklendi (3 etkinlik + temalar + hesaplar + basvurular).');
}

main()
  .catch((err) => {
    console.error('Seed hatasi:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
