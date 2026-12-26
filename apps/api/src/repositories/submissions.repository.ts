import { getPrisma } from '../lib/prisma.js';
import type {
  CreateGameBuildInput,
  CreateSubmissionInput,
  SubmissionStatusSchema,
} from '@jam-atlas/shared';
import type { z } from 'zod';

type SubmissionStatus = z.infer<typeof SubmissionStatusSchema>;

export const submissionsRepository = {
  listByEvent(eventId: string) {
    return getPrisma().gameSubmission.findMany({
      where: { eventId },
      include: { team: { select: { id: true, name: true, slug: true } }, builds: true },
      orderBy: { createdAt: 'desc' },
    });
  },
  findById(submissionId: string) {
    return getPrisma().gameSubmission.findUnique({
      where: { id: submissionId },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            slug: true,
            members: { select: { userId: true } },
          },
        },
        event: { select: { id: true, jamEndsAt: true } },
        builds: true,
      },
    });
  },
  create(eventId: string, data: CreateSubmissionInput) {
    return getPrisma().gameSubmission.create({
      data: { eventId, ...data },
      include: { team: { select: { id: true, name: true, slug: true } }, builds: true },
    });
  },
  updateStatus(submissionId: string, status: SubmissionStatus) {
    const now = new Date();
    return getPrisma().gameSubmission.update({
      where: { id: submissionId },
      data: {
        status,
        ...(status === 'SUBMITTED' ? { submittedAt: now } : {}),
        ...(status === 'PUBLISHED' ? { publishedAt: now } : {}),
      },
      include: { builds: true },
    });
  },
  addBuild(submissionId: string, data: CreateGameBuildInput) {
    return getPrisma().gameBuild.create({
      data: { submissionId, ...data },
    });
  },
};
