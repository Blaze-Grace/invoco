-- ============================================================================
-- InvoCo by ACROSS — Production PostgreSQL Schema (Supabase Free Tier)
-- ============================================================================
-- 11 Core Tables + Idempotent Reminder Log + Enums + Indexes + Triggers + Views + RLS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- ENUMS
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE client_status AS ENUM ('lead', 'onboarding', 'active', 'paused', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE project_status AS ENUM ('planning', 'active', 'in_review', 'completed', 'on_hold', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE milestone_status AS ENUM ('pending', 'in_progress', 'ready_for_review', 'approved', 'billed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE agreement_status AS ENUM ('draft', 'sent', 'signed', 'superseded', 'void');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE change_request_status AS ENUM ('draft', 'submitted', 'approved', 'rejected', 'billed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'changes_requested');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE invoice_status AS ENUM ('draft', 'sent', 'viewed', 'partially_paid', 'paid', 'overdue', 'void');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE discount_type AS ENUM ('percentage', 'fixed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('upi', 'bank_transfer', 'paypal', 'wise', 'stripe', 'crypto', 'cash', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('pending_verification', 'verified', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE document_category AS ENUM ('contract', 'deliverable', 'payment_proof', 'receipt', 'brief', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE reminder_stage AS ENUM ('T_MINUS_3', 'T_ZERO', 'T_PLUS_3', 'T_PLUS_7', 'T_PLUS_14');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 1. WORKSPACES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  brand_name TEXT NOT NULL DEFAULT 'ACROSS / Discord Studio',
  default_currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(default_currency) = 3),
  tax_label TEXT NOT NULL DEFAULT 'GST',
  default_tax_rate NUMERIC(6, 2) NOT NULL DEFAULT 0.00 CHECK (default_tax_rate >= 0 AND default_tax_rate <= 100),
  gst_number TEXT,
  invoice_prefix TEXT NOT NULL DEFAULT 'INV-',
  next_invoice_number INTEGER NOT NULL DEFAULT 1001 CHECK (next_invoice_number >= 1),
  bank_details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  payment_methods_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  discord_webhook_url TEXT,
  reminder_templates_json JSONB NOT NULL DEFAULT '{
    "T_MINUS_3": "Friendly heads-up: Invoice {{invoice_number}} for {{amount}} is due in 3 days ({{due_date}}).",
    "T_ZERO": "Invoice {{invoice_number}} for {{amount}} is due today ({{due_date}}).",
    "T_PLUS_3": "Reminder: Invoice {{invoice_number}} ({{amount}}) is 3 days past due.",
    "T_PLUS_7": "Second notice: Invoice {{invoice_number}} ({{amount}}) is 7 days overdue. Please share payment status.",
    "T_PLUS_14": "Urgent: Invoice {{invoice_number}} ({{amount}}) is 14 days overdue."
  }'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspaces_owner_id ON public.workspaces(owner_id);

-- ----------------------------------------------------------------------------
-- 2. CLIENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  phone TEXT,
  country TEXT NOT NULL DEFAULT 'US',
  billing_address_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  preferred_currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(preferred_currency) = 3),
  tax_number TEXT,
  status client_status NOT NULL DEFAULT 'active',
  portal_token_hash TEXT UNIQUE,
  portal_token_expires_at TIMESTAMPTZ,
  lifetime_value NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clients_workspace_id ON public.clients(workspace_id);
CREATE INDEX IF NOT EXISTS idx_clients_portal_token_hash ON public.clients(portal_token_hash);

-- ----------------------------------------------------------------------------
-- 3. PROJECTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  service_type TEXT NOT NULL DEFAULT 'discord_studio',
  billing_model TEXT NOT NULL DEFAULT 'milestone' CHECK (billing_model IN ('fixed', 'milestone', 'retainer', 'hourly')),
  budget NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(currency) = 3),
  status project_status NOT NULL DEFAULT 'active',
  start_date DATE,
  target_end_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_workspace_id ON public.projects(workspace_id);
CREATE INDEX IF NOT EXISTS idx_projects_client_id ON public.projects(client_id);

-- ----------------------------------------------------------------------------
-- 4. MILESTONES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(currency) = 3),
  status milestone_status NOT NULL DEFAULT 'pending',
  due_date DATE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_milestones_project_id ON public.milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_milestones_workspace_id ON public.milestones(workspace_id);

-- ----------------------------------------------------------------------------
-- 5. AGREEMENTS (with SHA-256 immutable snapshot hash on signing)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  scope_markdown TEXT NOT NULL,
  terms_markdown TEXT NOT NULL DEFAULT '',
  total_value NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (total_value >= 0),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(currency) = 3),
  status agreement_status NOT NULL DEFAULT 'draft',
  snapshot_hash TEXT,
  signed_by_name TEXT,
  signed_by_email TEXT,
  signed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agreements_project_id ON public.agreements(project_id);
CREATE INDEX IF NOT EXISTS idx_agreements_workspace_id ON public.agreements(workspace_id);

-- ----------------------------------------------------------------------------
-- 6. CHANGE REQUESTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.change_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  impact_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  impact_days INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(currency) = 3),
  status change_request_status NOT NULL DEFAULT 'draft',
  requested_by TEXT NOT NULL DEFAULT 'owner',
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_change_requests_project_id ON public.change_requests(project_id);

-- ----------------------------------------------------------------------------
-- 7. APPROVALS (Deliverable Sign-offs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  milestone_id UUID REFERENCES public.milestones(id) ON DELETE SET NULL,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  deliverable_url TEXT,
  notes TEXT,
  status approval_status NOT NULL DEFAULT 'pending',
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_approvals_project_id ON public.approvals(project_id);

-- ----------------------------------------------------------------------------
-- 8. INVOICES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  milestone_id UUID REFERENCES public.milestones(id) ON DELETE SET NULL,
  invoice_number TEXT NOT NULL,
  status invoice_status NOT NULL DEFAULT 'draft',
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(currency) = 3),
  base_currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(base_currency) = 3),
  fx_rate_to_base NUMERIC(14, 6) NOT NULL DEFAULT 1.000000 CHECK (fx_rate_to_base > 0),
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '14 days'),
  subtotal NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  discount_type discount_type,
  discount_value NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (discount_value >= 0),
  discount_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  tax_label TEXT NOT NULL DEFAULT 'Tax',
  tax_rate NUMERIC(6, 2) NOT NULL DEFAULT 0.00 CHECK (tax_rate >= 0 AND tax_rate <= 100),
  tax_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  amount_paid NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  balance_due NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  base_total_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  notes TEXT,
  terms TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, invoice_number)
);

CREATE INDEX IF NOT EXISTS idx_invoices_workspace_id ON public.invoices(workspace_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON public.invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status_due ON public.invoices(status, due_date);

-- ----------------------------------------------------------------------------
-- 9. INVOICE LINE ITEMS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoice_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  quantity NUMERIC(12, 2) NOT NULL DEFAULT 1.00 CHECK (quantity >= 0),
  unit_price NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (unit_price >= 0),
  tax_applicable BOOLEAN NOT NULL DEFAULT TRUE,
  line_total NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoice_line_items_invoice_id ON public.invoice_line_items(invoice_id);

-- ----------------------------------------------------------------------------
-- 10. DOCUMENTS (Private Storage Vault Metadata)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  size_bytes BIGINT NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  category document_category NOT NULL DEFAULT 'other',
  uploaded_by TEXT NOT NULL DEFAULT 'owner',
  visible_in_portal BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_workspace_id ON public.documents(workspace_id);
CREATE INDEX IF NOT EXISTS idx_documents_client_id ON public.documents(client_id);

-- ----------------------------------------------------------------------------
-- 11. PAYMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(currency) = 3),
  method payment_method NOT NULL DEFAULT 'bank_transfer',
  reference_number TEXT,
  proof_document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  status payment_status NOT NULL DEFAULT 'pending_verification',
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_workspace_id ON public.payments(workspace_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON public.payments(invoice_id);

-- ----------------------------------------------------------------------------
-- IDEMPOTENT REMINDER DISPATCH LOG
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reminder_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  stage reminder_stage NOT NULL,
  channel TEXT NOT NULL DEFAULT 'copy_text',
  recipient_email TEXT,
  message_preview TEXT,
  dispatched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (invoice_id, stage)
);

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'workspaces', 'clients', 'projects', 'milestones',
    'agreements', 'change_requests', 'approvals', 'invoices', 'payments'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();', t, t);
  END LOOP;
END $$;

-- Line item total calculation
CREATE OR REPLACE FUNCTION public.fn_calc_line_item_total()
RETURNS TRIGGER AS $$
BEGIN
  NEW.line_total := ROUND(NEW.quantity * NEW.unit_price, 2);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_calc_line_item_total ON public.invoice_line_items;
CREATE TRIGGER trg_calc_line_item_total
BEFORE INSERT OR UPDATE ON public.invoice_line_items
FOR EACH ROW EXECUTE FUNCTION public.fn_calc_line_item_total();

-- Recalculate invoice totals from line items & verified payments
CREATE OR REPLACE FUNCTION public.fn_recalc_invoice(p_invoice_id UUID)
RETURNS VOID AS $$
DECLARE
  v_subtotal NUMERIC(14, 2);
  v_taxable NUMERIC(14, 2);
  v_discount_type discount_type;
  v_discount_value NUMERIC(14, 2);
  v_discount_amount NUMERIC(14, 2) := 0.00;
  v_tax_rate NUMERIC(6, 2);
  v_tax_amount NUMERIC(14, 2) := 0.00;
  v_total NUMERIC(14, 2);
  v_paid NUMERIC(14, 2);
  v_balance NUMERIC(14, 2);
  v_fx NUMERIC(14, 6);
  v_status invoice_status;
BEGIN
  SELECT discount_type, discount_value, tax_rate, fx_rate_to_base, status
  INTO v_discount_type, v_discount_value, v_tax_rate, v_fx, v_status
  FROM public.invoices
  WHERE id = p_invoice_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT
    COALESCE(SUM(line_total), 0.00),
    COALESCE(SUM(CASE WHEN tax_applicable THEN line_total ELSE 0.00 END), 0.00)
  INTO v_subtotal, v_taxable
  FROM public.invoice_line_items
  WHERE invoice_id = p_invoice_id;

  IF v_discount_type = 'percentage' THEN
    v_discount_amount := ROUND(v_subtotal * (v_discount_value / 100.0), 2);
  ELSIF v_discount_type = 'fixed' THEN
    v_discount_amount := LEAST(v_discount_value, v_subtotal);
  END IF;

  IF v_subtotal > 0 THEN
    v_tax_amount := ROUND(
      GREATEST(v_taxable - (v_discount_amount * (v_taxable / v_subtotal)), 0) * (v_tax_rate / 100.0),
      2
    );
  END IF;

  v_total := ROUND(GREATEST(v_subtotal - v_discount_amount, 0) + v_tax_amount, 2);

  SELECT COALESCE(SUM(amount), 0.00)
  INTO v_paid
  FROM public.payments
  WHERE invoice_id = p_invoice_id AND status = 'verified';

  v_balance := GREATEST(ROUND(v_total - v_paid, 2), 0.00);

  IF v_status <> 'void' AND v_status <> 'draft' THEN
    IF v_balance = 0 AND v_total > 0 THEN
      v_status := 'paid';
    ELSIF v_paid > 0 AND v_balance > 0 THEN
      v_status := 'partially_paid';
    END IF;
  END IF;

  UPDATE public.invoices
  SET
    subtotal = v_subtotal,
    discount_amount = v_discount_amount,
    tax_amount = v_tax_amount,
    total_amount = v_total,
    amount_paid = v_paid,
    balance_due = v_balance,
    base_total_amount = ROUND(v_total * v_fx, 2),
    status = v_status,
    paid_at = CASE WHEN v_status = 'paid' AND paid_at IS NULL THEN NOW() ELSE paid_at END
  WHERE id = p_invoice_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.trg_fn_line_item_recalc()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.fn_recalc_invoice(OLD.invoice_id);
    RETURN OLD;
  ELSE
    PERFORM public.fn_recalc_invoice(NEW.invoice_id);
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_line_item_recalc ON public.invoice_line_items;
CREATE TRIGGER trg_line_item_recalc
AFTER INSERT OR UPDATE OR DELETE ON public.invoice_line_items
FOR EACH ROW EXECUTE FUNCTION public.trg_fn_line_item_recalc();

CREATE OR REPLACE FUNCTION public.trg_fn_payment_recalc()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.fn_recalc_invoice(OLD.invoice_id);
    RETURN OLD;
  ELSE
    PERFORM public.fn_recalc_invoice(NEW.invoice_id);
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_payment_recalc ON public.payments;
CREATE TRIGGER trg_payment_recalc
AFTER INSERT OR UPDATE OR DELETE ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.trg_fn_payment_recalc();

-- Update Client Lifetime Value (LTV) in base currency when invoices update
CREATE OR REPLACE FUNCTION public.trg_fn_update_client_ltv()
RETURNS TRIGGER AS $$
DECLARE
  v_client_id UUID;
BEGIN
  v_client_id := COALESCE(NEW.client_id, OLD.client_id);
  UPDATE public.clients
  SET lifetime_value = COALESCE((
    SELECT SUM(ROUND(amount_paid * fx_rate_to_base, 2))
    FROM public.invoices
    WHERE client_id = v_client_id AND status <> 'void'
  ), 0.00)
  WHERE id = v_client_id;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_client_ltv ON public.invoices;
CREATE TRIGGER trg_update_client_ltv
AFTER INSERT OR UPDATE OR DELETE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.trg_fn_update_client_ltv();

-- ============================================================================
-- ANALYTICS VIEWS
-- ============================================================================

CREATE OR REPLACE VIEW public.v_dashboard_summary AS
SELECT
  w.id AS workspace_id,
  w.default_currency AS base_currency,
  COALESCE(SUM(CASE WHEN i.status <> 'void' THEN ROUND(i.amount_paid * i.fx_rate_to_base, 2) ELSE 0 END), 0.00) AS collected_base,
  COALESCE(SUM(CASE WHEN i.status IN ('sent', 'viewed', 'partially_paid', 'overdue') THEN ROUND(i.balance_due * i.fx_rate_to_base, 2) ELSE 0 END), 0.00) AS outstanding_base,
  COALESCE(SUM(CASE WHEN i.status = 'overdue' OR (i.status IN ('sent', 'viewed', 'partially_paid') AND i.due_date < CURRENT_DATE) THEN ROUND(i.balance_due * i.fx_rate_to_base, 2) ELSE 0 END), 0.00) AS overdue_base,
  COUNT(i.id) FILTER (WHERE i.status = 'draft') AS draft_count,
  COUNT(i.id) FILTER (WHERE i.status IN ('sent', 'viewed', 'partially_paid', 'overdue')) AS open_invoice_count
FROM public.workspaces w
LEFT JOIN public.invoices i ON i.workspace_id = w.id
GROUP BY w.id, w.default_currency;

CREATE OR REPLACE VIEW public.v_invoice_aging_buckets AS
SELECT
  workspace_id,
  COALESCE(SUM(CASE WHEN due_date >= CURRENT_DATE THEN ROUND(balance_due * fx_rate_to_base, 2) ELSE 0 END), 0.00) AS current_due,
  COALESCE(SUM(CASE WHEN CURRENT_DATE - due_date BETWEEN 1 AND 15 THEN ROUND(balance_due * fx_rate_to_base, 2) ELSE 0 END), 0.00) AS days_1_15,
  COALESCE(SUM(CASE WHEN CURRENT_DATE - due_date BETWEEN 16 AND 30 THEN ROUND(balance_due * fx_rate_to_base, 2) ELSE 0 END), 0.00) AS days_16_30,
  COALESCE(SUM(CASE WHEN CURRENT_DATE - due_date BETWEEN 31 AND 60 THEN ROUND(balance_due * fx_rate_to_base, 2) ELSE 0 END), 0.00) AS days_31_60,
  COALESCE(SUM(CASE WHEN CURRENT_DATE - due_date > 60 THEN ROUND(balance_due * fx_rate_to_base, 2) ELSE 0 END), 0.00) AS days_60_plus
FROM public.invoices
WHERE status IN ('sent', 'viewed', 'partially_paid', 'overdue') AND balance_due > 0
GROUP BY workspace_id;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "workspaces_owner_all" ON public.workspaces;
CREATE POLICY "workspaces_owner_all" ON public.workspaces
  FOR ALL USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'clients', 'projects', 'milestones', 'agreements',
    'change_requests', 'approvals', 'invoices',
    'invoice_line_items', 'documents', 'payments', 'reminder_logs'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "%I_workspace_owner" ON public.%I;', t, t);
    EXECUTE format(
      'CREATE POLICY "%I_workspace_owner" ON public.%I FOR ALL USING (
        EXISTS (
          SELECT 1 FROM public.workspaces w
          WHERE w.id = %I.workspace_id AND w.owner_id = auth.uid()
        )
      ) WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.workspaces w
          WHERE w.id = %I.workspace_id AND w.owner_id = auth.uid()
        )
      );',
      t, t, t, t
    );
  END LOOP;
END $$;

-- ============================================================================
-- PRIVATE STORAGE BUCKET (invoco-documents)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('invoco-documents', 'invoco-documents', FALSE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "invoco_docs_owner_select" ON storage.objects;
CREATE POLICY "invoco_docs_owner_select" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'invoco-documents'
    AND auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "invoco_docs_owner_insert" ON storage.objects;
CREATE POLICY "invoco_docs_owner_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'invoco-documents'
    AND auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "invoco_docs_owner_delete" ON storage.objects;
CREATE POLICY "invoco_docs_owner_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'invoco-documents'
    AND auth.role() = 'authenticated'
  );

