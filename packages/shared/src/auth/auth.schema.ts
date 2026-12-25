import { z } from 'zod';
import { ROLE_CODES } from './roles.js';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Gecerli bir e-posta adresi giriniz.')
  .max(254, 'E-posta adresi en fazla 254 karakter olabilir.');

export const passwordSchema = z
  .string()
  .min(10, 'Parola en az 10 karakter olmalidir.')
  .max(128, 'Parola en fazla 128 karakter olabilir.')
  .refine((val) => /[a-z]/.test(val), 'Parola en az bir kucuk harf icermelidir.')
  .refine((val) => /[A-Z]/.test(val), 'Parola en az bir buyuk harf icermelidir.')
  .refine((val) => /[0-9]/.test(val), 'Parola en az bir rakam icermelidir.');

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: z
    .string()
    .trim()
    .min(2, 'Ad soyad en az 2 karakter olmalidir.')
    .max(120, 'Ad soyad en fazla 120 karakter olabilir.'),
  phone: z
    .string()
    .trim()
    .max(30, 'Telefon en fazla 30 karakter olabilir.')
    .optional()
    .or(z.literal('')),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Parola zorunludur.').max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Mevcut parola zorunludur.').max(128),
  newPassword: passwordSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Gecersiz sifirlama kodu.').max(256),
  newPassword: passwordSchema,
});

export const activateAccountSchema = z.object({
  token: z.string().trim().min(16, 'Gecersiz aktivasyon kodu.').max(256),
});

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Ad soyad en az 2 karakter olmalidir.')
    .max(120, 'Ad soyad en fazla 120 karakter olabilir.'),
  phone: z.string().trim().max(30, 'Telefon en fazla 30 karakter olabilir.').nullable().optional(),
  bio: z.string().trim().max(500, 'Tanitim en fazla 500 karakter olabilir.').nullable().optional(),
});

export const setUserStatusSchema = z.object({
  status: z.enum(['active', 'inactive']),
});

export const assignRoleSchema = z.object({
  userId: z.string().uuid('Gecerli bir kullanici ID giriniz.'),
  roleCode: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9_]+$/, 'Rol kodu yalnizca kucuk harf, rakam ve alt cizgi icerebilir.'),
  eventId: z.string().uuid().nullable().optional(),
});

export const createTempUserSchema = z.object({
  email: emailSchema,
  fullName: z.string().trim().min(2).max(120),
  roleCode: z.enum(ROLE_CODES).default('participant'),
  eventId: z.string().uuid().nullable().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ActivateAccountInput = z.infer<typeof activateAccountSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type SetUserStatusInput = z.infer<typeof setUserStatusSchema>;
export type AssignRoleInput = z.infer<typeof assignRoleSchema>;
export type CreateTempUserInput = z.infer<typeof createTempUserSchema>;
