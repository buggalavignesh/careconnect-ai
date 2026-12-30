import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env.js';

export const supabase = isSupabaseConfigured()
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

export function getSupabaseClient() {
  if (!supabase) {
    const err = new Error('Database is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.');
    err.statusCode = 503;
    throw err;
  }
  return supabase;
}
