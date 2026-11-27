-- ============================================================================
-- RAVS TECH — Additive Migration 002: Administration Portal, RBAC & Leadership Sync
-- Strictly backward-compatible and additive. Never drops tables or columns.
-- ============================================================================

-- 1. Extend executive_profiles with additive leadership metadata & visibility controls
ALTER TABLE public.executive_profiles
  ADD COLUMN IF NOT EXISTS biography TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS technical_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS profile_photo_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS display_order INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS show_on_public_leadership BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS show_in_solar_system BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

-- Allow dynamic executive role codes beyond the original 5 when new co-founders are added
ALTER TABLE public.executive_profiles
  DROP CONSTRAINT IF EXISTS executive_profiles_role_code_check;

-- 2. Create admin_users table for RBAC administration & co-founder user accounts
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  executive_designation TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('SUPER_ADMIN', 'CO_FOUNDER', 'VIEWER')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'DELETED')),
  executive_profile_id UUID REFERENCES public.executive_profiles(id) ON DELETE SET NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  temp_password_expires_at TIMESTAMPTZ,
  session_version INT NOT NULL DEFAULT 1,
  permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_admin_users_username ON public.admin_users (LOWER(username));
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON public.admin_users (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_admin_users_status ON public.admin_users (status);

-- 3. Extend enquiries stage check constraint additively (preserves all 12 existing stages)
ALTER TABLE public.enquiries
  DROP CONSTRAINT IF EXISTS enquiries_stage_check;

ALTER TABLE public.enquiries
  ADD CONSTRAINT enquiries_stage_check CHECK (stage IN (
    'New','Reviewed','Contacted','Under Discussion','Requirement Analysis',
    'Quotation Sent','Negotiation','Confirmed','In Progress','Testing',
    'Ready for Delivery','Resolved','Completed','Closed','Archived'
  ));

-- 4. Extend audit_logs with result status column
ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS result TEXT NOT NULL DEFAULT 'SUCCESS';

-- 5. Enable Row-Level Security on admin_users (strictly protected)
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'admin_users'
      AND policyname = 'Executives manage admin_users'
  ) THEN
    CREATE POLICY "Executives manage admin_users"
      ON public.admin_users
      FOR ALL
      USING (public.is_authorized_executive())
      WITH CHECK (public.is_authorized_executive());
  END IF;
END $$;
