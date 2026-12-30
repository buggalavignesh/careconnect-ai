import { z } from 'zod';

export const departmentCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens').optional(),
  description: z.string().trim().min(5).max(500),
  floor: z.string().trim().max(50).optional(),
  extension: z.string().trim().max(20).optional(),
  icon: z.string().trim().max(50).optional(),
  is_active: z.boolean().optional(),
});

export const departmentUpdateSchema = departmentCreateSchema.partial();

export const doctorCreateSchema = z.object({
  department_id: z.string().uuid(),
  full_name: z.string().trim().min(2).max(120),
  specialization: z.string().trim().min(2).max(120),
  qualification: z.string().trim().min(2).max(120),
  experience_years: z.coerce.number().int().min(0).max(70),
  consultation_fee: z.coerce.number().min(0).max(50000),
  languages: z.array(z.string().trim().min(1)).min(1).default(['English']),
  bio: z.string().trim().max(1000).optional(),
  avatar_url: z.string().url().optional().or(z.literal('')),
  is_active: z.boolean().optional(),
});

export const doctorUpdateSchema = doctorCreateSchema.partial();

export const slotQuerySchema = z.object({
  doctor_id: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional(),
  include_unavailable: z.enum(['true', 'false']).optional(),
});

export const generateSlotsSchema = z.object({
  doctor_id: z.string().uuid(),
  slot_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Use HH:MM format'),
  end_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Use HH:MM format'),
  duration_minutes: z.coerce.number().int().refine((v) => [15, 20, 30, 45, 60].includes(v), {
    message: 'Duration must be 15, 20, 30, 45, or 60 minutes',
  }).default(30),
});
