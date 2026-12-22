-- ============================================================================
-- InvoCo by ACROSS — Optional Additive Final Polish Migration (Idempotent)
-- ============================================================================
-- Adds finishing fields to public.workspaces without altering core 11 tables.
-- Safe to run multiple times.
-- ============================================================================

ALTER TABLE public.workspaces
  ADD COLUMN IF NOT EXISTS service_presets JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.workspaces
  ADD COLUMN IF NOT EXISTS ui_preferences JSONB NOT NULL DEFAULT '{"accent":"obsidian_cyan","density":"comfortable"}'::jsonb;

ALTER TABLE public.workspaces
  ADD COLUMN IF NOT EXISTS intake_enabled BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.workspaces
  ADD COLUMN IF NOT EXISTS intake_token_hash TEXT UNIQUE;

