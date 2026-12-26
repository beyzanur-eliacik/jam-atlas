import { z } from 'zod';

export const APPLICATION_TRACKS = ['programmer', 'designer'] as const;
export type ApplicationTrack = (typeof APPLICATION_TRACKS)[number];

export const APPLICATION_STATUSES = [
  'submitted',
  'under_review',
  'accepted',
  'waitlisted',
  'waitlist_invited',
  'confirmed',
  'declined',
  'expired',
  'rejected',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const FIELD_MODES = ['required', 'optional', 'hidden'] as const;
export type FieldMode = (typeof FIELD_MODES)[number];

export const applicationFieldRulesSchema = z.object({
  studentNumber: z.enum(FIELD_MODES).default('required'),
  department: z.enum(FIELD_MODES).default('required'),
  studyYear: z.enum(FIELD_MODES).default('required'),
  githubUsername: z.enum(FIELD_MODES).default('optional'),
  motivation: z.enum(FIELD_MODES).default('required'),
  experienceSummary: z.enum(FIELD_MODES).default('optional'),
});
export type ApplicationFieldRules = z.infer<typeof applicationFieldRulesSchema>;

export const DEFAULT_FIELD_RULES: ApplicationFieldRules = {
  studentNumber: 'required',
  department: 'required',
  studyYear: 'required',
  githubUsername: 'optional',
  motivation: 'required',
  experienceSummary: 'optional',
};

export const updateSelectionSettingsSchema = z.object({
  allowedEmailDomains: z
    .array(
      z
        .string()
        .trim()
        .toLowerCase()
        .min(3)
        .max(120)
        .regex(
          /^[a-z0-9.-]+\.[a-z]{2,}$/,
          'Geçerli bir alan adı girin (ör. ogr.balikesir.edu.tr).',
        ),
    )
    .min(1, 'En az bir izinli e-posta alan adı gereklidir.')
    .max(20),
  fieldRules: applicationFieldRulesSchema,
  requireTranscript: z.boolean(),
  decisionWindowHours: z.number().int().min(1).max(720),
  priorityYearBonus: z.number().int().min(0).max(100),
  previousRejectedBonus: z.number().int().min(0).max(100),
  githubScoreWeight: z.number().int().min(0).max(100),
});
export type UpdateSelectionSettingsInput = z.infer<typeof updateSelectionSettingsSchema>;

export const selectionCriterionItemSchema = z.object({
  code: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9_]+$/, 'Kriter kodu yalnızca küçük harf, rakam ve alt çizgi içerebilir.'),
  label: z.string().trim().min(2).max(120),
  weight: z.number().int().min(1).max(100),
  maxScore: z.number().int().min(1).max(100),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});

export const replaceSelectionCriteriaSchema = z.object({
  criteria: z.array(selectionCriterionItemSchema).min(1).max(20),
});
export type ReplaceSelectionCriteriaInput = z.infer<typeof replaceSelectionCriteriaSchema>;

export const submitApplicationBaseSchema = z.object({
  email: z.string().trim().toLowerCase().email('Geçerli bir e-posta adresi girin.').max(200),
  fullName: z.string().trim().min(2, 'Ad soyad en az 2 karakter olmalıdır.').max(120),
  roleTrack: z.enum(APPLICATION_TRACKS),
  studentNumber: z
    .string()
    .trim()
    .max(30)
    .regex(/^[0-9A-Za-z-]*$/, 'Öğrenci numarası geçersiz karakter içeriyor.')
    .optional(),
  department: z.string().trim().max(120).optional(),
  studyYear: z.coerce.number().int().min(1).max(6).optional(),
  githubUsername: z
    .string()
    .trim()
    .max(39)
    .regex(/^[a-zA-Z0-9-]*$/, 'Geçerli bir GitHub kullanıcı adı girin.')
    .optional(),
  motivation: z.string().trim().max(4000).optional(),
  experienceSummary: z.string().trim().max(4000).optional(),
});
export type SubmitApplicationInput = z.infer<typeof submitApplicationBaseSchema>;

export const updateTrackedApplicationSchema = z.object({
  token: z.string().trim().min(20).max(200),
  fullName: z.string().trim().min(2).max(120).optional(),
  roleTrack: z.enum(APPLICATION_TRACKS).optional(),
  studentNumber: z.string().trim().max(30).optional(),
  department: z.string().trim().max(120).optional(),
  studyYear: z.coerce.number().int().min(1).max(6).optional(),
  githubUsername: z
    .string()
    .trim()
    .max(39)
    .regex(/^[a-zA-Z0-9-]*$/, 'Geçerli bir GitHub kullanıcı adı girin.')
    .optional(),
  motivation: z.string().trim().max(4000).optional(),
  experienceSummary: z.string().trim().max(4000).optional(),
});
export type UpdateTrackedApplicationInput = z.infer<typeof updateTrackedApplicationSchema>;

export const upsertReviewSchema = z.object({
  criterionScores: z.record(z.string(), z.number().finite().min(0).max(100)),
  privateNote: z.string().trim().max(4000).optional(),
});
export type UpsertReviewInput = z.infer<typeof upsertReviewSchema>;

export const decideApplicationSchema = z.object({
  action: z.enum(['accept', 'waitlist', 'reject']),
  waitlistRank: z.number().int().min(1).max(5000).optional(),
});
export type DecideApplicationInput = z.infer<typeof decideApplicationSchema>;

export const respondApplicationSchema = z.object({
  decision: z.enum(['accept', 'decline']),
});
export type RespondApplicationInput = z.infer<typeof respondApplicationSchema>;

export const listApplicationsQuerySchema = z.object({
  status: z.enum(APPLICATION_STATUSES).optional(),
  roleTrack: z.enum(APPLICATION_TRACKS).optional(),
});
export type ListApplicationsQuery = z.infer<typeof listApplicationsQuerySchema>;

export interface SelectionScoreBreakdown {
  criteriaAverageWeighted: number;
  reviewCount: number;
  githubRawScore: number | null;
  githubStatus: 'ok' | 'not_found' | 'unavailable' | 'none';
  githubWeightedScore: number;
  priorityYearApplied: boolean;
  priorityYearBonus: number;
  previousRejectedApplied: boolean;
  previousRejectedBonus: number;
  totalScore: number;
}
