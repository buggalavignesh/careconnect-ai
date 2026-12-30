import crypto from 'node:crypto';
import { getSupabaseClient } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { isSlotInPast } from '../utils/time.js';
import { getDefaultBusinessId } from './department.service.js';
import { logAudit } from './audit.service.js';

function generateBookingRef() {
  return `CP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

const APPOINTMENT_SELECT = `
  id, business_id, booking_ref, patient_id, department_id, doctor_id, slot_id, reason, status, source, created_at, updated_at,
  doctor:doctors(id, full_name, specialization, qualification, consultation_fee, languages),
  department:departments(id, name, floor, extension),
  slot:appointment_slots(id, slot_date, start_time, end_time, is_available),
  patient:patients(id, full_name, phone)
`;

export async function bookAppointment({
  business_id,
  patient_id,
  doctor_id,
  slot_id,
  reason = '',
  source = 'website',
  actor_type = 'patient',
  actor_id = patient_id,
}) {
  const supabase = getSupabaseClient();
  const bizId = business_id || (await getDefaultBusinessId());

  // 1. Verify doctor is active in this business
  const { data: doctor, error: docErr } = await supabase
    .from('doctors')
    .select('id, department_id, full_name, is_active')
    .eq('id', doctor_id)
    .eq('business_id', bizId)
    .maybeSingle();

  if (docErr) throw new AppError('Failed to verify doctor', 500);
  if (!doctor || !doctor.is_active) {
    throw new AppError('Selected doctor is not available', 404, 'DOCTOR_UNAVAILABLE');
  }

  // 2. Verify slot belongs to doctor & business and is not in the past
  const { data: slot, error: slotErr } = await supabase
    .from('appointment_slots')
    .select('*')
    .eq('id', slot_id)
    .eq('doctor_id', doctor_id)
    .eq('business_id', bizId)
    .maybeSingle();

  if (slotErr) throw new AppError('Failed to verify slot', 500);
  if (!slot) throw new AppError('Selected appointment slot not found', 404, 'SLOT_NOT_FOUND');
  if (!slot.is_available) {
    throw new AppError('This slot has already been booked. Please pick another time.', 409, 'SLOT_TAKEN');
  }
  if (isSlotInPast(slot.slot_date, slot.start_time)) {
    throw new AppError('Cannot book an appointment slot in the past.', 400, 'PAST_SLOT');
  }

  // 3. Atomically mark slot unavailable only if currently available
  const { data: lockedSlot, error: lockErr } = await supabase
    .from('appointment_slots')
    .update({ is_available: false })
    .eq('id', slot_id)
    .eq('is_available', true)
    .select()
    .maybeSingle();

  if (lockErr) throw new AppError('Failed to reserve slot', 500);
  if (!lockedSlot) {
    throw new AppError('This slot was just booked by someone else. Please pick another slot.', 409, 'SLOT_TAKEN');
  }

  // 4. Insert appointment (enforced further by partial unique index uq_active_appointment_per_slot)
  const booking_ref = generateBookingRef();
  const { data: appt, error: insertErr } = await supabase
    .from('appointments')
    .insert({
      business_id: bizId,
      booking_ref,
      patient_id,
      department_id: doctor.department_id,
      doctor_id,
      slot_id,
      reason: reason?.trim() || null,
      status: 'Booked',
      source,
    })
    .select(APPOINTMENT_SELECT)
    .single();

  if (insertErr) {
    // Roll back slot availability if insert failed
    await supabase.from('appointment_slots').update({ is_available: true }).eq('id', slot_id);
    if (insertErr.code === '23505') {
      throw new AppError('This slot already has an active appointment.', 409, 'SLOT_TAKEN');
    }
    throw new AppError('Failed to book appointment', 500);
  }

  await logAudit({
    business_id: bizId,
    actor_type,
    actor_id,
    action: 'BOOK_APPOINTMENT',
    entity_type: 'appointment',
    entity_id: appt.id,
    details: { booking_ref: appt.booking_ref, doctor_id, slot_id, source },
  });

  return appt;
}

export async function getPatientAppointments({ business_id, patient_id }) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('appointments')
    .select(APPOINTMENT_SELECT)
    .eq('business_id', business_id)
    .eq('patient_id', patient_id)
    .order('created_at', { ascending: false });

  if (error) throw new AppError('Failed to fetch your appointments', 500);
  return data || [];
}

export async function getPatientComplaintsPreview({ business_id, patient_id }) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('complaints')
    .select('id, complaint_ref, subject, description, category, priority, status, created_at, updated_at, department:departments(id, name)')
    .eq('business_id', business_id)
    .eq('patient_id', patient_id)
    .order('created_at', { ascending: false });

  if (error) throw new AppError('Failed to fetch your complaints', 500);
  return data || [];
}

export async function reschedulePatientAppointment({
  business_id,
  patient_id,
  appointment_id,
  new_slot_id,
  actor_type = 'patient',
  actor_id = patient_id,
}) {
  const supabase = getSupabaseClient();
  const { error } = await supabase.rpc('reschedule_appointment', {
    p_appointment_id: appointment_id,
    p_patient_id: patient_id,
    p_new_slot_id: new_slot_id,
    p_business_id: business_id,
  });

  if (error) {
    throw new AppError(error.message || 'Unable to reschedule appointment', 400, 'RESCHEDULE_FAILED');
  }

  const { data: updated, error: fetchErr } = await supabase
    .from('appointments')
    .select(APPOINTMENT_SELECT)
    .eq('id', appointment_id)
    .eq('patient_id', patient_id)
    .single();

  if (fetchErr || !updated) throw new AppError('Appointment rescheduled but failed to reload', 500);

  await logAudit({
    business_id,
    actor_type,
    actor_id,
    action: 'RESCHEDULE_APPOINTMENT',
    entity_type: 'appointment',
    entity_id: updated.id,
    details: { booking_ref: updated.booking_ref, new_slot_id },
  });

  return updated;
}

export async function cancelPatientAppointment({
  business_id,
  patient_id,
  appointment_id,
  actor_type = 'patient',
  actor_id = patient_id,
}) {
  const supabase = getSupabaseClient();
  const { data: existing, error: findErr } = await supabase
    .from('appointments')
    .select('*')
    .eq('id', appointment_id)
    .eq('patient_id', patient_id)
    .eq('business_id', business_id)
    .maybeSingle();

  if (findErr) throw new AppError('Failed to locate appointment', 500);
  if (!existing) throw new AppError('Appointment not found', 404, 'NOT_FOUND');
  if (!['Booked', 'Confirmed', 'Rescheduled'].includes(existing.status)) {
    throw new AppError(`Cannot cancel an appointment that is already ${existing.status}`, 400);
  }

  const { data: updated, error: updErr } = await supabase
    .from('appointments')
    .update({ status: 'Cancelled' })
    .eq('id', appointment_id)
    .eq('patient_id', patient_id)
    .select(APPOINTMENT_SELECT)
    .single();

  if (updErr) throw new AppError('Failed to cancel appointment', 500);

  await supabase.from('appointment_slots').update({ is_available: true }).eq('id', existing.slot_id);

  await logAudit({
    business_id,
    actor_type,
    actor_id,
    action: 'CANCEL_APPOINTMENT',
    entity_type: 'appointment',
    entity_id: updated.id,
    details: { booking_ref: updated.booking_ref },
  });

  return updated;
}

export async function listStaffAppointments({ business_id, status, search }) {
  const supabase = getSupabaseClient();
  let query = supabase
    .from('appointments')
    .select(APPOINTMENT_SELECT)
    .eq('business_id', business_id)
    .order('created_at', { ascending: false })
    .limit(200);

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) throw new AppError('Failed to fetch appointments', 500);

  let rows = data || [];
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    rows = rows.filter(
      (a) =>
        a.booking_ref.toLowerCase().includes(q) ||
        (a.patient?.full_name || '').toLowerCase().includes(q) ||
        (a.patient?.phone || '').includes(q) ||
        (a.doctor?.full_name || '').toLowerCase().includes(q)
    );
  }
  return rows;
}

export async function updateAppointmentStatusByStaff({ id, status }, actor) {
  const supabase = getSupabaseClient();
  const { data: existing, error: findErr } = await supabase
    .from('appointments')
    .select('*')
    .eq('id', id)
    .eq('business_id', actor.business_id)
    .maybeSingle();

  if (findErr) throw new AppError('Failed to find appointment', 500);
  if (!existing) throw new AppError('Appointment not found', 404, 'NOT_FOUND');

  const { data: updated, error: updErr } = await supabase
    .from('appointments')
    .update({ status })
    .eq('id', id)
    .eq('business_id', actor.business_id)
    .select(APPOINTMENT_SELECT)
    .single();

  if (updErr) throw new AppError('Failed to update appointment status', 500);

  if (status === 'Cancelled' && ['Booked', 'Confirmed', 'Rescheduled'].includes(existing.status)) {
    await supabase.from('appointment_slots').update({ is_available: true }).eq('id', existing.slot_id);
  }

  await logAudit({
    business_id: actor.business_id,
    actor_type: actor.role,
    actor_id: actor.id,
    action: 'UPDATE_APPOINTMENT_STATUS',
    entity_type: 'appointment',
    entity_id: updated.id,
    details: { booking_ref: updated.booking_ref, previous_status: existing.status, new_status: status },
  });

  return updated;
}
