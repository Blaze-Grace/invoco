'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { ACTIVE_WORKSPACE_COOKIE, requireWorkspaceContext } from '@/lib/workspace-context';
import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { generatePortalToken, hashPortalToken } from '@/lib/tokens';
import { z } from 'zod';

export async function switchWorkspaceAction(workspaceId: string) {
  try {
    const validId = z.string().uuid().parse(workspaceId);
    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_WORKSPACE_COOKIE, validId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 90,
    });
    revalidatePath('/', 'layout');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to switch workspace' };
  }
}

const businessProfileSchema = z.object({
  brand_name: z.string().trim().min(2).max(120),
  name: z.string().trim().min(2).max(120),
  contact_email: z.string().trim().email().or(z.literal('')).optional().nullable(),
  contact_phone: z.string().trim().max(40).optional().nullable(),
  website_url: z.string().trim().max(200).optional().nullable(),
  address_text: z.string().trim().max(400).optional().nullable(),
});

export async function updateBusinessProfileAction(formData: FormData) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const parsed = businessProfileSchema.parse({
      brand_name: formData.get('brand_name'),
      name: formData.get('name'),
      contact_email: formData.get('contact_email') || '',
      contact_phone: formData.get('contact_phone') || '',
      website_url: formData.get('website_url') || '',
      address_text: formData.get('address_text') || '',
    });

    const { error } = await supabase
      .from('workspaces')
      .update({
        brand_name: parsed.brand_name,
        name: parsed.name,
        contact_email: parsed.contact_email || null,
        contact_phone: parsed.contact_phone || null,
        website_url: parsed.website_url || null,
        address_text: parsed.address_text || null,
      })
      .eq('id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/settings/business/profile');
    revalidatePath('/dashboard');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update business profile' };
  }
}

export async function updateDocumentDisplayAction(prefs: {
  show_email: boolean;
  show_phone: boolean;
  show_website: boolean;
  show_address: boolean;
  show_tax_id: boolean;
}) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const { error } = await supabase
      .from('workspaces')
      .update({ document_display: prefs })
      .eq('id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath('/settings/business/profile');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update document display' };
  }
}

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_LOGO_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export async function uploadWorkspaceLogoAction(formData: FormData) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const file = formData.get('logo') as File | null;
    if (!file || file.size === 0) return { ok: false, error: 'Please select an image file.' };
    if (file.size > MAX_LOGO_BYTES) return { ok: false, error: 'Logo must be 2 MB or smaller.' };
    if (!ALLOWED_LOGO_MIMES.has(file.type)) {
      return { ok: false, error: 'Only PNG, JPG, or WebP images are allowed.' };
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const storagePath = `${workspace.id}/logo-${Date.now()}.${ext}`;
    const buf = Buffer.from(await file.arrayBuffer());

    const { error: uploadErr } = await supabase.storage
      .from('invoco-documents')
      .upload(storagePath, buf, { contentType: file.type, upsert: true });

    if (uploadErr) return { ok: false, error: uploadErr.message };

    const { error: dbErr } = await supabase
      .from('workspaces')
      .update({ logo_path: storagePath })
      .eq('id', workspace.id);

    if (dbErr) return { ok: false, error: dbErr.message };

    revalidatePath('/settings/business/profile');
    return { ok: true, logoPath: storagePath };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Logo upload failed' };
  }
}

export async function updateBrandingAction(branding: {
  theme_mode: 'light' | 'dark';
  accent_color: string;
  secondary_color: string;
  font_style: string;
}) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const { error } = await supabase
      .from('workspaces')
      .update({ branding })
      .eq('id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath('/settings/business/branding');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to save branding' };
  }
}

export async function updateNotificationPrefsAction(prefs: Record<string, boolean>) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const { error } = await supabase
      .from('workspaces')
      .update({ notification_prefs: prefs })
      .eq('id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath('/settings/workspace/notifications');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to save notifications' };
  }
}

export async function inviteWorkspaceMemberAction(formData: FormData) {
  try {
    const email = z.string().trim().email().parse(formData.get('invited_email'));
    const fullName = z.string().trim().max(120).optional().parse(formData.get('full_name') || undefined);
    const role = z.enum(['admin', 'member', 'viewer']).parse(formData.get('role') || 'member');

    const { rawToken, tokenHash } = generatePortalToken(30);

    if (!isSupabaseConfigured()) {
      return {
        ok: true,
        id: `demo-member-${Date.now()}`,
        inviteToken: rawToken,
        demoMember: {
          id: `demo-member-${Date.now()}`,
          invited_email: email,
          full_name: fullName || null,
          role,
          status: 'invited',
        },
      };
    }

    const { workspace, supabase } = await requireWorkspaceContext();

    const { data, error } = await supabase
      .from('workspace_members')
      .insert({
        workspace_id: workspace.id,
        invited_email: email,
        full_name: fullName || null,
        role,
        status: 'invited',
        invite_token_hash: tokenHash,
      })
      .select('id')
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath('/team');
    revalidatePath('/settings/workspace/team');
    return { ok: true, id: data.id, inviteToken: rawToken };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to invite member' };
  }
}

export async function updateWorkspaceMemberRoleAction(
  memberId: string,
  role: 'admin' | 'member' | 'viewer'
) {
  try {
    const validRole = z.enum(['admin', 'member', 'viewer']).parse(role);

    if (!isSupabaseConfigured()) {
      return { ok: true, role: validRole };
    }

    const { workspace, supabase } = await requireWorkspaceContext();
    const { data: existing } = await supabase
      .from('workspace_members')
      .select('id, role')
      .eq('id', memberId)
      .eq('workspace_id', workspace.id)
      .single();

    if (!existing) return { ok: false, error: 'Member not found' };
    if (existing.role === 'owner') {
      return { ok: false, error: 'Cannot change the workspace owner role.' };
    }

    const { error } = await supabase
      .from('workspace_members')
      .update({ role: validRole, updated_at: new Date().toISOString() })
      .eq('id', memberId)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/team');
    revalidatePath('/settings/workspace/team');
    return { ok: true, role: validRole };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update role' };
  }
}

export async function removeWorkspaceMemberAction(memberId: string) {
  try {
    if (!isSupabaseConfigured()) {
      return { ok: true };
    }

    const { workspace, supabase } = await requireWorkspaceContext();
    const { data: existing } = await supabase
      .from('workspace_members')
      .select('id, role')
      .eq('id', memberId)
      .eq('workspace_id', workspace.id)
      .single();

    if (!existing) return { ok: false, error: 'Member not found' };
    if (existing.role === 'owner') {
      return { ok: false, error: 'Cannot remove the workspace owner.' };
    }

    const { error } = await supabase
      .from('workspace_members')
      .delete()
      .eq('id', memberId)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/team');
    revalidatePath('/settings/workspace/team');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to remove member' };
  }
}

export async function regenerateTeamInviteLinkAction(memberId: string) {
  try {
    const { rawToken, tokenHash } = generatePortalToken(30);

    if (!isSupabaseConfigured()) {
      return {
        ok: true,
        inviteToken: rawToken,
        invitePath: `/invite/${rawToken}`,
      };
    }

    const { workspace, supabase } = await requireWorkspaceContext();
    const { data: member } = await supabase
      .from('workspace_members')
      .select('id, status')
      .eq('id', memberId)
      .eq('workspace_id', workspace.id)
      .single();

    if (!member) return { ok: false, error: 'Member not found' };
    if (member.status === 'active') {
      return { ok: false, error: 'This member has already joined the workspace.' };
    }

    const { error } = await supabase
      .from('workspace_members')
      .update({
        invite_token_hash: tokenHash,
        status: 'invited',
        updated_at: new Date().toISOString(),
      })
      .eq('id', memberId)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/team');
    revalidatePath('/settings/workspace/team');
    return {
      ok: true,
      inviteToken: rawToken,
      invitePath: `/invite/${rawToken}`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to generate invite link',
    };
  }
}

export async function getWorkspaceInviteByToken(rawToken: string) {
  if (!isSupabaseConfigured()) {
    if (!rawToken || rawToken.length < 6) {
      return { valid: false as const };
    }
    return {
      valid: true as const,
      mode: 'demo' as const,
      member: {
        id: 'demo-invite-1',
        invited_email: 'alex@yourdomain.com',
        full_name: 'Alex Rivera',
        role: 'member',
        status: 'invited',
      },
      workspace: {
        id: '11111111-1111-4111-8111-111111111111',
        brand_name: 'ACROSS / Discord Studio',
        name: 'ACROSS Digital',
      },
    };
  }

  const admin = createAdminClient();
  const tokenHash = hashPortalToken(rawToken);
  const { data: member } = await admin
    .from('workspace_members')
    .select('*')
    .eq('invite_token_hash', tokenHash)
    .eq('status', 'invited')
    .maybeSingle();

  if (!member) {
    return { valid: false as const };
  }

  const { data: workspace } = await admin
    .from('workspaces')
    .select('id, brand_name, name')
    .eq('id', member.workspace_id)
    .single();

  return {
    valid: true as const,
    mode: 'live' as const,
    member,
    workspace,
  };
}

export async function acceptWorkspaceInviteAction(input: {
  token: string;
  full_name: string;
  user_id?: string | null;
}) {
  try {
    const cleanName = z.string().trim().min(2).max(120).parse(input.full_name);

    if (!isSupabaseConfigured()) {
      return { ok: true };
    }

    const admin = createAdminClient();
    const tokenHash = hashPortalToken(input.token);
    const { data: member } = await admin
      .from('workspace_members')
      .select('id, workspace_id, invited_email, status')
      .eq('invite_token_hash', tokenHash)
      .eq('status', 'invited')
      .maybeSingle();

    if (!member) {
      return { ok: false, error: 'Invitation link is invalid or already accepted.' };
    }

    // Resolve the authenticated user_id to link this member permanently to the workspace.
    let linkedUserId: string | null = input.user_id || null;
    if (!linkedUserId) {
      try {
        const supabase = await createServerSupabaseClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user?.id) {
          linkedUserId = session.user.id;
        }
      } catch {
        // Ignore cookie errors during invite acceptance
      }
    }

    const { error } = await admin
      .from('workspace_members')
      .update({
        user_id: linkedUserId,
        full_name: cleanName,
        status: 'active',
        invite_token_hash: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', member.id);

    if (error) return { ok: false, error: error.message };

    // Point the newly joined member straight at the shared workspace.
    try {
      const cookieStore = await cookies();
      cookieStore.set(ACTIVE_WORKSPACE_COOKIE, member.workspace_id, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 90,
      });
    } catch {
      // Ignore if cookies cannot be mutated here
    }

    revalidatePath('/team');
    revalidatePath('/settings/workspace/team');
    revalidatePath('/dashboard');
    revalidatePath('/', 'layout');
    return { ok: true, workspaceId: member.workspace_id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to accept invitation',
    };
  }
}

export async function updatePersonalProfileAction(formData: FormData) {
  try {
    const { user, supabase } = await requireWorkspaceContext();
    const fullName = z.string().trim().min(1).max(120).parse(formData.get('full_name'));
    const jobTitle = z.string().trim().max(120).optional().parse(formData.get('job_title') || undefined);

    const { error } = await supabase.from('user_profiles').upsert({
      id: user.id,
      full_name: fullName,
      job_title: jobTitle || null,
      updated_at: new Date().toISOString(),
    });

    if (error) return { ok: false, error: error.message };
    revalidatePath('/settings/account/profile');
    revalidatePath('/dashboard');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update profile' };
  }
}

