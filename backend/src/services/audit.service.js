import { getSupabaseClient } from '../config/supabase.js';

export async function logAudit({
  business_id,
  actor_type,
  actor_id = null,
  action,
  entity_type,
  entity_id = null,
  details = {},
}) {
  try {
    const supabase = getSupabaseClient();
    await supabase.from('audit_logs').insert({
      business_id,
      actor_type,
      actor_id,
      action,
      entity_type,
      entity_id: entity_id ? String(entity_id) : null,
      details,
    });
  } catch (err) {
    // Audit logging should not crash a successful request, just report server-side
    console.error('[AuditLogError]', err.message);
  }
}
