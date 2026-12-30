import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getSupabaseClient } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';

export function signStaffToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      business_id: user.business_id,
      type: 'staff',
    },
    env.JWT_SECRET,
    { expiresIn: '12h' }
  );
}

export function signPatientToken(patient) {
  return jwt.sign(
    {
      sub: patient.id,
      phone: patient.phone,
      full_name: patient.full_name,
      business_id: patient.business_id,
      type: 'patient',
    },
    env.JWT_SECRET,
    { expiresIn: '2h' }
  );
}

async function verifyStaffToken(token) {
  const payload = jwt.verify(token, env.JWT_SECRET);
  if (payload.type !== 'staff' || !payload.sub || !payload.business_id || !payload.role) {
    throw new AppError('Invalid token', 401, 'UNAUTHORIZED');
  }

  const supabase = getSupabaseClient();
  const { data: user, error } = await supabase
    .from('users')
    .select('id, business_id, full_name, email, role, is_active')
    .eq('id', payload.sub)
    .eq('business_id', payload.business_id)
    .maybeSingle();

  if (error) throw new AppError('Authentication failed', 500);
  if (!user || !user.is_active) {
    throw new AppError('Account is invalid or deactivated', 401, 'UNAUTHORIZED');
  }

  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    business_id: user.business_id,
  };
}

export async function verifyPatientJwt(token) {
  const payload = jwt.verify(token, env.JWT_SECRET);
  if (payload.type !== 'patient' || !payload.sub || !payload.business_id || !payload.phone) {
    throw new AppError('Invalid patient verification token', 401, 'UNAUTHORIZED');
  }

  const supabase = getSupabaseClient();
  const { data: patient, error } = await supabase
    .from('patients')
    .select('id, business_id, full_name, phone, preferred_language')
    .eq('id', payload.sub)
    .eq('business_id', payload.business_id)
    .eq('phone', payload.phone)
    .maybeSingle();

  if (error) throw new AppError('Failed to verify patient session', 500);
  if (!patient) throw new AppError('Patient session not found', 401, 'UNAUTHORIZED');

  return patient;
}

export async function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }

  try {
    req.user = await verifyStaffToken(token);
    return next();
  } catch (err) {
    if (err.statusCode) return next(err);
    return next(new AppError('Invalid or expired token', 401, 'UNAUTHORIZED'));
  }
}

export async function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return next();
  const token = authHeader.slice(7).trim();
  if (!token) return next();

  try {
    req.user = await verifyStaffToken(token);
  } catch {
    // Public routes continue unauthenticated if token is invalid/expired
  }
  return next();
}

export async function requirePatientAuth(req, _res, next) {
  const headerToken = req.headers['x-patient-token'];
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = (typeof headerToken === 'string' && headerToken.trim()) || bearerToken;

  if (!token) {
    return next(new AppError('Phone verification required. Please verify your OTP first.', 401, 'OTP_REQUIRED'));
  }

  try {
    req.patient = await verifyPatientJwt(token);
    return next();
  } catch (err) {
    if (err.statusCode) return next(err);
    return next(new AppError('Verification expired. Please verify your phone with a new OTP.', 401, 'OTP_EXPIRED'));
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN'));
    }
    return next();
  };
}
