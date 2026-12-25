import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { config as loadDotenv } from 'dotenv';
import { hashPassword } from '../src/lib/password.js';

loadDotenv({ path: path.resolve(process.cwd(), '../../.env'), quiet: true });
loadDotenv({ path: path.resolve(process.cwd(), '.env'), quiet: true });

if (process.env['NODE_ENV'] === 'production') {
  throw new Error(
    'GUVENLIK HATASI: Sentetik demo seed uretim (production) ortaminda calistirilamaz.',
  );
}

const prisma = new PrismaClient();

async function main() {
  const demoPassword = 'DemoJamAtlas2026!';
  const tempPassword = 'TempJamAtlas2026!';
  const [demoHash, tempHash] = await Promise.all([
    hashPassword(demoPassword),
    hashPassword(tempPassword),
  ]);

  const event2026 = await prisma.event.upsert({
    where: { slug: 'baun-jam-2026' },
    update: { title: 'BAÜN Oyun Geliştirme Kampı ve Jam 2026', status: 'published' },
    create: {
      slug: 'baun-jam-2026',
      title: 'BAÜN Oyun Geliştirme Kampı ve Jam 2026',
      status: 'published',
    },
  });

  const event2025 = await prisma.event.upsert({
    where: { slug: 'oyun-kampi-2025' },
    update: { title: 'BAÜN Güz Oyun Kampı 2025', status: 'archived' },
    create: {
      slug: 'oyun-kampi-2025',
      title: 'BAÜN Güz Oyun Kampı 2025',
      status: 'archived',
    },
  });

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
        where: {
          userId: user.id,
          roleCode: r.roleCode,
          eventId: r.eventId,
        },
      });
      if (!existing) {
        await prisma.roleAssignment.create({
          data: {
            userId: user.id,
            roleCode: r.roleCode,
            eventId: r.eventId,
          },
        });
      }
    }
  }

  console.log('Sentetik demo verileri yuklendi:');
  console.log(`- Etkinlikler: ${event2026.slug}, ${event2025.slug}`);
  console.log(`- Demo parolasi: ${demoPassword}`);
  console.log(`- Zorunlu sifre degisimi demo parolasi: ${tempPassword}`);
}

main()
  .catch((err) => {
    console.error('Seed hatasi:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
