import { getPrisma } from '../lib/prisma.js';
import type { CastVoteInput, CreateVotingCriterionInput } from '@jam-atlas/shared';

export const votingRepository = {
  listCriteriaByEvent(eventId: string) {
    return getPrisma().votingCriterion.findMany({
      where: { eventId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  },
  createCriterion(eventId: string, data: CreateVotingCriterionInput) {
    return getPrisma().votingCriterion.create({
      data: { eventId, ...data },
    });
  },
  upsertVote(submissionId: string, voterId: string, data: CastVoteInput) {
    return getPrisma().vote.upsert({
      where: {
        submissionId_criterionId_voterId: {
          submissionId,
          criterionId: data.criterionId,
          voterId,
        },
      },
      update: { score: data.score, comment: data.comment },
      create: {
        submissionId,
        criterionId: data.criterionId,
        voterId,
        score: data.score,
        comment: data.comment,
      },
    });
  },
  listVotesByEvent(eventId: string) {
    return getPrisma().vote.findMany({
      where: { submission: { eventId } },
      include: {
        criterion: true,
        submission: { select: { id: true, title: true, slug: true, teamId: true } },
      },
    });
  },
};
