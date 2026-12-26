import { z } from 'zod';

export const MediaTypeSchema = z.enum(['IMAGE', 'VIDEO', 'DOCUMENT']);
export const SponsorTierSchema = z.enum(['PLATINUM', 'GOLD', 'SILVER', 'COMMUNITY']);

export const createMediaAssetSchema = z.object({
  title: z.string().min(2).max(120),
  type: MediaTypeSchema.default('IMAGE'),
  url: z.string().url(),
  caption: z.string().max(400).optional(),
});
export type CreateMediaAssetInput = z.infer<typeof createMediaAssetSchema>;

export const createCertificateSchema = z.object({
  userId: z.string().uuid(),
  role: z.string().min(2).max(80).default('Katılımcı'),
  code: z.string().min(4).max(64).optional(),
});
export type CreateCertificateInput = z.infer<typeof createCertificateSchema>;

export const createSponsorSchema = z.object({
  name: z.string().min(2).max(120),
  tier: SponsorTierSchema.default('COMMUNITY'),
  contributionAmount: z.number().min(0).default(0),
  currency: z.string().min(3).max(8).default('TRY'),
  logoUrl: z.string().url().optional(),
  websiteUrl: z.string().url().optional(),
});
export type CreateSponsorInput = z.infer<typeof createSponsorSchema>;
