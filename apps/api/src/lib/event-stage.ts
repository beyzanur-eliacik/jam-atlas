export type ComputedStage =
  'upcoming' | 'application' | 'training' | 'jam' | 'results' | 'completed';

export interface StageDatesInput {
  applicationStartsAt: Date | null;
  applicationEndsAt: Date | null;
  trainingStartsAt: Date | null;
  trainingEndsAt: Date | null;
  jamStartsAt: Date | null;
  jamEndsAt: Date | null;
  resultsAt: Date | null;
}

export interface CountdownTarget {
  label: string;
  targetAt: string;
  stage: ComputedStage;
}

export function computeEventStage(
  dates: StageDatesInput,
  now: Date = new Date(),
): {
  currentStage: ComputedStage;
  countdown: CountdownTarget | null;
} {
  const t = now.getTime();
  const points: Array<{ stage: ComputedStage; label: string; at: Date | null }> = [
    { stage: 'application', label: 'Başvuru Başlangıcı', at: dates.applicationStartsAt },
    { stage: 'application', label: 'Başvuru Bitişi', at: dates.applicationEndsAt },
    { stage: 'training', label: 'Eğitim Başlangıcı', at: dates.trainingStartsAt },
    { stage: 'training', label: 'Eğitim Bitişi', at: dates.trainingEndsAt },
    { stage: 'jam', label: 'Game Jam Başlangıcı', at: dates.jamStartsAt },
    { stage: 'jam', label: 'Oyun Teslim Son Tarihi', at: dates.jamEndsAt },
    { stage: 'results', label: 'Sonuçların Açıklanması', at: dates.resultsAt },
  ];

  const nextTarget = points.find((p) => p.at && p.at.getTime() > t);
  const countdown: CountdownTarget | null =
    nextTarget && nextTarget.at
      ? {
          label: nextTarget.label,
          targetAt: nextTarget.at.toISOString(),
          stage: nextTarget.stage,
        }
      : null;

  if (dates.resultsAt && t >= dates.resultsAt.getTime()) {
    return { currentStage: 'results', countdown };
  }
  if (dates.jamStartsAt && t >= dates.jamStartsAt.getTime()) {
    return { currentStage: 'jam', countdown };
  }
  if (dates.trainingStartsAt && t >= dates.trainingStartsAt.getTime()) {
    return { currentStage: 'training', countdown };
  }
  if (dates.applicationStartsAt && t >= dates.applicationStartsAt.getTime()) {
    return { currentStage: 'application', countdown };
  }

  return { currentStage: 'upcoming', countdown };
}
