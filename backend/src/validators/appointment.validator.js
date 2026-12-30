import { z } from 'zod';

export const bookAppointmentSchema = z.object({
  doctor_id: z.string().uuid('Valid doctor_id is required'),
  slot_id: z.string().uuid('Valid slot_id is required'),
  reason: z.string().trim().max(500).optional(),
});

export const rescheduleAppointmentSchema = z.object({
  new_slot_id: z.string().uuid('Valid new_slot_id is required'),
});

export const staffUpdateAppointmentStatusSchema = z.object({
  status: z.enum(['Booked', 'Confirmed', 'Completed', 'Cancelled']),
});
