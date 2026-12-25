import { describe, expect, it } from 'vitest';
import {
  computeSelectionScoreBreakdown,
  computeWeightedCriterionScore,
} from '../../src/services/scoring.js';

describe('secim puanlama ve oncelik kurallari', () => {
  it('dinamik kriter agirliklarina gore normalize edilmis puan hesaplar', () => {
    const score = computeWeightedCriterionScore(
      { motivation: 80, experience: 60 },
      [
        { code: 'motivation', weight: 3, maxScore: 100, isActive: true },
        { code: 'experience', weight: 1, maxScore: 100, isActive: true },
      ],
    );
    // (80*3 + 60*1) / 4 = 75
    expect(score).toBe(75);
  });

  it('2-3. sinif ve onceki yil reddedilen onceliklerini selection_score_breakdown icinde yansitir', () => {
    const breakdown = computeSelectionScoreBreakdown({
      reviewWeightedScores: [70, 90],
      githubStatus: 'ok',
      githubRawScore: 50,
      githubScoreWeight: 20,
      studyYear: 2,
      priorityYearBonus: 10,
      hasPreviousRejected: true,
      previousRejectedBonus: 15,
    });

    // Kriter ortalamasi = 80, GitHub = 10, Sinif bonusu = 10, Onceki yil red = 15 => 115
    expect(breakdown.criteriaAverageWeighted).toBe(80);
    expect(breakdown.githubWeightedScore).toBe(10);
    expect(breakdown.priorityYearApplied).toBe(true);
    expect(breakdown.previousRejectedApplied).toBe(true);
    expect(breakdown.totalScore).toBe(115);
  });

  it('1. veya 4. sinifta sinif oncelik bonusu uygulamaz', () => {
    const breakdown = computeSelectionScoreBreakdown({
      reviewWeightedScores: [60],
      githubStatus: 'unavailable',
      githubRawScore: null,
      githubScoreWeight: 20,
      studyYear: 4,
      priorityYearBonus: 10,
      hasPreviousRejected: false,
      previousRejectedBonus: 15,
    });

    expect(breakdown.priorityYearApplied).toBe(false);
    expect(breakdown.priorityYearBonus).toBe(0);
    expect(breakdown.githubWeightedScore).toBe(0);
    expect(breakdown.totalScore).toBe(60);
  });
});
