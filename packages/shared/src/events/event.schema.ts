import { z } from 'zod';

export const EVENT_STATUSES = ['draft', 'published', 'archived'] as const;
export const EVENT_VISIBILITIES = ['public', 'unlisted', 'private'] as const;
export const EVENT_STAGES = ['application', 'training', 'jam', 'results'] as const;
export const THEME_LAYOUT_VARIANTS = ['atlas_classic', 'expedition_split', 'minimal_camp'] as const;
export const THEME_FONT_DISPLAY_OPTIONS = ['Fraunces', 'IBM Plex Sans', 'JetBrains Mono'] as const;
export const THEME_FONT_SANS_OPTIONS = ['IBM Plex Sans', 'Fraunces'] as const;

const hexColorRegex = /^#[0-9a-fA-F]{6}$/;

export const eventSectionConfigSchema = z.object({
  showHero: z.boolean().default(true),
  showCountdown: z.boolean().default(true),
  showSchedule: z.boolean().default(true),
  showQuotas: z.boolean().default(true),
  showSponsors: z.boolean().default(true),
  showInstructors: z.boolean().default(true),
  showOrganizers: z.boolean().default(true),
  showFaq: z.boolean().default(true),
  sectionOrder: z
    .array(
      z.enum([
        'hero',
        'countdown',
        'quotas',
        'schedule',
        'organizers',
        'instructors',
        'sponsors',
        'faq',
      ]),
    )
    .default([
      'hero',
      'countdown',
      'quotas',
      'schedule',
      'organizers',
      'instructors',
      'sponsors',
      'faq',
    ]),
});

export type EventSectionConfig = z.infer<typeof eventSectionConfigSchema>;

export const showcaseSponsorSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(60),
  logoUrl: z.string().trim().max(500).optional().nullable(),
  websiteUrl: z.string().trim().url().max(500).optional().nullable(),
});

export const showcasePersonSchema = z.object({
  name: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(120),
});

export const eventDynamicConfigSchema = z.object({
  allowedStudentEmailDomains: z
    .array(z.string().trim().toLowerCase().min(3).max(120))
    .min(1)
    .default(['ogr.balikesir.edu.tr']),
  requireStudentVerification: z.boolean().default(true),
  attendanceThresholdPercent: z.coerce.number().int().min(0).max(100).default(75),
  teamSizeMin: z.coerce.number().int().min(1).max(12).default(2),
  teamSizeMax: z.coerce.number().int().min(1).max(12).default(4),
  programmersPerTeam: z.coerce.number().int().min(0).max(10).default(2),
  designersPerTeam: z.coerce.number().int().min(0).max(10).default(1),
  sponsors: z.array(showcaseSponsorSchema).default([]),
  featuredInstructors: z.array(showcasePersonSchema).default([]),
  featuredOrganizers: z.array(showcasePersonSchema).default([]),
});

export type EventDynamicConfig = z.infer<typeof eventDynamicConfigSchema>;

const optionalIsoDateSchema = z
  .string()
  .datetime({ message: 'Geçerli bir ISO tarih-saat değeri giriniz.' })
  .nullable()
  .optional();

export const createEventSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Slug en az 3 karakter olmalıdır.')
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug yalnızca küçük harf, rakam ve tire içerebilir.'),
  title: z.string().trim().min(3).max(160),
  year: z.coerce.number().int().min(2020).max(2100),
  description: z.string().trim().max(4000).nullable().optional(),
  location: z.string().trim().max(240).nullable().optional(),
  contactEmail: z.string().trim().email().max(254).nullable().optional(),
  rulesMarkdown: z.string().trim().max(20000).nullable().optional(),
  visibility: z.enum(EVENT_VISIBILITIES).default('public'),
  programmerQuota: z.coerce.number().int().min(0).max(2000).default(32),
  designerQuota: z.coerce.number().int().min(0).max(2000).default(16),
  applicationStartsAt: optionalIsoDateSchema,
  applicationEndsAt: optionalIsoDateSchema,
  trainingStartsAt: optionalIsoDateSchema,
  trainingEndsAt: optionalIsoDateSchema,
  jamStartsAt: optionalIsoDateSchema,
  jamEndsAt: optionalIsoDateSchema,
  resultsAt: optionalIsoDateSchema,
  config: eventDynamicConfigSchema.optional(),
});

export const updateEventSchema = createEventSchema.partial().extend({
  status: z.enum(EVENT_STATUSES).optional(),
});

export const cloneEventSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(3).max(160),
  year: z.coerce.number().int().min(2020).max(2100),
});

export const createThemeSnapshotSchema = z.object({
  primaryColor: z.string().regex(hexColorRegex, 'Geçerli bir hex renk giriniz (#RRGGBB).'),
  accentColor: z.string().regex(hexColorRegex, 'Geçerli bir hex renk giriniz (#RRGGBB).'),
  surfaceColor: z.string().regex(hexColorRegex, 'Geçerli bir hex renk giriniz (#RRGGBB).'),
  canvasColor: z
    .string()
    .regex(hexColorRegex, 'Geçerli bir hex renk giriniz (#RRGGBB).')
    .default('#f6f1e6'),
  fontDisplay: z.enum(THEME_FONT_DISPLAY_OPTIONS).default('Fraunces'),
  fontSans: z.enum(THEME_FONT_SANS_OPTIONS).default('IBM Plex Sans'),
  layoutVariant: z.enum(THEME_LAYOUT_VARIANTS).default('atlas_classic'),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  coverUrl: z.string().trim().max(500).nullable().optional(),
  backgroundUrl: z.string().trim().max(500).nullable().optional(),
  sectionsConfig: eventSectionConfigSchema.optional(),
  publishImmediately: z.boolean().default(true),
});

export const upsertFaqSchema = z.object({
  question: z.string().trim().min(3).max(300),
  answer: z.string().trim().min(3).max(3000),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  isVisible: z.boolean().default(true),
});

export const upsertScheduleItemSchema = z.object({
  stage: z.enum(EVENT_STAGES),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).nullable().optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  isVisible: z.boolean().default(true),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type CloneEventInput = z.infer<typeof cloneEventSchema>;
export type CreateThemeSnapshotInput = z.infer<typeof createThemeSnapshotSchema>;
export type UpsertFaqInput = z.infer<typeof upsertFaqSchema>;
export type UpsertScheduleItemInput = z.infer<typeof upsertScheduleItemSchema>;
