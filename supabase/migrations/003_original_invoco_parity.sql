-- ============================================================================
-- InvoCo — Original UI, Team & Document Display Parity Migration (Idempotent)
-- ============================================================================

ALTER TABLE public.workspaces
  ADD COLUMN IF NOT EXISTS contact_email TEXT,
  ADD COLUMN IF NOT EXISTS contact_phone TEXT,
  ADD COLUMN IF NOT EXISTS website_url TEXT,
  ADD COLUMN IF NOT EXISTS address_text TEXT,
  ADD COLUMN IF NOT EXISTS logo_path TEXT,
  ADD COLUMN IF NOT EXISTS document_display JSONB NOT NULL DEFAULT '{
    "show_email": true,
    "show_phone": true,
    "show_website": true,
    "show_address": true,
    "show_tax_id": true
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS branding JSONB NOT NULL DEFAULT '{
    "theme_mode": "light",
    "accent_color": "#4F46E5",
    "secondary_color": "#2563EB",
    "font_style": "clean"
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS notification_prefs JSONB NOT NULL DEFAULT '{
    "email_invoice_paid": true,
    "email_agreement_signed": true,
    "email_change_request": true,
    "email_payment_proof": true,
    "discord_alerts": true
  }'::jsonb;

CREATE TABLE IF NOT EXISTS public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  invited_email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  status TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('active', 'invited', 'removed')),
  invite_token_hash TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace_id ON public.workspace_members(workspace_id);

-- Backfill existing workspace owners as active owner members
INSERT INTO public.workspace_members (workspace_id, user_id, invited_email, full_name, role, status)
SELECT
  w.id,
  w.owner_id,
  COALESCE(u.email, 'owner@across.studio'),
  w.brand_name,
  'owner',
  'active'
FROM public.workspaces w
LEFT JOIN auth.users u ON u.id = w.owner_id
WHERE NOT EXISTS (
  SELECT 1 FROM public.workspace_members wm
  WHERE wm.workspace_id = w.id AND wm.user_id = w.owner_id
);

CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_path TEXT,
  job_title TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "workspace_members_owner_admin_all" ON public.workspace_members;
CREATE POLICY "workspace_members_owner_admin_all" ON public.workspace_members
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_members.workspace_id AND w.owner_id = auth.uid()
    )
    OR user_id = auth.uid()
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_members.workspace_id AND w.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "user_profiles_self_all" ON public.user_profiles;
CREATE POLICY "user_profiles_self_all" ON public.user_profiles
  FOR ALL USING (id = auth.uid()) WITH CHECK (id = auth.uid());

