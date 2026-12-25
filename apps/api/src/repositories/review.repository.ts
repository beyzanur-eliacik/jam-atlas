import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export async function upsertApplicationReview(
  data: {
    applicationId: string;
    reviewerUserId: string;
    criterionScores: Record<string, number>;
    weightedScore: number;
    privateNote: string | null;
  },
  db: DbClient = getPrisma(),
) {
  return db.applicationReview.upsert({
    where: {
      applicationId_reviewerUserId: {
        applicationId: data.applicationId,
        reviewerUserId: data.reviewerUserId,
      },
    },
    create: {
      applicationId: data.applicationId,
      reviewerUserId: data.reviewerUserId,
      criterionScores: data.criterionScores,
      weightedScore: data.weightedScore,
      privateNote: data.privateNote,
    },
    update: {
      criterionScores: data.criterionScores,
      weightedScore: data.weightedScore,
      privateNote: data.privateNote,
    },
    select: {
      id: true,
      applicationId: true,
      criterionScores: true,
      weightedScore: true,
      privateNote: true,
      updatedAt: true,
    },
  });
}

export async function findReviewByPair(
  applicationId: string,
  reviewerUserId: string,
  db: DbClient = getPrisma(),
) {
  return db.applicationReview.findUnique({
    where: {
      applicationId_reviewerUserId: {
        applicationId,
        reviewerUserId,
      },
    },
    select: {
      id: true,
      applicationId: true,
      criterionScores: true,
      weightedScore: true,
      privateNote: true,
      updatedAt: true,
    },
  });
}

export async function listMyReviewsForApplications(
  applicationIds: string[],
  reviewerUserId: string,
  db: DbClient = getPrisma(),
) {
  if (applicationIds.length === 0) return [];
  return db.applicationReview.findMany({
    where: {
      applicationId: { in: applicationIds },
      reviewerUserId,
    },
    select: {
      id: true,
      applicationId: true,
      criterionScores: true,
      weightedScore: true,
      privateNote: true,
      updatedAt: true,
    },
  });
}

/**
 * YALNIZCA toplam puan hesabi icin servis icinde kullanilir.
 * Baska degerlendiricilerin bireysel puan/notlari API yanitlarina ASLA eklenmez (KT 03).
 */
export async function listWeightedScoresForApplication(
  applicationId: string,
  db: DbClient = getPrisma(),
): Promise<number[]> {
  const rows = await db.applicationReview.findMany({
    where: { applicationId },
    select: { weightedScore: true },
  });
  return rows.map((r) => Number(r.weightedScore));
}
