import 'server-only';
import { cache } from 'react';
import { createServerSupabaseClient } from './supabase/server';
import { isSupabaseConfigured } from './supabase/admin';

export interface WorkspaceRecord {
  id: string;
  owner_id: string;
  name: string;
  brand_name: string;
  default_currency: string;
  tax_label: string;
  default_tax_rate: number;
  gst_number: string | null;
  invoice_prefix: string;
  next_invoice_number: number;
  bank_details_json: Record<string, string>;
  payment_methods_json: Record<string, string>;
  discord_webhook_url: string | null;
  reminder_templates_json: Record<string, string>;
}

export const getAuthenticatedContext = cache(async () => {
  if (!isSupabaseConfigured()) {
    return {
      configured: false as const,
      user: null,
      workspace: null,
      supabase: null,
    };
  }

  const supabase = await createServerSupabaseClient();
  // Read session cookie locally first to avoid a remote Auth HTTP round-trip on every click.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (!user) {
    return {
      configured: true as const,
      user: null,
      workspace: null,
      supabase,
    };
  }

  let { data: workspace } = await supabase
    .from('workspaces')
    .select('*')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  // Auto-provision workspace for newly signed-up owner
  if (!workspace) {
    const { data: created, error: createErr } = await supabase
      .from('workspaces')
      .insert({
        owner_id: user.id,
        name: 'My Studio',
        brand_name: 'My Studio',
        default_currency: 'USD',
      })
      .select('*')
      .single();
    if (createErr) {
      console.error('[workspace-context] Failed to auto-provision workspace:', createErr.message);
    }
    workspace = created;
  }

  return {
    configured: true as const,
    user,
    workspace: workspace as WorkspaceRecord | null,
    supabase,
  };
});

export async function requireWorkspaceContext() {
  const ctx = await getAuthenticatedContext();
  if (!ctx.configured) {
    throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.');
  }
  if (!ctx.user || !ctx.workspace || !ctx.supabase) {
    throw new Error('Authentication required.');
  }
  return {
    user: ctx.user,
    workspace: ctx.workspace,
    supabase: ctx.supabase,
  };
}

