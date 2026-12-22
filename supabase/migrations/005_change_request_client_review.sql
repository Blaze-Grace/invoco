-- ============================================================================
-- InvoCo Migration 005: Client Change Request Review Link, Previous Contract
-- Snapshot, Client Notes Thread, and Atomic Approval RPC
-- ============================================================================
-- Safe, additive, idempotent migration. Does not drop or alter existing enums.

ALTER TABLE public.change_requests
  ADD COLUMN IF NOT EXISTS change_number TEXT,
  ADD COLUMN IF NOT EXISTS reason TEXT DEFAULT 'Scope Addition',
  ADD COLUMN IF NOT EXISTS scope_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS agreement_id UUID REFERENCES public.agreements(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS baseline_total NUMERIC(14, 2),
  ADD COLUMN IF NOT EXISTS baseline_due_date DATE,
  ADD COLUMN IF NOT EXISTS public_token_hash TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS client_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS previous_contract_snapshot JSONB NULL,
  ADD COLUMN IF NOT EXISTS client_decision_note TEXT,
  ADD COLUMN IF NOT EXISTS signed_by_name TEXT,
  ADD COLUMN IF NOT EXISTS signed_by_email TEXT,
  ADD COLUMN IF NOT EXISTS content_sha256 TEXT,
  ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_change_requests_public_token_hash
  ON public.change_requests(public_token_hash)
  WHERE public_token_hash IS NOT NULL;

-- Atomic approval RPC with row-level locking to prevent double-approval
-- or duplicate project budget increments on concurrent clicks.
CREATE OR REPLACE FUNCTION public.approve_change_request_atomic(
  p_change_request_id UUID,
  p_signed_by_name TEXT,
  p_signed_by_email TEXT,
  p_content_sha256 TEXT,
  p_decision_note TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  status change_request_status,
  project_id UUID,
  new_project_budget NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cr public.change_requests%ROWTYPE;
  v_proj public.projects%ROWTYPE;
  v_new_budget NUMERIC(14, 2);
  v_new_end_date DATE;
BEGIN
  SELECT * INTO v_cr
  FROM public.change_requests
  WHERE public.change_requests.id = p_change_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Change request not found';
  END IF;

  IF v_cr.status = 'approved' THEN
    SELECT budget INTO v_new_budget FROM public.projects WHERE public.projects.id = v_cr.project_id;
    RETURN QUERY SELECT v_cr.id, v_cr.status, v_cr.project_id, v_new_budget;
    RETURN;
  END IF;

  IF v_cr.status <> 'submitted' THEN
    RAISE EXCEPTION 'Change request is not pending approval (current status: %)', v_cr.status;
  END IF;

  UPDATE public.change_requests
  SET
    status = 'approved',
    approved_by = p_signed_by_name,
    approved_at = NOW(),
    signed_by_name = p_signed_by_name,
    signed_by_email = p_signed_by_email,
    content_sha256 = p_content_sha256,
    client_decision_note = COALESCE(NULLIF(trim(p_decision_note), ''), client_decision_note),
    updated_at = NOW()
  WHERE public.change_requests.id = p_change_request_id;

  SELECT * INTO v_proj
  FROM public.projects
  WHERE public.projects.id = v_cr.project_id
  FOR UPDATE;

  IF FOUND THEN
    v_new_budget := GREATEST(0, COALESCE(v_proj.budget, 0) + COALESCE(v_cr.impact_amount, 0));
    v_new_end_date := CASE
      WHEN v_proj.target_end_date IS NOT NULL AND COALESCE(v_cr.impact_days, 0) <> 0
        THEN v_proj.target_end_date + (v_cr.impact_days || ' days')::interval
      ELSE v_proj.target_end_date
    END;

    UPDATE public.projects
    SET
      budget = v_new_budget,
      target_end_date = v_new_end_date,
      updated_at = NOW()
    WHERE public.projects.id = v_cr.project_id;
  END IF;

  INSERT INTO public.approvals (
    workspace_id,
    project_id,
    client_id,
    title,
    notes,
    status,
    reviewed_by,
    reviewed_at
  ) VALUES (
    v_cr.workspace_id,
    v_cr.project_id,
    v_cr.client_id,
    COALESCE(v_cr.change_number || ': ', '') || v_cr.title,
    COALESCE(NULLIF(trim(p_decision_note), ''), 'Client approved change request via review link.'),
    'approved',
    p_signed_by_name || ' (' || p_signed_by_email || ')',
    NOW()
  );

  RETURN QUERY SELECT v_cr.id, 'approved'::change_request_status, v_cr.project_id, v_new_budget;
END;
$$;

