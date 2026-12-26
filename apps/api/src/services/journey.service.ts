import type { ActorContext } from '@jam-atlas/shared';
import { NotFoundError, UnauthorizedError } from '../lib/errors.js';
import { getPrisma } from '../lib/prisma.js';
import { assertCan } from '../policies/policy.service.js';

export const journeyService = {
  async getPersonalJourney(actor: ActorContext | null, eventId: string) {
    if (!actor) {
      throw new UnauthorizedError('Kişisel yolculuğunuzu görmek için oturum açmalısınız.');
    }
    assertCan(actor, 'journey:read_own', 'journey', eventId, { ownerUserId: actor.userId });
    const userId = actor.userId;
    const prisma = getPrisma();

    const [event, certificates, votesCount, teams] = await Promise.all([
      prisma.event.findUnique({
        where: { id: eventId },
        select: { id: true, title: true, createdAt: true },
      }),
      prisma.certificate.findMany({
        where: { eventId, userId },
        select: { id: true, role: true, code: true, issuedAt: true, revokedAt: true },
        orderBy: { issuedAt: 'desc' },
      }),
      prisma.vote.count({
        where: { voterId: userId, submission: { eventId } },
      }),
      prisma.team.findMany({
        where: { eventId, members: { some: { userId } } },
        select: {
          id: true,
          name: true,
          slug: true,
          submissions: {
            select: { id: true, title: true, status: true, submittedAt: true, publishedAt: true },
          },
        },
      }),
    ]);

    if (!event) {
      throw new NotFoundError('Etkinlik bulunamadı.');
    }

    const timeline: Array<{ date: string; category: string; title: string; detail: string }> = [
      {
        date: event.createdAt.toISOString(),
        category: 'BAŞVURU',
        title: `${event.title} bölgesine katılım`,
        detail: 'Etkinlik kaydı ve kişisel yolculuk başlangıcı',
      },
    ];

    for (const team of teams) {
      for (const sub of team.submissions) {
        if (sub.submittedAt) {
          timeline.push({
            date: sub.submittedAt.toISOString(),
            category: 'GÖREV',
            title: `Oyun teslimi: ${sub.title}`,
            detail: `Ekip: ${team.name} · Durum: ${sub.status}`,
          });
        }
      }
    }

    for (const cert of certificates) {
      const statusLabel = cert.revokedAt ? 'İPTAL' : 'AKTİF';
      timeline.push({
        date: cert.issuedAt.toISOString(),
        category: 'BELGE',
        title: `Sertifika: ${cert.role} (${statusLabel})`,
        detail: `Doğrulama kodu: ${cert.code}`,
      });
    }

    timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return {
      event,
      summary: {
        teamCount: teams.length,
        submissionCount: teams.reduce((acc, t) => acc + t.submissions.length, 0),
        votesCast: votesCount,
        certificateCount: certificates.length,
      },
      certificates: certificates.map((c) => ({
        id: c.id,
        role: c.role,
        code: c.code,
        issuedAt: c.issuedAt,
        revokedAt: c.revokedAt,
        status: c.revokedAt ? 'İPTAL' : 'AKTİF',
      })),
      timeline,
    };
  },
};
