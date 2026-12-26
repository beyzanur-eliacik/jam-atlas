import { votingRepository } from '../repositories/voting.repository.js';
import type { CastVoteInput, CreateVotingCriterionInput } from '@jam-atlas/shared';

export const votingService = {
  listCriteria(eventId: string) {
    return votingRepository.listCriteriaByEvent(eventId);
  },
  createCriterion(eventId: string, data: CreateVotingCriterionInput) {
    return votingRepository.createCriterion(eventId, data);
  },
  castVote(submissionId: string, voterId: string, data: CastVoteInput) {
    return votingRepository.upsertVote(submissionId, voterId, data);
  },
  async getResults(eventId: string) {
    const votes = await votingRepository.listVotesByEvent(eventId);
    const bySubmission = new Map<
      string,
      { submissionId: string; title: string; slug: string; weightedSum: number; weightTotal: number; voteCount: number }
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
        weightedAverage: item.weightTotal > 0 ? Number((item.weightedSum / item.weightTotal).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.weightedAverage - a.weightedAverage);
  },
};
