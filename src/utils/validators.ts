/**
 * Validation Utilities using Zod
 */

import { z } from 'zod';

// Common validation schemas
export const emailSchema = z
  .string()
  .email('البريد الإلكتروني غير صحيح')
  .min(1, 'البريد الإلكتروني مطلوب');

export const passwordSchema = z
  .string()
  .min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل')
  .regex(/[A-Z]/, 'كلمة المرور يجب أن تحتوي على حرف كبير واحد على الأقل')
  .regex(/[a-z]/, 'كلمة المرور يجب أن تحتوي على حرف صغير واحد على الأقل')
  .regex(/[0-9]/, 'كلمة المرور يجب أن تحتوي على رقم واحد على الأقل');

export const phoneSchema = z
  .string()
  .regex(/^\+?[0-9]{10,15}$/, 'رقم الهاتف غير صحيح')
  .min(1, 'رقم الهاتف مطلوب');

export const nameSchema = z
  .string()
  .min(2, 'الاسم يجب أن يكون حرفين على الأقل')
  .max(50, 'الاسم يجب أن لا يزيد عن 50 حرف');

// Auth validation schemas
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'كلمة المرور غير متطابقة',
  path: ['confirmPassword'],
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  code: z.string().length(6, 'الرمز يجب أن يكون 6 أرقام'),
  newPassword: passwordSchema,
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'كلمة المرور غير متطابقة',
  path: ['confirmPassword'],
});

// Session validation schemas
export const sessionReportSchema = z.object({
  sessionId: z.string().min(1, 'معرف الجلسة مطلوب'),
  notes: z.string().min(10, 'الملاحظات يجب أن تكون 10 أحرف على الأقل'),
  achievements: z.array(z.string()).min(1, 'يجب إضافة إنجاز واحد على الأقل'),
  clientPerformance: z.number().min(1).max(5, 'التقييم يجب أن يكون بين 1 و 5'),
});

export const changeRequestSchema = z.object({
  sessionId: z.string().min(1, 'معرف الجلسة مطلوب'),
  type: z.enum(['postponement', 'cancellation']),
  reason: z.string().min(10, 'السبب يجب أن يكون 10 أحرف على الأقل'),
  requestedDate: z.string().optional(),
});

// Profile validation schemas
export const updateProfileSchema = z.object({
  name: nameSchema.optional(),
  phone: phoneSchema.optional(),
  bio: z.string().max(500, 'النبذة يجب أن لا تزيد عن 500 حرف').optional(),
  specializations: z.array(z.string()).optional(),
  certifications: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
});

// Validation helper functions
export const validateEmail = (email: string): boolean => {
  try {
    emailSchema.parse(email);
    return true;
  } catch {
    return false;
  }
};

export const validatePassword = (password: string): boolean => {
  try {
    passwordSchema.parse(password);
    return true;
  } catch {
    return false;
  }
};

export const validatePhone = (phone: string): boolean => {
  try {
    phoneSchema.parse(phone);
    return true;
  } catch {
    return false;
  }
};

// File validation
export const validateImageFile = (file: { size: number; type: string }): string | null => {
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];

  if (file.size > MAX_SIZE) {
    return 'حجم الصورة يجب أن لا يزيد عن 10 ميجابايت';
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'نوع الملف غير مدعوم. يرجى استخدام JPEG أو PNG';
  }

  return null;
};

export const validateVideoFile = (file: { size: number; type: string }): string | null => {
  const MAX_SIZE = 50 * 1024 * 1024; // 50MB
  const ALLOWED_TYPES = ['video/mp4', 'video/quicktime'];

  if (file.size > MAX_SIZE) {
    return 'حجم الفيديو يجب أن لا يزيد عن 50 ميجابايت';
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'نوع الملف غير مدعوم. يرجى استخدام MP4 أو MOV';
  }

  return null;
};

// Export types
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
export type SessionReportFormData = z.infer<typeof sessionReportSchema>;
export type ChangeRequestFormData = z.infer<typeof changeRequestSchema>;
export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
