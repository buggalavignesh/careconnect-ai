-- CareConnect AI - Hardened Database Schema for CarePlus Multispeciality Hospital
-- Run this script in Supabase SQL Editor.
-- Designed for Supabase Auth (Email/Password + Google OAuth) for staff/admin
-- and backend-only DB access via SUPABASE_SERVICE_ROLE_KEY.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper function to keep updated_at current (fixed search_path)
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

-- Helper function to make audit_logs append-only (fixed search_path)
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and cannot be modified or deleted';
END;
$$;

-- 1. businesses
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  phone TEXT,
  email TEXT,
  address TEXT,
  city TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  emergency_number TEXT NOT NULL DEFAULT '108 / 112',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. users (staff & admin authorization directory linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT, -- Nullable when managed by Supabase Auth / Google OAuth
  role TEXT NOT NULL CHECK (role IN ('staff', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, business_id)
);

-- Case-insensitive email uniqueness at DB level
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower
  ON public.users (LOWER(email));

-- 3. departments
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL,
  floor TEXT,
  extension TEXT,
  icon TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (business_id, slug),
  UNIQUE (id, business_id)
);

-- 4. doctors
CREATE TABLE IF NOT EXISTS public.doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  department_id UUID NOT NULL,
  full_name TEXT NOT NULL,
  specialization TEXT NOT NULL,
  qualification TEXT NOT NULL,
  experience_years INTEGER NOT NULL CHECK (experience_years >= 0),
  consultation_fee NUMERIC(10, 2) NOT NULL CHECK (consultation_fee >= 0),
  languages TEXT[] NOT NULL DEFAULT ARRAY['English'],
  bio TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, business_id),
  FOREIGN KEY (department_id, business_id)
    REFERENCES public.departments(id, business_id) ON DELETE RESTRICT
);

-- 5. doctor_availability (weekly schedule templates)
CREATE TABLE IF NOT EXISTS public.doctor_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  doctor_id UUID NOT NULL,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday..6=Saturday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  slot_duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (slot_duration_minutes IN (15, 20, 30, 45, 60)),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time),
  FOREIGN KEY (doctor_id, business_id)
    REFERENCES public.doctors(id, business_id) ON DELETE CASCADE
);

-- 6. appointment_slots (concrete date/time slots in Asia/Kolkata)
CREATE TABLE IF NOT EXISTS public.appointment_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  doctor_id UUID NOT NULL,
  slot_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (doctor_id, slot_date, start_time),
  UNIQUE (id, doctor_id, business_id),
  CHECK (end_time > start_time),
  FOREIGN KEY (doctor_id, business_id)
    REFERENCES public.doctors(id, business_id) ON DELETE CASCADE
);

-- 7. patients
CREATE TABLE IF NOT EXISTS public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'te', 'hi')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (business_id, phone),
  UNIQUE (id, business_id)
);

-- 8. appointments
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  booking_ref TEXT NOT NULL UNIQUE,
  patient_id UUID NOT NULL,
  department_id UUID NOT NULL,
  doctor_id UUID NOT NULL,
  slot_id UUID NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'Booked' CHECK (status IN ('Booked', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled')),
  source TEXT NOT NULL DEFAULT 'website' CHECK (source IN ('website', 'ai_chat', 'staff')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, business_id),
  FOREIGN KEY (patient_id, business_id)
    REFERENCES public.patients(id, business_id) ON DELETE RESTRICT,
  FOREIGN KEY (department_id, business_id)
    REFERENCES public.departments(id, business_id) ON DELETE RESTRICT,
  FOREIGN KEY (doctor_id, business_id)
    REFERENCES public.doctors(id, business_id) ON DELETE RESTRICT,
  FOREIGN KEY (slot_id, doctor_id, business_id)
    REFERENCES public.appointment_slots(id, doctor_id, business_id) ON DELETE RESTRICT
);

-- Partial unique index: a slot can have ONLY ONE active appointment
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_appointment_per_slot
  ON public.appointments (slot_id)
  WHERE status IN ('Booked', 'Confirmed', 'Rescheduled');

-- 9. otp_codes
CREATE TABLE IF NOT EXISTS public.otp_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  phone TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5 CHECK (max_attempts BETWEEN 1 AND 10),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (attempts >= 0 AND attempts <= max_attempts),
  CHECK (expires_at > created_at)
);

-- 10. conversations
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  patient_id UUID,
  session_key TEXT NOT NULL UNIQUE,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te', 'hi')),
  status TEXT NOT NULL DEFAULT 'ai_active' CHECK (status IN ('ai_active', 'handover_requested', 'staff_active', 'resolved', 'closed')),
  summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, business_id),
  FOREIGN KEY (patient_id, business_id)
    REFERENCES public.patients(id, business_id) ON DELETE SET NULL (patient_id)
);

-- 11. messages
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  conversation_id UUID NOT NULL,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('patient', 'ai', 'staff', 'system')),
  sender_user_id UUID,
  content TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te', 'hi')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (conversation_id, business_id)
    REFERENCES public.conversations(id, business_id) ON DELETE CASCADE,
  FOREIGN KEY (sender_user_id, business_id)
    REFERENCES public.users(id, business_id) ON DELETE SET NULL (sender_user_id)
);

-- 12. knowledge_base
CREATE TABLE IF NOT EXISTS public.knowledge_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  category TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. complaints
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  complaint_ref TEXT NOT NULL UNIQUE,
  patient_id UUID NOT NULL,
  department_id UUID,
  conversation_id UUID,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  frustration_level TEXT NOT NULL DEFAULT 'Moderate' CHECK (frustration_level IN ('Low', 'Moderate', 'High')),
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, business_id),
  FOREIGN KEY (patient_id, business_id)
    REFERENCES public.patients(id, business_id) ON DELETE RESTRICT,
  FOREIGN KEY (department_id, business_id)
    REFERENCES public.departments(id, business_id) ON DELETE SET NULL (department_id),
  FOREIGN KEY (conversation_id, business_id)
    REFERENCES public.conversations(id, business_id) ON DELETE SET NULL (conversation_id)
);

-- 14. complaint_updates
CREATE TABLE IF NOT EXISTS public.complaint_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  complaint_id UUID NOT NULL,
  updated_by_user_id UUID,
  previous_status TEXT,
  new_status TEXT NOT NULL CHECK (new_status IN ('Open', 'In Progress', 'Resolved')),
  note TEXT NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (complaint_id, business_id)
    REFERENCES public.complaints(id, business_id) ON DELETE CASCADE,
  FOREIGN KEY (updated_by_user_id, business_id)
    REFERENCES public.users(id, business_id) ON DELETE SET NULL (updated_by_user_id)
);

-- 15. feedback
CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  patient_id UUID,
  appointment_id UUID,
  conversation_id UUID,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (patient_id, business_id)
    REFERENCES public.patients(id, business_id) ON DELETE SET NULL (patient_id),
  FOREIGN KEY (appointment_id, business_id)
    REFERENCES public.appointments(id, business_id) ON DELETE SET NULL (appointment_id),
  FOREIGN KEY (conversation_id, business_id)
    REFERENCES public.conversations(id, business_id) ON DELETE SET NULL (conversation_id)
);

-- 16. handover_requests
CREATE TABLE IF NOT EXISTS public.handover_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  conversation_id UUID NOT NULL,
  patient_id UUID,
  assigned_staff_id UUID,
  reason TEXT NOT NULL,
  ai_summary TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Resolved')),
  accepted_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (conversation_id, business_id)
    REFERENCES public.conversations(id, business_id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id, business_id)
    REFERENCES public.patients(id, business_id) ON DELETE SET NULL (patient_id),
  FOREIGN KEY (assigned_staff_id, business_id)
    REFERENCES public.users(id, business_id) ON DELETE SET NULL (assigned_staff_id)
);

-- 17. audit_logs (append-only)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('staff', 'admin', 'ai', 'patient', 'system')),
  actor_id UUID,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for queries and foreign keys
CREATE INDEX IF NOT EXISTS idx_users_business_id ON public.users(business_id);
CREATE INDEX IF NOT EXISTS idx_users_auth_user_id ON public.users(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_departments_business_id ON public.departments(business_id);
CREATE INDEX IF NOT EXISTS idx_doctors_business_dept ON public.doctors(business_id, department_id);
CREATE INDEX IF NOT EXISTS idx_doctor_availability_business ON public.doctor_availability(business_id);
CREATE INDEX IF NOT EXISTS idx_doctor_availability_doctor ON public.doctor_availability(doctor_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_slots_business ON public.appointment_slots(business_id);
CREATE INDEX IF NOT EXISTS idx_slots_doctor_date ON public.appointment_slots(doctor_id, slot_date, is_available);
CREATE INDEX IF NOT EXISTS idx_patients_business_phone ON public.patients(business_id, phone);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON public.appointments(patient_id, status);
CREATE INDEX IF NOT EXISTS idx_appointments_department ON public.appointments(department_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON public.appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_slot ON public.appointments(slot_id);
CREATE INDEX IF NOT EXISTS idx_appointments_business_date ON public.appointments(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_phone_expires ON public.otp_codes(business_id, phone, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_business_status ON public.conversations(business_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_patient ON public.conversations(patient_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_sender_user ON public.messages(sender_user_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_base_business ON public.knowledge_base(business_id, category, is_active);
CREATE INDEX IF NOT EXISTS idx_complaints_business_status ON public.complaints(business_id, status, priority);
CREATE INDEX IF NOT EXISTS idx_complaints_patient ON public.complaints(patient_id);
CREATE INDEX IF NOT EXISTS idx_complaints_department ON public.complaints(department_id);
CREATE INDEX IF NOT EXISTS idx_complaints_conversation ON public.complaints(conversation_id);
CREATE INDEX IF NOT EXISTS idx_complaint_updates_complaint ON public.complaint_updates(complaint_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_complaint_updates_user ON public.complaint_updates(updated_by_user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_business_created ON public.feedback(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_patient ON public.feedback(patient_id);
CREATE INDEX IF NOT EXISTS idx_feedback_appointment ON public.feedback(appointment_id);
CREATE INDEX IF NOT EXISTS idx_feedback_conversation ON public.feedback(conversation_id);
CREATE INDEX IF NOT EXISTS idx_handover_business_status ON public.handover_requests(business_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_handover_conversation ON public.handover_requests(conversation_id);
CREATE INDEX IF NOT EXISTS idx_handover_patient ON public.handover_requests(patient_id);
CREATE INDEX IF NOT EXISTS idx_handover_staff ON public.handover_requests(assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_business_created ON public.audit_logs(business_id, created_at DESC);

-- Triggers for updated_at
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'businesses', 'users', 'departments', 'doctors', 'doctor_availability',
    'appointment_slots', 'patients', 'appointments', 'conversations',
    'knowledge_base', 'complaints', 'handover_requests'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Trigger to keep audit_logs append-only
DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- Atomic PostgreSQL function for rescheduling an appointment
-- Releases the old slot ONLY if securing the new slot succeeds.
-- Uses fixed search_path, checks doctor is active, and locks slots in id order.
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
  -- Lock existing active appointment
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

  -- Verify doctor is still active
  IF NOT EXISTS (
    SELECT 1 FROM public.doctors
    WHERE id = v_appt.doctor_id
      AND business_id = p_business_id
      AND is_active = TRUE
  ) THEN
    RAISE EXCEPTION 'Assigned doctor is no longer active';
  END IF;

  v_old_slot_id := v_appt.slot_id;

  -- Lock both slots in deterministic UUID order to prevent deadlocks
  PERFORM 1
  FROM public.appointment_slots
  WHERE id IN (v_old_slot_id, p_new_slot_id)
    AND business_id = p_business_id
  ORDER BY id ASC
  FOR UPDATE;

  -- Verify new slot belongs to the same doctor & business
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

  -- Reserve new slot first
  UPDATE public.appointment_slots
  SET is_available = FALSE
  WHERE id = p_new_slot_id;

  -- Move appointment to new slot
  UPDATE public.appointments
  SET slot_id = p_new_slot_id,
      status = 'Rescheduled'
  WHERE id = p_appointment_id
  RETURNING * INTO v_appt;

  -- Release old slot only after update succeeded
  UPDATE public.appointment_slots
  SET is_available = TRUE
  WHERE id = v_old_slot_id;

  RETURN v_appt;
END;
$$;

-- Enable Row Level Security (RLS) on ALL tables with NO public access
-- Backend uses SUPABASE_SERVICE_ROLE_KEY which bypasses RLS safely on the server.
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'businesses', 'users', 'departments', 'doctors', 'doctor_availability',
    'appointment_slots', 'patients', 'appointments', 'otp_codes',
    'conversations', 'messages', 'knowledge_base', 'complaints',
    'complaint_updates', 'feedback', 'handover_requests', 'audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;

-- Defense in depth: revoke direct Data API access from PUBLIC, anon, and authenticated
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;

-- Restrict RPC execute permissions to service_role only
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_audit_log_mutation() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.reschedule_appointment(UUID, UUID, UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reschedule_appointment(UUID, UUID, UUID, UUID) TO service_role;
