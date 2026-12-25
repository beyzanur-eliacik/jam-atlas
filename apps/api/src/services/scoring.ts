import type { SelectionScoreBreakdown } from '@jam-atlas/shared';

export interface ActiveCriterionSpec {
  code: string;
  weight: number;
  maxScore: number;
  isActive: boolean;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Dinamik agirlikli kriter puanlarini 0..100 olcegine normalize ederek hesaplar.
 */
export function computeWeightedCriterionScore(
  criterionScores: Record<string, number>,
  criteria: ActiveCriterionSpec[],
): number {
  const active = criteria.filter((c) => c.isActive && c.weight > 0 && c.maxScore > 0);
  if (active.length === 0) {
    return 0;
  }

  let totalWeight = 0;
  let weightedSum = 0;

  for (const criterion of active) {
    const raw = criterionScores[criterion.code];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      continue;
    }
    const clamped = Math.max(0, Math.min(criterion.maxScore, raw));
    const normalized = (clamped / criterion.maxScore) * 100;
    weightedSum += normalized * criterion.weight;
    totalWeight += criterion.weight;
  }

  if (totalWeight === 0) {
    return 0;
  }

  return round2(weightedSum / totalWeight);
}

/**
 * Adayin toplam secim puanini ve seffaf kirilimini (selection_score_breakdown) hesaplar.
 */
export function computeSelectionScoreBreakdown(params: {
  reviewWeightedScores: number[];
  githubStatus: 'ok' | 'not_found' | 'unavailable' | 'none';
  githubRawScore: number | null;
  githubScoreWeight: number;
  studyYear: number | null;
  priorityYearBonus: number;
  hasPreviousRejected: boolean;
  previousRejectedBonus: number;
}): SelectionScoreBreakdown {
  const reviewCount = params.reviewWeightedScores.length;
  const criteriaAverageWeighted =
    reviewCount > 0
      ? round2(params.reviewWeightedScores.reduce((sum, s) => sum + s, 0) / reviewCount)
      : 0;

  const effectiveGithubRaw =
    params.githubStatus === 'ok' && params.githubRawScore !== null
      ? Math.max(0, Math.min(100, params.githubRawScore))
      : null;

  const githubWeightedScore =
    effectiveGithubRaw !== null && params.githubScoreWeight > 0
      ? round2((effectiveGithubRaw / 100) * params.githubScoreWeight)
      : 0;

  const priorityYearApplied = params.studyYear === 2 || params.studyYear === 3;
  const appliedYearBonus = priorityYearApplied ? params.priorityYearBonus : 0;

  const appliedPrevRejectedBonus = params.hasPreviousRejected ? params.previousRejectedBonus : 0;

  const totalScore = round2(
    criteriaAverageWeighted + githubWeightedScore + appliedYearBonus + appliedPrevRejectedBonus,
  );

  return {
    criteriaAverageWeighted,
    reviewCount,
    githubRawScore: effectiveGithubRaw,
    githubStatus: params.githubStatus,
    githubWeightedScore,
    priorityYearApplied,
    priorityYearBonus: appliedYearBonus,
    previousRejectedApplied: params.hasPreviousRejected,
    previousRejectedBonus: appliedPrevRejectedBonus,
    totalScore,
  };
}
