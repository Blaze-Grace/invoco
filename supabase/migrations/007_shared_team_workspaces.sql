-- ============================================================================
-- InvoCo — Shared Team Workspaces & Member RLS Migration (Idempotent)
-- ============================================================================
-- Fixes the bug where invited team members got their own empty workspace
-- or were blocked by owner_id-only RLS policies from seeing shared data.
-- ============================================================================

-- 1. Backfill user_id on existing workspace_members rows whose email already
--    matches an auth.users account (fixes previously accepted invites).
UPDATE public.workspace_members wm
SET
  user_id = u.id,
  status = CASE WHEN wm.status = 'invited' THEN 'active' ELSE wm.status END,
  updated_at = NOW()
FROM auth.users u
WHERE wm.user_id IS NULL
  AND LOWER(wm.invited_email) = LOWER(u.email)
  AND wm.status IN ('active', 'invited');

-- 2. Index for fast member lookup by user_id and email
CREATE INDEX IF NOT EXISTS idx_workspace_members_user_id
  ON public.workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_email_lower
  ON public.workspace_members(LOWER(invited_email));

-- 3. SECURITY DEFINER helper functions (prevents infinite RLS recursion
--    between workspaces and workspace_members).
CREATE OR REPLACE FUNCTION public.is_workspace_member(p_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspaces w
    WHERE w.id = p_workspace_id AND w.owner_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.workspace_members wm
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
      AND wm.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_admin(p_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspaces w
    WHERE w.id = p_workspace_id AND w.owner_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.workspace_members wm
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
      AND wm.status = 'active'
      AND wm.role IN ('owner', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_writer(p_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspaces w
    WHERE w.id = p_workspace_id AND w.owner_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.workspace_members wm
    WHERE wm.workspace_id = p_workspace_id
      AND wm.user_id = auth.uid()
      AND wm.status = 'active'
      AND wm.role IN ('owner', 'admin', 'member')
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_workspace_member(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_workspace_admin(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_workspace_writer(UUID) TO authenticated, service_role;

-- 4. Update RLS on workspaces: all active members can read; admins/owners can update.
DROP POLICY IF EXISTS "workspaces_owner_all" ON public.workspaces;
DROP POLICY IF EXISTS "workspaces_select_member" ON public.workspaces;
DROP POLICY IF EXISTS "workspaces_insert_owner" ON public.workspaces;
DROP POLICY IF EXISTS "workspaces_update_admin" ON public.workspaces;
DROP POLICY IF EXISTS "workspaces_delete_owner" ON public.workspaces;

CREATE POLICY "workspaces_select_member" ON public.workspaces
  FOR SELECT USING (public.is_workspace_member(id));

CREATE POLICY "workspaces_insert_owner" ON public.workspaces
  FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY "workspaces_update_admin" ON public.workspaces
  FOR UPDATE USING (public.is_workspace_admin(id))
  WITH CHECK (public.is_workspace_admin(id));

CREATE POLICY "workspaces_delete_owner" ON public.workspaces
  FOR DELETE USING (owner_id = auth.uid());

-- 5. Update RLS on workspace_members: all active members can view the team;
--    owners/admins can invite, update roles, and remove members.
DROP POLICY IF EXISTS "workspace_members_owner_admin_all" ON public.workspace_members;
DROP POLICY IF EXISTS "workspace_members_select_member" ON public.workspace_members;
DROP POLICY IF EXISTS "workspace_members_insert_admin" ON public.workspace_members;
DROP POLICY IF EXISTS "workspace_members_update_admin" ON public.workspace_members;
DROP POLICY IF EXISTS "workspace_members_delete_admin" ON public.workspace_members;

CREATE POLICY "workspace_members_select_member" ON public.workspace_members
  FOR SELECT USING (
    public.is_workspace_member(workspace_id)
    OR user_id = auth.uid()
  );

CREATE POLICY "workspace_members_insert_admin" ON public.workspace_members
  FOR INSERT WITH CHECK (public.is_workspace_admin(workspace_id));

CREATE POLICY "workspace_members_update_admin" ON public.workspace_members
  FOR UPDATE USING (public.is_workspace_admin(workspace_id))
  WITH CHECK (public.is_workspace_admin(workspace_id));

CREATE POLICY "workspace_members_delete_admin" ON public.workspace_members
  FOR DELETE USING (public.is_workspace_admin(workspace_id));

-- 6. Update RLS on all 11 workspace data tables so every active team member
--    sees the exact same data (viewers are read-only; members/admins/owners can write).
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
    EXECUTE format('DROP POLICY IF EXISTS "%I_workspace_member_select" ON public.%I;', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "%I_workspace_writer_insert" ON public.%I;', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "%I_workspace_writer_update" ON public.%I;', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "%I_workspace_writer_delete" ON public.%I;', t, t);

    EXECUTE format(
      'CREATE POLICY "%I_workspace_member_select" ON public.%I FOR SELECT USING (public.is_workspace_member(workspace_id));',
      t, t
    );
    EXECUTE format(
      'CREATE POLICY "%I_workspace_writer_insert" ON public.%I FOR INSERT WITH CHECK (public.is_workspace_writer(workspace_id));',
      t, t
    );
    EXECUTE format(
      'CREATE POLICY "%I_workspace_writer_update" ON public.%I FOR UPDATE USING (public.is_workspace_writer(workspace_id)) WITH CHECK (public.is_workspace_writer(workspace_id));',
      t, t
    );
    EXECUTE format(
      'CREATE POLICY "%I_workspace_writer_delete" ON public.%I FOR DELETE USING (public.is_workspace_writer(workspace_id));',
      t, t
    );
  END LOOP;
END $$;

