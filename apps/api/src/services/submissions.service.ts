import { submissionsRepository } from '../repositories/submissions.repository.js';
import type { CreateGameBuildInput, CreateSubmissionInput, UpdateSubmissionStatusInput } from '@jam-atlas/shared';

export const submissionsService = {
  listByEvent(eventId: string) {
    return submissionsRepository.listByEvent(eventId);
  },
  getById(submissionId: string) {
    return submissionsRepository.findById(submissionId);
  },
  create(eventId: string, data: CreateSubmissionInput) {
    return submissionsRepository.create(eventId, data);
  },
  updateStatus(submissionId: string, data: UpdateSubmissionStatusInput) {
    return submissionsRepository.updateStatus(submissionId, data.status);
  },
  addBuild(submissionId: string, data: CreateGameBuildInput) {
    return submissionsRepository.addBuild(submissionId, data);
  },
};
