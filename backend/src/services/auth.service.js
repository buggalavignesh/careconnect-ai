import bcrypt from 'bcryptjs';
import { getSupabaseClient } from '../config/supabase.js';
import { signStaffToken } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import { logAudit } from './audit.service.js';
import { getDefaultBusinessId } from './department.service.js';

export async function loginStaff({ email, password }) {
  const supabase = getSupabaseClient();
  const normalizedEmail = email.trim().toLowerCase();

  const { data: user, error } = await supabase
    .from('users')
    .select('id, business_id, full_name, email, password_hash, role, is_active')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (error) throw new AppError('Failed to verify credentials', 500);
  if (!user || !user.is_active || !user.password_hash) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  await supabase
    .from('users')
    .update({ last_login_at: new Date().toISOString() })
    .eq('id', user.id)
    .eq('business_id', user.business_id);

  await logAudit({
    business_id: user.business_id,
    actor_type: user.role,
    actor_id: user.id,
    action: 'LOGIN',
    entity_type: 'user',
    entity_id: user.id,
    details: { email: user.email },
  });

  const safeUser = {
    id: user.id,
    business_id: user.business_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
  };

  return {
    token: signStaffToken(safeUser),
    user: safeUser,
  };
}

export async function registerStaff({ full_name, email, password }) {
  const supabase = getSupabaseClient();
  const normalizedEmail = email.trim().toLowerCase();
  const business_id = await getDefaultBusinessId();

  const { data: existing, error: checkErr } = await supabase
    .from('users')
    .select('id')
    .ilike('email', normalizedEmail)
    .maybeSingle();

  if (checkErr) throw new AppError('Failed to check existing account', 500);
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const password_hash = await bcrypt.hash(password, 10);

  // Always assign 'staff' role on self-registration
  const { data: user, error: insertErr } = await supabase
    .from('users')
    .insert({
      business_id,
      full_name: full_name.trim(),
      email: normalizedEmail,
      password_hash,
      role: 'staff',
      is_active: true,
    })
    .select('id, business_id, full_name, email, role')
    .single();

  if (insertErr) {
    if (insertErr.code === '23505') {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }
    throw new AppError('Failed to create account', 500);
  }

  await logAudit({
    business_id: user.business_id,
    actor_type: 'staff',
    actor_id: user.id,
    action: 'REGISTER',
    entity_type: 'user',
    entity_id: user.id,
    details: { email: user.email, role: user.role },
  });

  return {
    token: signStaffToken(user),
    user,
  };
}
