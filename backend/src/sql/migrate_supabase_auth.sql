-- Upgrade script for existing CareConnect AI database (safe to run multiple times)
-- Run this in Supabase SQL Editor for https://ylwphoundjvfgvqdeeuw.supabase.co

-- 1. Link public.users to Supabase Auth (auth.users)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.users
  ALTER COLUMN password_hash DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_users_auth_user_id ON public.users(auth_user_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower ON public.users (LOWER(email));

-- 2. Harden helper functions with fixed search_path
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and cannot be modified or deleted';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- 3. Harden otp_codes constraints
DO $$
BEGIN
  ALTER TABLE public.otp_codes
    ADD CONSTRAINT chk_otp_max_attempts CHECK (max_attempts BETWEEN 1 AND 10);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.otp_codes
    ADD CONSTRAINT chk_otp_attempts_range CHECK (attempts >= 0 AND attempts <= max_attempts);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.otp_codes
    ADD CONSTRAINT chk_otp_expiry_after_create CHECK (expires_at > created_at);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 4. Missing foreign key indexes
CREATE INDEX IF NOT EXISTS idx_doctor_availability_business ON public.doctor_availability(business_id);
CREATE INDEX IF NOT EXISTS idx_slots_business ON public.appointment_slots(business_id);
CREATE INDEX IF NOT EXISTS idx_appointments_department ON public.appointments(department_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON public.appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_slot ON public.appointments(slot_id);
CREATE INDEX IF NOT EXISTS idx_conversations_patient ON public.conversations(patient_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_user ON public.messages(sender_user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_patient ON public.complaints(patient_id);
CREATE INDEX IF NOT EXISTS idx_complaints_department ON public.complaints(department_id);
CREATE INDEX IF NOT EXISTS idx_complaints_conversation ON public.complaints(conversation_id);
CREATE INDEX IF NOT EXISTS idx_complaint_updates_user ON public.complaint_updates(updated_by_user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_patient ON public.feedback(patient_id);
CREATE INDEX IF NOT EXISTS idx_feedback_appointment ON public.feedback(appointment_id);
CREATE INDEX IF NOT EXISTS idx_feedback_conversation ON public.feedback(conversation_id);
CREATE INDEX IF NOT EXISTS idx_handover_conversation ON public.handover_requests(conversation_id);
CREATE INDEX IF NOT EXISTS idx_handover_patient ON public.handover_requests(patient_id);
CREATE INDEX IF NOT EXISTS idx_handover_staff ON public.handover_requests(assigned_staff_id);

-- 5. Harden reschedule_appointment with fixed search_path, active doctor check, and ordered locks
CREATE OR REPLACE FUNCTION public.reschedule_appointment(
  p_appointment_id UUID,
  p_patient_id UUID,
  p_new_slot_id UUID,
  p_business_id UUID
)
RETURNS public.appointments
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_appt public.appointments%ROWTYPE;
  v_new_slot public.appointment_slots%ROWTYPE;
  v_old_slot_id UUID;
BEGIN
  SELECT * INTO v_appt
  FROM public.appointments
  WHERE id = p_appointment_id
    AND patient_id = p_patient_id
    AND business_id = p_business_id
    AND status IN ('Booked', 'Confirmed', 'Rescheduled')
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active appointment not found for this patient';
  END IF;

  IF v_appt.slot_id = p_new_slot_id THEN
    RAISE EXCEPTION 'New slot must be different from the current slot';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.doctors
    WHERE id = v_appt.doctor_id
      AND business_id = p_business_id
      AND is_active = TRUE
  ) THEN
    RAISE EXCEPTION 'Assigned doctor is no longer active';
  END IF;

  v_old_slot_id := v_appt.slot_id;

  PERFORM 1
  FROM public.appointment_slots
  WHERE id IN (v_old_slot_id, p_new_slot_id)
    AND business_id = p_business_id
  ORDER BY id ASC
  FOR UPDATE;

  SELECT * INTO v_new_slot
  FROM public.appointment_slots
  WHERE id = p_new_slot_id
    AND business_id = p_business_id
    AND doctor_id = v_appt.doctor_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected slot not found for this doctor';
  END IF;

  IF NOT v_new_slot.is_available THEN
    RAISE EXCEPTION 'Selected slot is already booked';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.appointments
    WHERE slot_id = p_new_slot_id
      AND status IN ('Booked', 'Confirmed', 'Rescheduled')
  ) THEN
    RAISE EXCEPTION 'Selected slot is already occupied';
  END IF;

  IF (v_new_slot.slot_date + v_new_slot.start_time) <= (NOW() AT TIME ZONE 'Asia/Kolkata') THEN
    RAISE EXCEPTION 'Cannot reschedule to a past slot';
  END IF;

  UPDATE public.appointment_slots
  SET is_available = FALSE
  WHERE id = p_new_slot_id;

  UPDATE public.appointments
  SET slot_id = p_new_slot_id,
      status = 'Rescheduled'
  WHERE id = p_appointment_id
  RETURNING * INTO v_appt;

  UPDATE public.appointment_slots
  SET is_available = TRUE
  WHERE id = v_old_slot_id;

  RETURN v_appt;
END;
$$;

-- 6. Revoke direct Data API access & RPC execute permissions from public roles
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_audit_log_mutation() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.reschedule_appointment(UUID, UUID, UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reschedule_appointment(UUID, UUID, UUID, UUID) TO service_role;
