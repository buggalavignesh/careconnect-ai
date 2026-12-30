import { z } from 'zod';

export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export const sendOtpSchema = z.object({
  phone: z
    .string()
    .trim()
    .transform(normalizePhone)
    .refine((v) => /^\d{10}$/.test(v), 'Enter a valid 10-digit mobile number'),
});

export const verifyOtpSchema = z.object({
  phone: z
    .string()
    .trim()
    .transform(normalizePhone)
    .refine((v) => /^\d{10}$/.test(v), 'Enter a valid 10-digit mobile number'),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'OTP code must be 6 digits'),
  full_name: z.string().trim().min(2).max(120).optional(),
  preferred_language: z.enum(['en', 'te', 'hi']).optional(),
});
