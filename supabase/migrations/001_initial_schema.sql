-- ============================================================================
-- RAVS TECH — Relational PostgreSQL & Supabase Schema Migration
-- Includes UUID PKs, FKs, indexes, timestamps, triggers & Row-Level Security
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Utility trigger for updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. executive_profiles
CREATE TABLE IF NOT EXISTS public.executive_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  initials TEXT NOT NULL,
  role_code TEXT NOT NULL CHECK (role_code IN ('CEO', 'CTO', 'CSMO', 'CEMO', 'CFOO')),
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  title_approval_pending BOOLEAN NOT NULL DEFAULT FALSE,
  dashboard_access BOOLEAN NOT NULL DEFAULT FALSE,
  responsibilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. user_roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  executive_id UUID REFERENCES public.executive_profiles(id) ON DELETE SET NULL,
  role TEXT NOT NULL CHECK (role IN ('CEO', 'CTO')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  mfa_enforced BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper RLS function: verifies authenticated CEO or CTO
CREATE OR REPLACE FUNCTION public.is_authorized_executive()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.is_active = TRUE
      AND ur.role IN ('CEO', 'CTO')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 3. clients
CREATE TABLE IF NOT EXISTS public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  organization TEXT NOT NULL DEFAULT '',
  retention_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_clients_email ON public.clients (LOWER(email));

-- 4. enquiries
CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id TEXT NOT NULL UNIQUE,
  tracking_token_hash TEXT NOT NULL,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  intent TEXT NOT NULL DEFAULT 'Start a New Project',
  category TEXT NOT NULL,
  project_title TEXT NOT NULL,
  description TEXT NOT NULL,
  estimated_budget_inr TEXT NOT NULL DEFAULT '',
  expected_deadline TEXT NOT NULL DEFAULT '',
  hardware_requirements TEXT NOT NULL DEFAULT '',
  software_requirements TEXT NOT NULL DEFAULT '',
  additional_info TEXT NOT NULL DEFAULT '',
  consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  stage TEXT NOT NULL DEFAULT 'New' CHECK (stage IN (
    'New','Reviewed','Contacted','Requirement Analysis','Quotation Sent',
    'Negotiation','Confirmed','In Progress','Testing','Ready for Delivery','Completed','Closed'
  )),
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low','Medium','High','Urgent')),
  assigned_executive_id UUID REFERENCES public.executive_profiles(id) ON DELETE SET NULL,
  follow_up_date DATE,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_enquiries_stage ON public.enquiries (stage);
CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON public.enquiries (created_at DESC);

-- 5. conversations
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id UUID NOT NULL UNIQUE REFERENCES public.enquiries(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open','Awaiting Client','Awaiting RAVS','Resolved')),
  unread_by_ceo INT NOT NULL DEFAULT 1,
  unread_by_cto INT NOT NULL DEFAULT 1,
  last_responded_by TEXT,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. messages
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  enquiry_id UUID NOT NULL REFERENCES public.enquiries(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('client','executive','system')),
  sender_id UUID,
  sender_name TEXT NOT NULL,
  sender_role TEXT,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages (conversation_id, created_at ASC);

-- 7. notification_jobs (Transactional Outbox)
CREATE TABLE IF NOT EXISTS public.notification_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id UUID NOT NULL REFERENCES public.enquiries(id) ON DELETE CASCADE,
  reference_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp_ceo','whatsapp_cto','email_company')),
  recipient_label TEXT NOT NULL,
  recipient_masked TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('meta_whatsapp_cloud','resend','gmail_smtp','gmail_oauth','local_test')),
  mode TEXT NOT NULL CHECK (mode IN ('local','integration','production')),
  state TEXT NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','submitted','sent','delivered','read','failed')),
  provider_message_id TEXT,
  attempt_count INT NOT NULL DEFAULT 0,
  max_attempts INT NOT NULL DEFAULT 5,
  last_error TEXT,
  payload_preview TEXT NOT NULL DEFAULT '',
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notification_jobs_state ON public.notification_jobs (state, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notification_jobs_provider_msg ON public.notification_jobs (provider_message_id);

-- 8. notification_attempts
CREATE TABLE IF NOT EXISTS public.notification_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.notification_jobs(id) ON DELETE CASCADE,
  attempt_number INT NOT NULL,
  provider TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('succeeded','failed','simulated')),
  http_status INT,
  response_summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notification_attempts_job ON public.notification_attempts (job_id, attempt_number DESC);

-- 9. quotations
CREATE TABLE IF NOT EXISTS public.quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_number TEXT NOT NULL UNIQUE,
  enquiry_id UUID NOT NULL REFERENCES public.enquiries(id) ON DELETE RESTRICT,
  tier TEXT NOT NULL CHECK (tier IN ('Basic','Advanced','Premium')),
  project_description TEXT NOT NULL DEFAULT '',
  subtotal_inr NUMERIC(14,2) NOT NULL DEFAULT 0,
  discount_inr NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_inr NUMERIC(14,2) NOT NULL DEFAULT 0,
  advance_inr NUMERIC(14,2) NOT NULL DEFAULT 0,
  remaining_inr NUMERIC(14,2) NOT NULL DEFAULT 0,
  milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  valid_until DATE NOT NULL,
  estimated_delivery_date DATE NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'Draft' CHECK (
    approval_status IN ('Draft','Pending Approval','Approved','Sent','Accepted','Rejected')
  ),
  approved_by TEXT,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. quotation_items
CREATE TABLE IF NOT EXISTS public.quotation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id UUID NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Component','Software','Hardware','Labour','Other')),
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit_price_inr NUMERIC(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. projects (Internal Executive Projects — separated from public_projects)
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_code TEXT NOT NULL UNIQUE,
  enquiry_id UUID REFERENCES public.enquiries(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  owner TEXT NOT NULL,
  team_members JSONB NOT NULL DEFAULT '[]'::jsonb,
  start_date DATE NOT NULL,
  delivery_date DATE NOT NULL,
  agreed_budget_inr NUMERIC(14,2) NOT NULL DEFAULT 0,
  actual_expenses_inr NUMERIC(14,2) NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'Unpaid' CHECK (
    payment_status IN ('Unpaid','Advance Received','Partially Paid','Paid')
  ),
  status TEXT NOT NULL DEFAULT 'Under Development' CHECK (
    status IN ('Concept','Research','Under Development','Prototype','Testing','Completed')
  ),
  procurement_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  testing_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  delivery_readiness BOOLEAN NOT NULL DEFAULT FALSE,
  risks JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. project_milestones
CREATE TABLE IF NOT EXISTS public.project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  weight INT NOT NULL CHECK (weight >= 0 AND weight <= 100),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  due_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. project_tasks
CREATE TABLE IF NOT EXISTS public.project_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  assignee TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Backlog' CHECK (status IN ('Backlog','In Progress','Review','Done')),
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low','Medium','High','Urgent')),
  due_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. expenses
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('Hardware','Software','Other')),
  description TEXT NOT NULL,
  amount_inr NUMERIC(14,2) NOT NULL CHECK (amount_inr >= 0),
  record_type TEXT NOT NULL CHECK (record_type IN ('Estimated','Recorded')),
  incurred_at DATE NOT NULL DEFAULT CURRENT_DATE,
  recorded_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  payment_type TEXT NOT NULL CHECK (payment_type IN ('Advance','Milestone','Final')),
  amount_inr NUMERIC(14,2) NOT NULL CHECK (amount_inr >= 0),
  status TEXT NOT NULL CHECK (status IN ('Expected','Received')),
  received_at TIMESTAMPTZ,
  recorded_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. public_projects (Explicitly published portfolio entries — separate from internal projects)
CREATE TABLE IF NOT EXISTS public.public_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  description TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  proposed_solution TEXT NOT NULL,
  technology_domains JSONB NOT NULL DEFAULT '[]'::jsonb,
  technology_stack JSONB NOT NULL DEFAULT '[]'::jsonb,
  architecture JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('Concept','Research','Under Development','Prototype','Testing','Completed')),
  publish_status TEXT NOT NULL DEFAULT 'draft' CHECK (publish_status IN ('draft','published','archived')),
  application_areas JSONB NOT NULL DEFAULT '[]'::jsonb,
  future_improvements JSONB NOT NULL DEFAULT '[]'::jsonb,
  disclaimer TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. services
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  detailed_explanation TEXT NOT NULL,
  offerings JSONB NOT NULL DEFAULT '[]'::jsonb,
  applications JSONB NOT NULL DEFAULT '[]'::jsonb,
  technologies JSONB NOT NULL DEFAULT '[]'::jsonb,
  disclaimer TEXT,
  publish_status TEXT NOT NULL DEFAULT 'draft' CHECK (publish_status IN ('draft','published','archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. internal_notes
CREATE TABLE IF NOT EXISTS public.internal_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id UUID NOT NULL REFERENCES public.enquiries(id) ON DELETE CASCADE,
  author_id UUID,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs (created_at DESC);

-- 20. company_settings
CREATE TABLE IF NOT EXISTS public.company_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key TEXT NOT NULL UNIQUE DEFAULT 'primary',
  company_name TEXT NOT NULL DEFAULT 'RAVS TECH',
  primary_tagline TEXT NOT NULL,
  secondary_tagline TEXT NOT NULL,
  philosophy TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  public_email TEXT NOT NULL,
  announcements JSONB NOT NULL DEFAULT '[]'::jsonb,
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Row-Level Security (RLS) Policies
-- Private business tables are strictly restricted to authenticated CEO / CTO.
-- Public portfolio & published services allow anonymous read of 'published' rows only.
-- ============================================================================
ALTER TABLE public.executive_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internal_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;

-- Public read policies (strictly published items)
CREATE POLICY "Public read published projects" ON public.public_projects
  FOR SELECT USING (publish_status = 'published');

CREATE POLICY "Public read published services" ON public.services
  FOR SELECT USING (publish_status = 'published');

CREATE POLICY "Public read company settings" ON public.company_settings
  FOR SELECT USING (TRUE);

CREATE POLICY "Public read executive profiles" ON public.executive_profiles
  FOR SELECT USING (TRUE);

-- Executive full-access policies across all private operational tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'executive_profiles','user_roles','clients','enquiries','conversations',
    'messages','notification_jobs','notification_attempts','quotations',
    'quotation_items','projects','project_milestones','project_tasks',
    'expenses','payments','public_projects','services','internal_notes',
    'audit_logs','company_settings'
  ]
  LOOP
    EXECUTE format(
      'CREATE POLICY "Executives manage %I" ON public.%I FOR ALL USING (public.is_authorized_executive()) WITH CHECK (public.is_authorized_executive());',
      tbl, tbl
    );
  END LOOP;
END $$;
