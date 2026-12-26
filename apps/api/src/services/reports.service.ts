import type { ActorContext } from '@jam-atlas/shared';
import { NotFoundError } from '../lib/errors.js';
import { getPrisma } from '../lib/prisma.js';
import { assertCan } from '../policies/policy.service.js';

export const reportsService = {
  async getEventReport(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'report:read', 'report', eventId);
    const prisma = getPrisma();

    const [event, teamCount, submissions, voteCount, certificateCount, sponsors] =
      await Promise.all([
        prisma.event.findUnique({
          where: { id: eventId },
          select: { id: true, title: true, createdAt: true },
        }),
        prisma.team.count({ where: { eventId } }),
        prisma.gameSubmission.findMany({
          where: { eventId },
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            submittedAt: true,
            team: { select: { name: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.vote.count({ where: { submission: { eventId } } }),
        prisma.certificate.count({ where: { eventId } }),
        prisma.sponsor.findMany({
          where: { eventId },
          select: { contributionAmount: true, currency: true },
        }),
      ]);

    if (!event) throw new NotFoundError('Etkinlik bulunamadı.');

    const totalBudget = sponsors.reduce((acc, s) => acc + s.contributionAmount, 0);

    return {
      event,
      stats: {
        teamCount,
        submissionCount: submissions.length,
        publishedCount: submissions.filter((s) => s.status === 'PUBLISHED').length,
        voteCount,
        certificateCount,
        sponsorCount: sponsors.length,
        totalBudget,
      },
      submissions,
      generatedAt: new Date().toISOString(),
    };
  },

  async getArchive(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'archive:read', 'archive', eventId);
    const prisma = getPrisma();
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, title: true, createdAt: true },
    });
    if (!event) throw new NotFoundError('Etkinlik bulunamadı.');

    const [submissions, media, certificates, sponsors] = await Promise.all([
      prisma.gameSubmission.findMany({
        where: { eventId },
        include: {
          team: { select: { name: true, slug: true } },
          builds: { select: { platform: true, version: true, entryUrl: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.mediaAsset.findMany({
        where: { eventId },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.certificate.findMany({
        where: { eventId },
        select: { role: true, code: true, issuedAt: true },
      }),
      prisma.sponsor.findMany({
        where: { eventId },
        select: { name: true, tier: true, contributionAmount: true, currency: true },
      }),
    ]);

    return {
      event,
      archivedAt: new Date().toISOString(),
      submissions,
      media,
      certificates,
      sponsors,
    };
  },

  async exportReport(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'report:export', 'report', eventId);
    return this.getEventReport(actor, eventId);
  },

  toSubmissionsCsv(
    submissions: Array<{
      id: string;
      title: string;
      slug: string;
      status: string;
      team: { name: string };
    }>,
  ) {
    const header = 'id,title,slug,status,team';
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = submissions.map((s) =>
      [escape(s.id), escape(s.title), escape(s.slug), escape(s.status), escape(s.team.name)].join(
        ',',
      ),
    );
    return [header, ...rows].join('\n');
  },
};
