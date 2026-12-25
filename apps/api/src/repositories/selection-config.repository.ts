import {
  DEFAULT_FIELD_RULES,
  type ApplicationFieldRules,
  type ReplaceSelectionCriteriaInput,
  type UpdateSelectionSettingsInput,
} from '@jam-atlas/shared';
import { getPrisma } from '../lib/prisma.js';
import type { DbClient } from './user.repository.js';

export const DEFAULT_ALLOWED_EMAIL_DOMAINS = ['ogr.balikesir.edu.tr'];

export const DEFAULT_SELECTION_CRITERIA = [
  { code: 'motivation', label: 'Motivasyon ve Amaç', weight: 40, maxScore: 100, sortOrder: 1 },
  { code: 'experience', label: 'Deneyim ve Projeler', weight: 40, maxScore: 100, sortOrder: 2 },
  { code: 'team_fit', label: 'Ekip Uyumu ve İletişim', weight: 20, maxScore: 100, sortOrder: 3 },
] as const;

export interface ResolvedSelectionSettings {
  allowedEmailDomains: string[];
  fieldRules: ApplicationFieldRules;
  requireTranscript: boolean;
  decisionWindowHours: number;
  priorityYearBonus: number;
  previousRejectedBonus: number;
  githubScoreWeight: number;
}

export async function getSelectionSettings(
  eventId: string,
  db: DbClient = getPrisma(),
): Promise<ResolvedSelectionSettings> {
  const row = await db.applicationFormSetting.findUnique({ where: { eventId } });
  if (!row) {
    return {
      allowedEmailDomains: [...DEFAULT_ALLOWED_EMAIL_DOMAINS],
      fieldRules: { ...DEFAULT_FIELD_RULES },
      requireTranscript: true,
      decisionWindowHours: 72,
      priorityYearBonus: 10,
      previousRejectedBonus: 15,
      githubScoreWeight: 20,
    };
  }

  const rawRules = (row.fieldRules ?? {}) as Partial<ApplicationFieldRules>;
  return {
    allowedEmailDomains: row.allowedEmailDomains,
    fieldRules: {
      studentNumber: rawRules.studentNumber ?? DEFAULT_FIELD_RULES.studentNumber,
      department: rawRules.department ?? DEFAULT_FIELD_RULES.department,
      studyYear: rawRules.studyYear ?? DEFAULT_FIELD_RULES.studyYear,
      githubUsername: rawRules.githubUsername ?? DEFAULT_FIELD_RULES.githubUsername,
      motivation: rawRules.motivation ?? DEFAULT_FIELD_RULES.motivation,
      experienceSummary: rawRules.experienceSummary ?? DEFAULT_FIELD_RULES.experienceSummary,
    },
    requireTranscript: row.requireTranscript,
    decisionWindowHours: row.decisionWindowHours,
    priorityYearBonus: row.priorityYearBonus,
    previousRejectedBonus: row.previousRejectedBonus,
    githubScoreWeight: row.githubScoreWeight,
  };
}

export async function upsertSelectionSettings(
  eventId: string,
  input: UpdateSelectionSettingsInput,
  db: DbClient = getPrisma(),
) {
  const normalizedDomains = Array.from(
    new Set(input.allowedEmailDomains.map((d) => d.trim().toLowerCase())),
  );
  return db.applicationFormSetting.upsert({
    where: { eventId },
    create: {
      eventId,
      allowedEmailDomains: normalizedDomains,
      fieldRules: input.fieldRules,
      requireTranscript: input.requireTranscript,
      decisionWindowHours: input.decisionWindowHours,
      priorityYearBonus: input.priorityYearBonus,
      previousRejectedBonus: input.previousRejectedBonus,
      githubScoreWeight: input.githubScoreWeight,
    },
    update: {
      allowedEmailDomains: normalizedDomains,
      fieldRules: input.fieldRules,
      requireTranscript: input.requireTranscript,
      decisionWindowHours: input.decisionWindowHours,
      priorityYearBonus: input.priorityYearBonus,
      previousRejectedBonus: input.previousRejectedBonus,
      githubScoreWeight: input.githubScoreWeight,
    },
  });
}

export async function listSelectionCriteria(eventId: string, db: DbClient = getPrisma()) {
  const rows = await db.selectionCriterion.findMany({
    where: { eventId },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  if (rows.length > 0) {
    return rows;
  }
  return DEFAULT_SELECTION_CRITERIA.map((c, idx) => ({
    id: `default-${idx}`,
    eventId,
    code: c.code,
    label: c.label,
    weight: c.weight,
    maxScore: c.maxScore,
    sortOrder: c.sortOrder,
    isActive: true,
    createdAt: new Date(0),
  }));
}

export async function replaceSelectionCriteria(
  eventId: string,
  input: ReplaceSelectionCriteriaInput,
  db: DbClient = getPrisma(),
) {
  await db.selectionCriterion.deleteMany({ where: { eventId } });
  await db.selectionCriterion.createMany({
    data: input.criteria.map((c, idx) => ({
      eventId,
      code: c.code.toLowerCase(),
      label: c.label,
      weight: c.weight,
      maxScore: c.maxScore,
      sortOrder: c.sortOrder ?? idx,
      isActive: c.isActive ?? true,
    })),
  });
  return db.selectionCriterion.findMany({
    where: { eventId },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
}
