import { getSupabaseClient } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { isSlotInPast, todayKolkataDateString } from '../utils/time.js';
import { getDefaultBusinessId } from './department.service.js';
import { logAudit } from './audit.service.js';

function parseMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function formatTime(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const m = String(totalMinutes % 60).padStart(2, '0');
  return `${h}:${m}:00`;
}

export async function listSlots({ business_id, doctor_id, date, include_unavailable = false } = {}) {
  const supabase = getSupabaseClient();
  const bizId = business_id || (await getDefaultBusinessId());
  const minDate = todayKolkataDateString();

  let query = supabase
    .from('appointment_slots')
    .select('*')
    .eq('business_id', bizId)
    .gte('slot_date', date || minDate)
    .order('slot_date', { ascending: true })
    .order('start_time', { ascending: true })
    .limit(500);

  if (doctor_id) query = query.eq('doctor_id', doctor_id);
  if (date) query = query.eq('slot_date', date);
  if (!include_unavailable) query = query.eq('is_available', true);

  const { data, error } = await query;
  if (error) throw new AppError('Failed to fetch slots', 500);

  // Filter out past slots on today's date in Asia/Kolkata
  return (data || []).filter((slot) => !isSlotInPast(slot.slot_date, slot.start_time)).slice(0, 100);
}

export async function generateSlots({ doctor_id, slot_date, start_time, end_time, duration_minutes }, actor) {
  const supabase = getSupabaseClient();
  const { data: doctor, error: docErr } = await supabase
    .from('doctors')
    .select('id')
    .eq('id', doctor_id)
    .eq('business_id', actor.business_id)
    .maybeSingle();

  if (docErr) throw new AppError('Failed to verify doctor', 500);
  if (!doctor) throw new AppError('Doctor not found in your hospital', 404, 'NOT_FOUND');

  const startMin = parseMinutes(start_time);
  const endMin = parseMinutes(end_time);

  if (endMin <= startMin) {
    throw new AppError('End time must be after start time', 400);
  }

  const rows = [];
  for (let t = startMin; t + duration_minutes <= endMin; t += duration_minutes) {
    rows.push({
      business_id: actor.business_id,
      doctor_id,
      slot_date,
      start_time: formatTime(t),
      end_time: formatTime(t + duration_minutes),
      is_available: true,
    });
  }

  if (!rows.length) {
    throw new AppError('No slots could be generated for the given window', 400);
  }

  const { data, error } = await supabase
    .from('appointment_slots')
    .upsert(rows, { onConflict: 'doctor_id,slot_date,start_time', ignoreDuplicates: true })
    .select();

  if (error) throw new AppError('Failed to generate slots', 500);

  await logAudit({
    business_id: actor.business_id,
    actor_type: actor.role,
    actor_id: actor.id,
    action: 'GENERATE_SLOTS',
    entity_type: 'appointment_slot',
    entity_id: doctor_id,
    details: { slot_date, count: rows.length },
  });

  return data || [];
}
