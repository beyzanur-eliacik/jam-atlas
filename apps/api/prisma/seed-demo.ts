import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const sampleEvents = [
    {
      title: 'Kış Feneri Game Jam 2026',
      slug: 'kis-feneri-2026',
      description: 'Soğuk kış gecelerinde sıcak hikâyeler ve keşif odaklı 48 saatlik game jam.',
      criteria: [
        { name: 'Oynanış', weight: 1.5, maxScore: 5, sortOrder: 1 },
        { name: 'Görsel Tasarım', weight: 1.2, maxScore: 5, sortOrder: 2 },
        { name: 'Tema Uyumu', weight: 1.0, maxScore: 5, sortOrder: 3 },
      ],
      sponsor: { name: 'Kuzey Deniz Stüdyoları', tier: 'GOLD' as const, contributionAmount: 50000 },
    },
    {
      title: 'Pusula İklim Jam',
      slug: 'pusula-iklim-2026',
      description: 'Doğa ve sürdürülebilirlik temalı, takım uyumluluğu odaklı yaratıcı kamp.',
      criteria: [
        { name: 'Özgünlük', weight: 1.4, maxScore: 5, sortOrder: 1 },
        { name: 'Ses ve Atmosfer', weight: 1.0, maxScore: 5, sortOrder: 2 },
        { name: 'Etki', weight: 1.3, maxScore: 5, sortOrder: 3 },
      ],
      sponsor: { name: 'Yeşil Ada Vakfı', tier: 'PLATINUM' as const, contributionAmount: 100000 },
    },
    {
      title: 'Mini Atlas Weekend Jam',
      slug: 'mini-atlas-weekend-2026',
      description: 'Hızlı prototipleme ve yeni katılımcılar için 24 saatlik başlangıç etkinliği.',
      criteria: [
        { name: 'Eğlence', weight: 1.5, maxScore: 5, sortOrder: 1 },
        { name: 'Tamamlanmışlık', weight: 1.2, maxScore: 5, sortOrder: 2 },
      ],
      sponsor: {
        name: 'BAÜN Oyun Topluluğu',
        tier: 'COMMUNITY' as const,
        contributionAmount: 15000,
      },
    },
  ];

  for (const item of sampleEvents) {
    const existing = await prisma.event.findFirst({ where: { slug: item.slug } });
    if (existing) {
      console.log(`Zaten mevcut: ${item.title}`);
      continue;
    }

    const event = await prisma.event.create({
      data: {
        title: item.title,
        slug: item.slug,
        description: item.description,
      },
    });

    for (const c of item.criteria) {
      await prisma.votingCriterion.create({
        data: { eventId: event.id, ...c },
      });
    }

    await prisma.sponsor.create({
      data: {
        eventId: event.id,
        name: item.sponsor.name,
        tier: item.sponsor.tier,
        contributionAmount: item.sponsor.contributionAmount,
        currency: 'TRY',
      },
    });

    console.log(`Oluşturuldu: ${item.title}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
