import type { ActorContext, CastVoteInput, CreateVotingCriterionInput } from '@jam-atlas/shared';
import { NotFoundError, UnauthorizedError, ValidationError } from '../lib/errors.js';
import { assertCan } from '../policies/policy.service.js';
import { submissionsRepository } from '../repositories/submissions.repository.js';
import { votingRepository } from '../repositories/voting.repository.js';

export const votingService = {
  listCriteria(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'voting_criterion:read', 'voting_criterion', eventId);
    return votingRepository.listCriteriaByEvent(eventId);
  },
  createCriterion(actor: ActorContext | null, eventId: string, data: CreateVotingCriterionInput) {
    assertCan(actor, 'voting_criterion:manage', 'voting_criterion', eventId);
    return votingRepository.createCriterion(eventId, data);
  },
  async castVote(actor: ActorContext | null, submissionId: string, data: CastVoteInput) {
    if (!actor) {
      throw new UnauthorizedError('Oy kullanmak için oturum açmalısınız.');
    }
    const submission = await submissionsRepository.findById(submissionId);
    if (!submission) {
      throw new NotFoundError('Oyun teslimi bulunamadı.');
    }
    assertCan(actor, 'vote:cast', 'vote', submission.eventId);

    const criteria = await votingRepository.listCriteriaByEvent(submission.eventId);
    const criterion = criteria.find((c) => c.id === data.criterionId);
    if (!criterion) {
      throw new ValidationError('Oylama kriteri bu etkinliğe ait değil.');
    }
    if (data.score > criterion.maxScore) {
      throw new ValidationError(`Puan en fazla ${criterion.maxScore} olabilir.`);
    }

    return votingRepository.upsertVote(submissionId, actor.userId, data);
  },
  async getResults(actor: ActorContext | null, eventId: string) {
    assertCan(actor, 'vote:read_results', 'vote', eventId);
    const votes = await votingRepository.listVotesByEvent(eventId);
    const bySubmission = new Map<
      string,
      {
        submissionId: string;
        title: string;
        slug: string;
        weightedSum: number;
        weightTotal: number;
        voteCount: number;
      }
    >();

    for (const v of votes) {
      const existing = bySubmission.get(v.submissionId) ?? {
        submissionId: v.submission.id,
        title: v.submission.title,
        slug: v.submission.slug,
        weightedSum: 0,
        weightTotal: 0,
        voteCount: 0,
      };
      existing.weightedSum += v.score * v.criterion.weight;
      existing.weightTotal += v.criterion.weight;
      existing.voteCount += 1;
      bySubmission.set(v.submissionId, existing);
    }

    return Array.from(bySubmission.values())
      .map((item) => ({
        submissionId: item.submissionId,
        title: item.title,
        slug: item.slug,
        voteCount: item.voteCount,
        weightedAverage:
          item.weightTotal > 0 ? Number((item.weightedSum / item.weightTotal).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.weightedAverage - a.weightedAverage);
  },
};
