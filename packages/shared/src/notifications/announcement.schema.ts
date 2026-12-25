import { z } from 'zod';
import { ROLE_CODES } from '../auth/roles.js';

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3, 'Başlık en az 3 karakter olmalıdır.').max(200),
  body: z.string().trim().min(3, 'İçerik en az 3 karakter olmalıdır.').max(10000),
  targetRoles: z.array(z.enum(ROLE_CODES)).nullable().optional(),
  sendEmail: z.boolean().default(false),
  templateKey: z.string().trim().min(2).max(80).default('event_announcement'),
  scheduledAt: z.string().datetime().nullable().optional(),
});

export const upsertEmailTemplateSchema = z.object({
  eventId: z.string().uuid().nullable().optional(),
  templateKey: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9_]+$/, 'Şablon anahtarı yalnızca küçük harf, rakam ve alt çizgi içerebilir.'),
  subjectTemplate: z.string().trim().min(3).max(200),
  bodyTemplate: z.string().trim().min(3).max(10000),
  isActive: z.boolean().default(true),
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type UpsertEmailTemplateInput = z.infer<typeof upsertEmailTemplateSchema>;
