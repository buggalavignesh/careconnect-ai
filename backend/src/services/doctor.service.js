import { getSupabaseClient } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { getDefaultBusinessId } from './department.service.js';
import { logAudit } from './audit.service.js';

export async function listDoctors({ business_id, department_id, search, language, includeInactive = false } = {}) {
  const supabase = getSupabaseClient();
  const bizId = business_id || (await getDefaultBusinessId());

  let query = supabase
    .from('doctors')
    .select('*, department:departments(id, name, slug, floor)')
    .eq('business_id', bizId)
    .order('full_name', { ascending: true });

  if (!includeInactive) {
    query = query.eq('is_active', true);
  }
  if (department_id) {
    query = query.eq('department_id', department_id);
  }
  if (language) {
    query = query.contains('languages', [language]);
  }
  if (search) {
    const term = search.trim();
    query = query.or(`full_name.ilike.%${term}%,specialization.ilike.%${term}%`);
  }

  const { data, error } = await query;
  if (error) throw new AppError('Failed to fetch doctors', 500);
  return data || [];
}

export async function getDoctorById(id, { business_id } = {}) {
  const supabase = getSupabaseClient();
  const bizId = business_id || (await getDefaultBusinessId());

  const { data, error } = await supabase
    .from('doctors')
    .select('*, department:departments(id, name, slug, floor)')
    .eq('id', id)
    .eq('business_id', bizId)
    .maybeSingle();

  if (error) throw new AppError('Failed to fetch doctor', 500);
  if (!data) throw new AppError('Doctor not found', 404, 'NOT_FOUND');
  return data;
}

export async function createDoctor(payload, actor) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('doctors')
    .insert({
      ...payload,
      avatar_url: payload.avatar_url || null,
      business_id: actor.business_id,
    })
    .select('*, department:departments(id, name, slug, floor)')
    .single();

  if (error) throw new AppError('Failed to create doctor', 500);

  await logAudit({
    business_id: actor.business_id,
    actor_type: actor.role,
    actor_id: actor.id,
    action: 'CREATE_DOCTOR',
    entity_type: 'doctor',
    entity_id: data.id,
    details: { full_name: data.full_name, department_id: data.department_id },
  });

  return data;
}

export async function updateDoctor(id, payload, actor) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('doctors')
    .update({
      ...payload,
      ...(payload.avatar_url === '' ? { avatar_url: null } : {}),
    })
    .eq('id', id)
    .eq('business_id', actor.business_id)
    .select('*, department:departments(id, name, slug, floor)')
    .maybeSingle();

  if (error) throw new AppError('Failed to update doctor', 500);
  if (!data) throw new AppError('Doctor not found', 404, 'NOT_FOUND');

  await logAudit({
    business_id: actor.business_id,
    actor_type: actor.role,
    actor_id: actor.id,
    action: 'UPDATE_DOCTOR',
    entity_type: 'doctor',
    entity_id: data.id,
    details: payload,
  });

  return data;
}

export async function deleteDoctor(id, actor) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('doctors')
    .update({ is_active: false })
    .eq('id', id)
    .eq('business_id', actor.business_id)
    .select()
    .maybeSingle();

  if (error) throw new AppError('Failed to archive doctor', 500);
  if (!data) throw new AppError('Doctor not found', 404, 'NOT_FOUND');

  await logAudit({
    business_id: actor.business_id,
    actor_type: actor.role,
    actor_id: actor.id,
    action: 'ARCHIVE_DOCTOR',
    entity_type: 'doctor',
    entity_id: data.id,
    details: { full_name: data.full_name },
  });

  return data;
}
