import { getSupabaseClient } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { logAudit } from './audit.service.js';

function toSlug(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export async function getDefaultBusinessId() {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('businesses')
    .select('id')
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    throw new AppError('Hospital business record not found. Run the seed script first.', 500);
  }
  return data.id;
}

export async function listDepartments({ business_id, includeInactive = false } = {}) {
  const supabase = getSupabaseClient();
  const bizId = business_id || (await getDefaultBusinessId());

  let query = supabase
    .from('departments')
    .select('*')
    .eq('business_id', bizId)
    .order('name', { ascending: true });

  if (!includeInactive) {
    query = query.eq('is_active', true);
  }

  const { data, error } = await query;
  if (error) throw new AppError('Failed to fetch departments', 500);
  return data || [];
}

export async function createDepartment(payload, actor) {
  const supabase = getSupabaseClient();
  const slug = payload.slug || toSlug(payload.name);

  const { data, error } = await supabase
    .from('departments')
    .insert({
      ...payload,
      slug,
      business_id: actor.business_id,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('A department with this slug already exists', 409, 'DUPLICATE');
    }
    throw new AppError('Failed to create department', 500);
  }

  await logAudit({
    business_id: actor.business_id,
    actor_type: actor.role,
    actor_id: actor.id,
    action: 'CREATE_DEPARTMENT',
    entity_type: 'department',
    entity_id: data.id,
    details: { name: data.name },
  });

  return data;
}

export async function updateDepartment(id, payload, actor) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('departments')
    .update(payload)
    .eq('id', id)
    .eq('business_id', actor.business_id)
    .select()
    .maybeSingle();

  if (error) throw new AppError('Failed to update department', 500);
  if (!data) throw new AppError('Department not found', 404, 'NOT_FOUND');

  await logAudit({
    business_id: actor.business_id,
    actor_type: actor.role,
    actor_id: actor.id,
    action: 'UPDATE_DEPARTMENT',
    entity_type: 'department',
    entity_id: data.id,
    details: payload,
  });

  return data;
}

export async function deleteDepartment(id, actor) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('departments')
    .update({ is_active: false })
    .eq('id', id)
    .eq('business_id', actor.business_id)
    .select()
    .maybeSingle();

  if (error) throw new AppError('Failed to archive department', 500);
  if (!data) throw new AppError('Department not found', 404, 'NOT_FOUND');

  await logAudit({
    business_id: actor.business_id,
    actor_type: actor.role,
    actor_id: actor.id,
    action: 'ARCHIVE_DEPARTMENT',
    entity_type: 'department',
    entity_id: data.id,
    details: { name: data.name },
  });

  return data;
}
