import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getSupabaseClient } from '../config/supabase.js';
import { signPatientToken } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import { getDefaultBusinessId } from './department.service.js';
import { logAudit } from './audit.service.js';

const OTP_TTL_MINUTES = 5;
const MAX_OTP_ATTEMPTS = 5;

export async function sendSimulatedOtp({ phone, business_id }) {
  const supabase = getSupabaseClient();
  const bizId = business_id || (await getDefaultBusinessId());

  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = await bcrypt.hash(code, 8);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();

  // Invalidate any prior unused codes for this phone
  await supabase
    .from('otp_codes')
    .update({ consumed_at: new Date().toISOString() })
    .eq('business_id', bizId)
    .eq('phone', phone)
    .is('consumed_at', null);

  const { error } = await supabase.from('otp_codes').insert({
    business_id: bizId,
    phone,
    code_hash: codeHash,
    attempts: 0,
    max_attempts: MAX_OTP_ATTEMPTS,
    expires_at: expiresAt,
  });

  if (error) throw new AppError('Failed to generate OTP', 500);

  return {
    phone,
    demo_only: true,
    demo_otp: code,
    expires_at: expiresAt,
    expires_in_seconds: OTP_TTL_MINUTES * 60,
    message: 'Simulated OTP generated (Demo only — real production use requires an SMS provider).',
  };
}

export async function verifySimulatedOtp({ phone, code, full_name, preferred_language, business_id }) {
  const supabase = getSupabaseClient();
  const bizId = business_id || (await getDefaultBusinessId());

  const { data: otpRow, error: fetchErr } = await supabase
    .from('otp_codes')
    .select('*')
    .eq('business_id', bizId)
    .eq('phone', phone)
    .is('consumed_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fetchErr) throw new AppError('Failed to verify OTP', 500);
  if (!otpRow) {
    throw new AppError('No active OTP found for this phone number. Please request a new code.', 400, 'OTP_NOT_FOUND');
  }

  if (new Date(otpRow.expires_at).getTime() <= Date.now()) {
    throw new AppError('OTP has expired. Please request a new code.', 400, 'OTP_EXPIRED');
  }

  if (otpRow.attempts >= otpRow.max_attempts) {
    throw new AppError('Maximum OTP attempts exceeded. Please request a new code.', 429, 'OTP_LOCKED');
  }

  const isMatch = await bcrypt.compare(code, otpRow.code_hash);
  if (!isMatch) {
    const nextAttempts = otpRow.attempts + 1;
    await supabase
      .from('otp_codes')
      .update({
        attempts: nextAttempts,
        ...(nextAttempts >= otpRow.max_attempts ? { consumed_at: new Date().toISOString() } : {}),
      })
      .eq('id', otpRow.id);

    const remaining = Math.max(0, otpRow.max_attempts - nextAttempts);
    throw new AppError(
      remaining > 0 ? `Invalid OTP code. ${remaining} attempt(s) remaining.` : 'Too many wrong attempts. Request a new OTP.',
      400,
      'INVALID_OTP'
    );
  }

  // Mark OTP consumed
  await supabase
    .from('otp_codes')
    .update({ consumed_at: new Date().toISOString() })
    .eq('id', otpRow.id);

  // Find or create patient by (business_id, phone)
  const { data: existingPatient, error: patFindErr } = await supabase
    .from('patients')
    .select('*')
    .eq('business_id', bizId)
    .eq('phone', phone)
    .maybeSingle();

  if (patFindErr) throw new AppError('Failed to load patient profile', 500);

  let patient = existingPatient;
  if (!patient) {
    const { data: created, error: createErr } = await supabase
      .from('patients')
      .insert({
        business_id: bizId,
        full_name: full_name?.trim() || `Patient ${phone.slice(-4)}`,
        phone,
        preferred_language: preferred_language || 'en',
      })
      .select()
      .single();
    if (createErr) throw new AppError('Failed to create patient record', 500);
    patient = created;
  } else if (full_name && full_name.trim() && patient.full_name !== full_name.trim()) {
    const { data: updated } = await supabase
      .from('patients')
      .update({
        full_name: full_name.trim(),
        ...(preferred_language ? { preferred_language } : {}),
      })
      .eq('id', patient.id)
      .select()
      .single();
    if (updated) patient = updated;
  }

  await logAudit({
    business_id: bizId,
    actor_type: 'patient',
    actor_id: patient.id,
    action: 'OTP_VERIFIED',
    entity_type: 'patient',
    entity_id: patient.id,
    details: { phone },
  });

  const patient_token = signPatientToken(patient);
  return {
    patient_token,
    patient: {
      id: patient.id,
      full_name: patient.full_name,
      phone: patient.phone,
      preferred_language: patient.preferred_language,
    },
  };
}
