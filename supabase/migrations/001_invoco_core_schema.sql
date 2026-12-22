-- ============================================================================
-- INVOCO CORE SCHEMA — Production Migration 001
-- Full-Scale B2B Agency Management, Invoicing & Client Portal SaaS
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- CUSTOM ENUM TYPES
-- ============================================================================

CREATE TYPE currency_code AS ENUM ('USD', 'INR', 'EUR', 'GBP', 'AUD', 'CAD');

CREATE TYPE client_status AS ENUM (
  'lead', 'onboarding', 'active', 'paused', 'churned'
);

CREATE TYPE proposal_status AS ENUM (
  'draft', 'sent', 'viewed', 'accepted', 'declined'
);

CREATE TYPE project_service_category AS ENUM (
  'b2b_growth', 'landing_page_audit', 'ugc_creative', 'web_dev',
  'brand_strategy', 'social_media', 'seo', 'custom_retainer'
);

CREATE TYPE billing_type AS ENUM (
  'one_time', 'retainer', 'milestone'
);

CREATE TYPE project_status AS ENUM (
  'planning', 'in_progress', 'in_review', 'completed', 'on_hold', 'cancelled'
);

CREATE TYPE deliverable_status AS ENUM (
  'todo', 'in_progress', 'client_review', 'approved', 'revision_requested'
);

CREATE TYPE billing_unit AS ENUM (
  'flat', 'hourly', 'per_asset', 'monthly', 'per_word', 'per_session'
);

CREATE TYPE invoice_status AS ENUM (
  'draft', 'sent', 'viewed', 'partially_paid', 'paid', 'overdue', 'void', 'refunded'
);

CREATE TYPE recurring_interval AS ENUM (
  'weekly', 'monthly', 'quarterly', 'yearly'
);

CREATE TYPE discount_type AS ENUM (
  'percentage', 'fixed'
);

CREATE TYPE payment_method AS ENUM (
  'wire_transfer', 'stripe', 'razorpay', 'wise', 'paypal', 'upi', 'crypto', 'manual', 'check'
);

CREATE TYPE expense_category AS ENUM (
  'software_saas', 'contractors', 'ad_spend', 'hardware', 'travel',
  'office', 'professional_services', 'misc'
);

CREATE TYPE audit_entity_type AS ENUM (
  'invoice', 'client', 'project', 'proposal', 'deliverable', 'payment', 'expense'
);

CREATE TYPE audit_action AS ENUM (
  'created', 'updated', 'deleted', 'sent', 'viewed_by_client',
  'payment_recorded', 'deliverable_approved', 'deliverable_revision_requested',
  'status_changed', 'converted_to_project', 'invoice_generated'
);

-- ============================================================================
-- TABLE 1: WORKSPACES / AGENCY PROFILES
-- ============================================================================

CREATE TABLE workspaces (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL,  -- references auth.users(id)
  agency_name     TEXT NOT NULL,
  brand_logo_url  TEXT,
  default_currency currency_code NOT NULL DEFAULT 'USD',
  tax_id_label    TEXT DEFAULT 'EIN',  -- GSTIN, EIN, VAT, ABN, etc.
  tax_id_value    TEXT,
  default_tax_rate NUMERIC(5,2) DEFAULT 0.00,
  bank_details_json JSONB DEFAULT '{}',
  payment_links_json JSONB DEFAULT '{}',
  -- e.g. {"stripe": "https://...", "razorpay": "https://...", "wise": "...", "paypal": "...", "upi": "upi://..."}
  invoice_prefix  TEXT NOT NULL DEFAULT 'INV-',
  next_invoice_number INTEGER NOT NULL DEFAULT 1,
  fiscal_year_start INTEGER DEFAULT 1,  -- month number (1=Jan, 4=Apr for India)
  address_json    JSONB DEFAULT '{}',
  website         TEXT,
  phone           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_workspaces_owner ON workspaces(owner_id);

-- ============================================================================
-- TABLE 2: CLIENTS
-- ============================================================================

CREATE TABLE clients (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id        UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  company_name        TEXT NOT NULL,
  contact_name        TEXT,
  contact_email       TEXT,
  phone               TEXT,
  country             TEXT DEFAULT 'US',
  billing_address_json JSONB DEFAULT '{}',
  preferred_currency  currency_code DEFAULT 'USD',
  tax_number          TEXT,  -- client's GSTIN/VAT/EIN for invoicing
  status              client_status NOT NULL DEFAULT 'lead',
  portal_access_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  lifetime_value      NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  notes               TEXT,
  tags                TEXT[] DEFAULT '{}',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_workspace ON clients(workspace_id);
CREATE INDEX idx_clients_status ON clients(workspace_id, status);
CREATE INDEX idx_clients_portal_token ON clients(portal_access_token);
CREATE INDEX idx_clients_email ON clients(workspace_id, contact_email);

-- ============================================================================
-- TABLE 3: PROPOSALS & CONTRACTS
-- ============================================================================

CREATE TABLE proposals_and_contracts (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id      UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  client_id         UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  scope_of_work_markdown TEXT,
  deliverables_json JSONB DEFAULT '[]',
  -- e.g. [{"title": "Homepage Redesign", "description": "...", "due_days": 14}]
  pricing_breakdown_json JSONB DEFAULT '[]',
  -- e.g. [{"item": "Design", "quantity": 1, "unit_price": 5000, "total": 5000}]
  total_amount      NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  currency          currency_code NOT NULL DEFAULT 'USD',
  status            proposal_status NOT NULL DEFAULT 'draft',
  valid_until       DATE,
  signed_by_name    TEXT,
  signed_at         TIMESTAMPTZ,
  signature_ip      TEXT,
  auto_convert_to_project BOOLEAN DEFAULT TRUE,
  auto_generate_deposit_invoice BOOLEAN DEFAULT TRUE,
  deposit_percentage NUMERIC(5,2) DEFAULT 50.00,
  public_share_hash TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_proposals_workspace ON proposals_and_contracts(workspace_id);
CREATE INDEX idx_proposals_client ON proposals_and_contracts(client_id);
CREATE INDEX idx_proposals_status ON proposals_and_contracts(workspace_id, status);
CREATE INDEX idx_proposals_share_hash ON proposals_and_contracts(public_share_hash);

-- ============================================================================
-- TABLE 4: PROJECTS
-- ============================================================================

CREATE TABLE projects (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id        UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  proposal_id         UUID REFERENCES proposals_and_contracts(id) ON DELETE SET NULL,
  name                TEXT NOT NULL,
  description         TEXT,
  service_category    project_service_category DEFAULT 'custom_retainer',
  billing_type        billing_type NOT NULL DEFAULT 'one_time',
  budget              NUMERIC(14,2),
  currency            currency_code NOT NULL DEFAULT 'USD',
  status              project_status NOT NULL DEFAULT 'planning',
  start_date          DATE,
  deadline            DATE,
  completion_percentage INTEGER DEFAULT 0 CHECK (completion_percentage >= 0 AND completion_percentage <= 100),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_projects_workspace ON projects(workspace_id);
CREATE INDEX idx_projects_client ON projects(client_id);
CREATE INDEX idx_projects_status ON projects(workspace_id, status);
CREATE INDEX idx_projects_proposal ON projects(proposal_id);

-- ============================================================================
-- TABLE 5: PROJECT DELIVERABLES (Milestones & Tasks)
-- ============================================================================

CREATE TABLE project_deliverables (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id        UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  description       TEXT,
  status            deliverable_status NOT NULL DEFAULT 'todo',
  proof_url         TEXT,  -- Figma, Loom, Drive, staging link
  proof_type        TEXT,  -- 'figma', 'loom', 'drive', 'url', 'upload'
  revision_count    INTEGER NOT NULL DEFAULT 0,
  max_revisions     INTEGER DEFAULT 3,
  due_date          DATE,
  linked_invoice_id UUID,  -- populated later via FK to invoices
  sort_order        INTEGER DEFAULT 0,
  approved_at       TIMESTAMPTZ,
  approved_by       TEXT,  -- client name from portal
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_deliverables_project ON project_deliverables(project_id);
CREATE INDEX idx_deliverables_status ON project_deliverables(project_id, status);

-- ============================================================================
-- TABLE 6: SERVICE CATALOG
-- ============================================================================

CREATE TABLE service_catalog (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id      UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  item_name         TEXT NOT NULL,
  description       TEXT,
  default_unit_price NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  currency          currency_code DEFAULT 'USD',
  billing_unit      billing_unit NOT NULL DEFAULT 'flat',
  is_active         BOOLEAN DEFAULT TRUE,
  sort_order        INTEGER DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_service_catalog_workspace ON service_catalog(workspace_id);

-- ============================================================================
-- TABLE 7: INVOICES
-- ============================================================================

CREATE TABLE invoices (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id          UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  client_id             UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  project_id            UUID REFERENCES projects(id) ON DELETE SET NULL,
  invoice_number        TEXT NOT NULL,  -- e.g. "INV-2026-0042"
  issue_date            DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date              DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '15 days')::DATE,
  currency              currency_code NOT NULL DEFAULT 'USD',
  exchange_rate_to_base NUMERIC(12,6) DEFAULT 1.000000,
  subtotal              NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  discount_type         discount_type,
  discount_value        NUMERIC(14,2) DEFAULT 0.00,
  discount_amount       NUMERIC(14,2) NOT NULL DEFAULT 0.00,  -- calculated
  -- Tax configuration supports single tax or split GST
  tax_label             TEXT DEFAULT 'Tax',  -- 'GST', 'VAT', 'Sales Tax'
  tax_rate_percentage   NUMERIC(5,2) DEFAULT 0.00,
  tax_amount            NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  -- Split GST support (India)
  is_gst_split          BOOLEAN DEFAULT FALSE,
  cgst_rate             NUMERIC(5,2) DEFAULT 0.00,
  sgst_rate             NUMERIC(5,2) DEFAULT 0.00,
  igst_rate             NUMERIC(5,2) DEFAULT 0.00,
  cgst_amount           NUMERIC(14,2) DEFAULT 0.00,
  sgst_amount           NUMERIC(14,2) DEFAULT 0.00,
  igst_amount           NUMERIC(14,2) DEFAULT 0.00,
  --
  total_amount          NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  amount_paid           NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  balance_due           NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  status                invoice_status NOT NULL DEFAULT 'draft',
  is_recurring          BOOLEAN DEFAULT FALSE,
  recurring_interval    recurring_interval,
  next_recurrence_date  DATE,
  notes                 TEXT,
  terms_and_conditions  TEXT,
  payment_instructions_json JSONB DEFAULT '{}',
  public_share_hash     TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  viewed_at             TIMESTAMPTZ,
  sent_at               TIMESTAMPTZ,
  paid_at               TIMESTAMPTZ,
  voided_at             TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(workspace_id, invoice_number)
);

CREATE INDEX idx_invoices_workspace ON invoices(workspace_id);
CREATE INDEX idx_invoices_client ON invoices(client_id);
CREATE INDEX idx_invoices_project ON invoices(project_id);
CREATE INDEX idx_invoices_status ON invoices(workspace_id, status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date) WHERE status IN ('sent', 'viewed', 'partially_paid');
CREATE INDEX idx_invoices_share_hash ON invoices(public_share_hash);
CREATE INDEX idx_invoices_recurring ON invoices(workspace_id, is_recurring, next_recurrence_date)
  WHERE is_recurring = TRUE;

-- Add FK from deliverables to invoices now that invoices table exists
ALTER TABLE project_deliverables
  ADD CONSTRAINT fk_deliverables_invoice
  FOREIGN KEY (linked_invoice_id) REFERENCES invoices(id) ON DELETE SET NULL;

-- ============================================================================
-- TABLE 8: INVOICE LINE ITEMS
-- ============================================================================

CREATE TABLE invoice_line_items (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id    UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  service_id    UUID REFERENCES service_catalog(id) ON DELETE SET NULL,
  title         TEXT NOT NULL,
  description   TEXT,
  quantity      NUMERIC(10,3) NOT NULL DEFAULT 1.000,
  unit_price    NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  tax_applicable BOOLEAN DEFAULT TRUE,
  line_total    NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  sort_order    INTEGER DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_line_items_invoice ON invoice_line_items(invoice_id);

-- ============================================================================
-- TABLE 9: PAYMENTS & TRANSACTIONS
-- ============================================================================

CREATE TABLE payments_and_transactions (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id          UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  invoice_id            UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  amount                NUMERIC(14,2) NOT NULL,
  currency              currency_code NOT NULL DEFAULT 'USD',
  payment_method        payment_method NOT NULL DEFAULT 'manual',
  transaction_reference TEXT,
  payment_date          DATE NOT NULL DEFAULT CURRENT_DATE,
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_workspace ON payments_and_transactions(workspace_id);
CREATE INDEX idx_payments_invoice ON payments_and_transactions(invoice_id);

-- ============================================================================
-- TABLE 10: EXPENSES
-- ============================================================================

CREATE TABLE expenses (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id          UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id            UUID REFERENCES projects(id) ON DELETE SET NULL,
  client_id             UUID REFERENCES clients(id) ON DELETE SET NULL,
  title                 TEXT NOT NULL,
  category              expense_category NOT NULL DEFAULT 'misc',
  amount                NUMERIC(14,2) NOT NULL,
  currency              currency_code NOT NULL DEFAULT 'USD',
  is_billable_to_client BOOLEAN DEFAULT FALSE,
  receipt_url           TEXT,
  vendor_name           TEXT,
  incurred_date         DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_expenses_workspace ON expenses(workspace_id);
CREATE INDEX idx_expenses_project ON expenses(project_id);
CREATE INDEX idx_expenses_date ON expenses(workspace_id, incurred_date);

-- ============================================================================
-- TABLE 11: ACTIVITY AUDIT LOGS
-- ============================================================================

CREATE TABLE activity_audit_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id  UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  entity_type   audit_entity_type NOT NULL,
  entity_id     UUID NOT NULL,
  action        audit_action NOT NULL,
  actor_id      UUID,  -- NULL for system-triggered events
  actor_label   TEXT,  -- human-readable: "John Doe" or "System Cron"
  metadata_json JSONB DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_workspace ON activity_audit_logs(workspace_id);
CREATE INDEX idx_audit_entity ON activity_audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_created ON activity_audit_logs(workspace_id, created_at DESC);

-- ============================================================================
-- TRIGGERS & FUNCTIONS
-- ============================================================================

-- -------------------------------------------------------
-- A) Auto-calculate line_total on line item insert/update
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_calc_line_total()
RETURNS TRIGGER AS $$
BEGIN
  NEW.line_total := ROUND(NEW.quantity * NEW.unit_price, 2);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_line_item_calc
  BEFORE INSERT OR UPDATE ON invoice_line_items
  FOR EACH ROW EXECUTE FUNCTION fn_calc_line_total();

-- -------------------------------------------------------
-- B) Recalculate invoice totals when line items change
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_recalculate_invoice_totals()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice_id UUID;
  v_subtotal NUMERIC(14,2);
  v_taxable_subtotal NUMERIC(14,2);
  v_discount_amt NUMERIC(14,2);
  v_tax_amt NUMERIC(14,2);
  v_total NUMERIC(14,2);
  v_paid NUMERIC(14,2);
  v_inv RECORD;
BEGIN
  -- Determine which invoice to recalculate
  IF TG_OP = 'DELETE' THEN
    v_invoice_id := OLD.invoice_id;
  ELSE
    v_invoice_id := NEW.invoice_id;
  END IF;

  -- Sum all line items
  SELECT COALESCE(SUM(line_total), 0),
         COALESCE(SUM(CASE WHEN tax_applicable THEN line_total ELSE 0 END), 0)
    INTO v_subtotal, v_taxable_subtotal
    FROM invoice_line_items
    WHERE invoice_id = v_invoice_id;

  -- Get invoice details for discount & tax calc
  SELECT * INTO v_inv FROM invoices WHERE id = v_invoice_id;

  -- Calculate discount
  IF v_inv.discount_type = 'percentage' THEN
    v_discount_amt := ROUND(v_subtotal * COALESCE(v_inv.discount_value, 0) / 100, 2);
  ELSIF v_inv.discount_type = 'fixed' THEN
    v_discount_amt := COALESCE(v_inv.discount_value, 0);
  ELSE
    v_discount_amt := 0;
  END IF;

  -- Adjust taxable subtotal for discount (proportional)
  IF v_subtotal > 0 THEN
    v_taxable_subtotal := v_taxable_subtotal - (v_discount_amt * v_taxable_subtotal / v_subtotal);
  END IF;

  -- Calculate tax
  IF v_inv.is_gst_split THEN
    v_tax_amt := ROUND(v_taxable_subtotal * COALESCE(v_inv.cgst_rate, 0) / 100, 2)
               + ROUND(v_taxable_subtotal * COALESCE(v_inv.sgst_rate, 0) / 100, 2)
               + ROUND(v_taxable_subtotal * COALESCE(v_inv.igst_rate, 0) / 100, 2);
  ELSE
    v_tax_amt := ROUND(v_taxable_subtotal * COALESCE(v_inv.tax_rate_percentage, 0) / 100, 2);
  END IF;

  v_total := v_subtotal - v_discount_amt + v_tax_amt;

  -- Sum payments
  SELECT COALESCE(SUM(amount), 0) INTO v_paid
    FROM payments_and_transactions
    WHERE invoice_id = v_invoice_id;

  -- Update invoice
  UPDATE invoices SET
    subtotal = v_subtotal,
    discount_amount = v_discount_amt,
    tax_amount = v_tax_amt,
    cgst_amount = CASE WHEN is_gst_split THEN ROUND(v_taxable_subtotal * COALESCE(cgst_rate,0)/100, 2) ELSE 0 END,
    sgst_amount = CASE WHEN is_gst_split THEN ROUND(v_taxable_subtotal * COALESCE(sgst_rate,0)/100, 2) ELSE 0 END,
    igst_amount = CASE WHEN is_gst_split THEN ROUND(v_taxable_subtotal * COALESCE(igst_rate,0)/100, 2) ELSE 0 END,
    total_amount = v_total,
    amount_paid = v_paid,
    balance_due = v_total - v_paid,
    updated_at = NOW()
  WHERE id = v_invoice_id;

  RETURN NULL;  -- AFTER trigger
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_recalc_invoice_on_line_change
  AFTER INSERT OR UPDATE OR DELETE ON invoice_line_items
  FOR EACH ROW EXECUTE FUNCTION fn_recalculate_invoice_totals();

-- -------------------------------------------------------
-- C) Recalculate invoice when payment recorded
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_recalculate_invoice_on_payment()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice_id UUID;
  v_total NUMERIC(14,2);
  v_paid NUMERIC(14,2);
  v_balance NUMERIC(14,2);
  v_new_status invoice_status;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_invoice_id := OLD.invoice_id;
  ELSE
    v_invoice_id := NEW.invoice_id;
  END IF;

  SELECT total_amount INTO v_total FROM invoices WHERE id = v_invoice_id;

  SELECT COALESCE(SUM(amount), 0) INTO v_paid
    FROM payments_and_transactions
    WHERE invoice_id = v_invoice_id;

  v_balance := v_total - v_paid;

  -- Auto-determine status
  IF v_paid >= v_total THEN
    v_new_status := 'paid';
  ELSIF v_paid > 0 THEN
    v_new_status := 'partially_paid';
  ELSE
    -- Keep existing status if no payments
    SELECT status INTO v_new_status FROM invoices WHERE id = v_invoice_id;
  END IF;

  UPDATE invoices SET
    amount_paid = v_paid,
    balance_due = v_balance,
    status = v_new_status,
    paid_at = CASE WHEN v_paid >= v_total THEN NOW() ELSE paid_at END,
    updated_at = NOW()
  WHERE id = v_invoice_id;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_recalc_invoice_on_payment
  AFTER INSERT OR UPDATE OR DELETE ON payments_and_transactions
  FOR EACH ROW EXECUTE FUNCTION fn_recalculate_invoice_on_payment();

-- -------------------------------------------------------
-- D) Update client lifetime_value when invoice paid
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_update_client_ltv()
RETURNS TRIGGER AS $$
BEGIN
  -- Only fire when status transitions to 'paid'
  IF NEW.status = 'paid' AND (OLD.status IS NULL OR OLD.status <> 'paid') THEN
    UPDATE clients SET
      lifetime_value = (
        SELECT COALESCE(SUM(total_amount * exchange_rate_to_base), 0)
        FROM invoices
        WHERE client_id = NEW.client_id AND status = 'paid'
      ),
      updated_at = NOW()
    WHERE id = NEW.client_id;
  END IF;

  -- If un-paid (e.g., refund/void), recalculate
  IF OLD.status = 'paid' AND NEW.status <> 'paid' THEN
    UPDATE clients SET
      lifetime_value = (
        SELECT COALESCE(SUM(total_amount * exchange_rate_to_base), 0)
        FROM invoices
        WHERE client_id = NEW.client_id AND status = 'paid'
      ),
      updated_at = NOW()
    WHERE id = NEW.client_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_client_ltv
  AFTER UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION fn_update_client_ltv();

-- -------------------------------------------------------
-- E) Auto-flag overdue invoices (called by cron/edge fn)
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_flag_overdue_invoices()
RETURNS INTEGER AS $$
DECLARE
  affected INTEGER;
BEGIN
  UPDATE invoices SET
    status = 'overdue',
    updated_at = NOW()
  WHERE due_date < CURRENT_DATE
    AND status IN ('sent', 'viewed', 'partially_paid');

  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected;
END;
$$ LANGUAGE plpgsql;

-- -------------------------------------------------------
-- F) Auto-generate invoice number
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_generate_invoice_number()
RETURNS TRIGGER AS $$
DECLARE
  v_prefix TEXT;
  v_next INTEGER;
  v_year TEXT;
BEGIN
  IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
    SELECT invoice_prefix, next_invoice_number
      INTO v_prefix, v_next
      FROM workspaces
      WHERE id = NEW.workspace_id
      FOR UPDATE;  -- lock to prevent race conditions

    v_year := EXTRACT(YEAR FROM COALESCE(NEW.issue_date, CURRENT_DATE))::TEXT;

    NEW.invoice_number := v_prefix || v_year || '-' || LPAD(v_next::TEXT, 4, '0');

    UPDATE workspaces SET
      next_invoice_number = v_next + 1,
      updated_at = NOW()
    WHERE id = NEW.workspace_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_generate_invoice_number
  BEFORE INSERT ON invoices
  FOR EACH ROW EXECUTE FUNCTION fn_generate_invoice_number();

-- -------------------------------------------------------
-- G) updated_at auto-touch trigger (generic)
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all relevant tables
CREATE TRIGGER trg_updated_at_workspaces     BEFORE UPDATE ON workspaces FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_clients        BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_proposals      BEFORE UPDATE ON proposals_and_contracts FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_projects       BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_deliverables   BEFORE UPDATE ON project_deliverables FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_service_catalog BEFORE UPDATE ON service_catalog FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_invoices       BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE TRIGGER trg_updated_at_expenses       BEFORE UPDATE ON expenses FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals_and_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments_and_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper: get workspace IDs owned by current user
CREATE OR REPLACE FUNCTION get_user_workspace_ids()
RETURNS SETOF UUID AS $$
  SELECT id FROM workspaces WHERE owner_id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- WORKSPACES: owners can CRUD their own
CREATE POLICY workspace_owner_all ON workspaces
  FOR ALL USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- CLIENTS: workspace owners
CREATE POLICY clients_workspace_access ON clients
  FOR ALL USING (workspace_id IN (SELECT get_user_workspace_ids()))
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- PROPOSALS: workspace owners
CREATE POLICY proposals_workspace_access ON proposals_and_contracts
  FOR ALL USING (workspace_id IN (SELECT get_user_workspace_ids()))
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- PROJECTS: workspace owners
CREATE POLICY projects_workspace_access ON projects
  FOR ALL USING (workspace_id IN (SELECT get_user_workspace_ids()))
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- DELIVERABLES: via project ownership
CREATE POLICY deliverables_access ON project_deliverables
  FOR ALL USING (
    project_id IN (
      SELECT id FROM projects WHERE workspace_id IN (SELECT get_user_workspace_ids())
    )
  )
  WITH CHECK (
    project_id IN (
      SELECT id FROM projects WHERE workspace_id IN (SELECT get_user_workspace_ids())
    )
  );

-- SERVICE CATALOG: workspace owners
CREATE POLICY service_catalog_access ON service_catalog
  FOR ALL USING (workspace_id IN (SELECT get_user_workspace_ids()))
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- INVOICES: workspace owners (public hash access handled by API route)
CREATE POLICY invoices_workspace_access ON invoices
  FOR ALL USING (workspace_id IN (SELECT get_user_workspace_ids()))
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- LINE ITEMS: via invoice ownership
CREATE POLICY line_items_access ON invoice_line_items
  FOR ALL USING (
    invoice_id IN (
      SELECT id FROM invoices WHERE workspace_id IN (SELECT get_user_workspace_ids())
    )
  )
  WITH CHECK (
    invoice_id IN (
      SELECT id FROM invoices WHERE workspace_id IN (SELECT get_user_workspace_ids())
    )
  );

-- PAYMENTS: workspace owners
CREATE POLICY payments_access ON payments_and_transactions
  FOR ALL USING (workspace_id IN (SELECT get_user_workspace_ids()))
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- EXPENSES: workspace owners
CREATE POLICY expenses_access ON expenses
  FOR ALL USING (workspace_id IN (SELECT get_user_workspace_ids()))
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- AUDIT LOGS: read-only for workspace owners
CREATE POLICY audit_logs_read ON activity_audit_logs
  FOR SELECT USING (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY audit_logs_insert ON activity_audit_logs
  FOR INSERT WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- ============================================================================
-- PUBLIC ACCESS POLICIES (Client Portal / Public Invoice View)
-- These use service_role or anon access through API routes with token validation
-- ============================================================================

-- Allow anon to read invoices by public_share_hash (via API route with RLS bypass)
-- Allow anon to read client data by portal_access_token (via API route with RLS bypass)
-- Note: These are enforced at the API layer using supabase service role client
-- with explicit token/hash validation, not via RLS anon policies.

-- ============================================================================
-- SEED: Default workspace setup function
-- ============================================================================
CREATE OR REPLACE FUNCTION fn_create_workspace_for_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO workspaces (owner_id, agency_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'agency_name', 'My Agency'));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Wire to Supabase Auth: auto-create workspace on signup
CREATE TRIGGER trg_create_workspace_on_signup
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION fn_create_workspace_for_new_user();

-- ============================================================================
-- END OF MIGRATION 001
-- ============================================================================

