import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { createServerSupabaseClient } from './supabase/server';
import { createAdminClient, isSupabaseConfigured } from './supabase/admin';

export type WorkspaceRole = 'owner' | 'admin' | 'member' | 'viewer';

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

export interface AccessibleWorkspaceSummary {
  id: string;
  brand_name: string;
  role: WorkspaceRole;
}

export const ACTIVE_WORKSPACE_COOKIE = 'invoco_workspace_id';

export const getAuthenticatedContext = cache(async () => {
  if (!isSupabaseConfigured()) {
    return {
      configured: false as const,
      user: null,
      workspace: null,
      role: 'owner' as WorkspaceRole,
      accessibleWorkspaces: [] as AccessibleWorkspaceSummary[],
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
      role: 'owner' as WorkspaceRole,
      accessibleWorkspaces: [] as AccessibleWorkspaceSummary[],
      supabase,
    };
  }

  const admin = createAdminClient();
  const userEmailLower = user.email?.trim().toLowerCase() ?? '';

  // 1. Auto-link any workspace_members rows matching this user's verified email
  //    whose user_id was not linked yet (covers previous invites & OAuth sign-ins).
  if (userEmailLower) {
    const { data: unlinkedRows } = await admin
      .from('workspace_members')
      .select('id, status')
      .is('user_id', null)
      .ilike('invited_email', userEmailLower)
      .in('status', ['active', 'invited']);

    if (unlinkedRows && unlinkedRows.length > 0) {
      await Promise.all(
        unlinkedRows.map((row) =>
          admin
            .from('workspace_members')
            .update({
              user_id: user.id,
              status: 'active',
              invite_token_hash: null,
              updated_at: new Date().toISOString(),
            })
            .eq('id', row.id)
        )
      );
    }
  }

  // 2. Load ALL workspaces this user either owns OR is an active member of.
  const [ownedRes, membershipRes] = await Promise.all([
    admin
      .from('workspaces')
      .select('*')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: true }),
    admin
      .from('workspace_members')
      .select('workspace_id, role, status, created_at')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .order('created_at', { ascending: true }),
  ]);

  const ownedWorkspaces = (ownedRes.data ?? []) as WorkspaceRecord[];
  const memberships = (membershipRes.data ?? []) as {
    workspace_id: string;
    role: WorkspaceRole;
    status: string;
    created_at: string;
  }[];

  const memberRoleMap = new Map<string, WorkspaceRole>();
  const sharedIdsToFetch: string[] = [];
  const ownedIds = new Set(ownedWorkspaces.map((w) => w.id));

  for (const m of memberships) {
    memberRoleMap.set(m.workspace_id, m.role);
    if (!ownedIds.has(m.workspace_id)) {
      sharedIdsToFetch.push(m.workspace_id);
    }
  }

  let sharedWorkspaces: WorkspaceRecord[] = [];
  if (sharedIdsToFetch.length > 0) {
    const { data } = await admin
      .from('workspaces')
      .select('*')
      .in('id', sharedIdsToFetch)
      .order('created_at', { ascending: true });
    sharedWorkspaces = (data ?? []) as WorkspaceRecord[];
  }

  // Deduplicated list of accessible workspaces (owned + shared)
  const allWorkspaces: WorkspaceRecord[] = [...ownedWorkspaces, ...sharedWorkspaces];
  const accessibleWorkspaces: AccessibleWorkspaceSummary[] = allWorkspaces.map((w) => ({
    id: w.id,
    brand_name: w.brand_name,
    role: w.owner_id === user.id ? 'owner' : (memberRoleMap.get(w.id) ?? 'member'),
  }));

  // 3. Choose active workspace:
  //    a) Respect user's explicit workspace switcher cookie if valid
  //    b) If user is an invited member of a shared workspace, prefer it over an
  //       empty auto-provisioned "My Studio" workspace
  //    c) Otherwise fall back to first owned workspace
  //    d) Only auto-provision a brand-new workspace if the user has NONE at all
  let selected: WorkspaceRecord | null = null;
  let preferredId: string | undefined;
  try {
    const cookieStore = await cookies();
    preferredId = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value;
  } catch {
    preferredId = undefined;
  }

  if (preferredId) {
    selected = allWorkspaces.find((w) => w.id === preferredId) ?? null;
  }

  if (!selected && sharedWorkspaces.length > 0) {
    // Check if owned workspace is just a default empty auto-created one
    const firstOwned = ownedWorkspaces[0];
    if (!firstOwned) {
      selected = sharedWorkspaces[0];
    } else if (firstOwned.name === 'My Studio' && firstOwned.brand_name === 'My Studio') {
      const [cCount, pCount, iCount] = await Promise.all([
        admin.from('clients').select('id', { count: 'exact', head: true }).eq('workspace_id', firstOwned.id),
        admin.from('projects').select('id', { count: 'exact', head: true }).eq('workspace_id', firstOwned.id),
        admin.from('invoices').select('id', { count: 'exact', head: true }).eq('workspace_id', firstOwned.id),
      ]);
      const ownedIsEmpty = (cCount.count ?? 0) === 0 && (pCount.count ?? 0) === 0 && (iCount.count ?? 0) === 0;
      selected = ownedIsEmpty ? sharedWorkspaces[0] : firstOwned;
    } else {
      selected = firstOwned;
    }
  }

  if (!selected && ownedWorkspaces.length > 0) {
    selected = ownedWorkspaces[0];
  }

  // Only auto-provision a brand-new workspace if the user owns none AND belongs to none
  if (!selected) {
    const { data: created, error: createErr } = await admin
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
    if (created) {
      selected = created as WorkspaceRecord;
      accessibleWorkspaces.push({
        id: selected.id,
        brand_name: selected.brand_name,
        role: 'owner',
      });
    }
  }

  const role: WorkspaceRole = selected
    ? selected.owner_id === user.id
      ? 'owner'
      : (memberRoleMap.get(selected.id) ?? 'member')
    : 'owner';

  return {
    configured: true as const,
    user,
    workspace: selected,
    role,
    accessibleWorkspaces,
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
    role: ctx.role,
    supabase: ctx.supabase,
  };
}
