'use server';

import { revalidatePath } from 'next/cache';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { isSupabaseConfigured } from '@/lib/supabase/admin';
import { clientCreateSchema, clientUpdateSchema } from '@/lib/validation';
import { generatePortalToken } from '@/lib/tokens';

export async function createClientAction(formData: FormData | Record<string, unknown>) {
  try {
    const raw =
      formData instanceof FormData
        ? {
            company_name: formData.get('company_name'),
            contact_name: formData.get('contact_name'),
            contact_email: formData.get('contact_email'),
            phone: formData.get('phone'),
            country: formData.get('country') || 'US',
            preferred_currency: formData.get('preferred_currency') || 'USD',
            tax_number: formData.get('tax_number'),
            status: formData.get('status') || 'active',
            notes: formData.get('notes'),
          }
        : formData;

    const parsed = clientCreateSchema.parse(raw);
    const { rawToken, tokenHash, expiresAt } = generatePortalToken(90);

    if (!isSupabaseConfigured()) {
      return {
        ok: true,
        id: '22222222-2222-4222-8222-222222222201',
        portalToken: 'demo-portal-nebula',
      };
    }

    const { workspace, supabase } = await requireWorkspaceContext();

    const { data, error } = await supabase
      .from('clients')
      .insert({
        workspace_id: workspace.id,
        ...parsed,
        preferred_currency: parsed.preferred_currency || workspace.default_currency,
        portal_token_hash: tokenHash,
        portal_token_expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath('/clients');
    revalidatePath('/dashboard');
    return { ok: true, id: data.id, portalToken: rawToken };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to create client' };
  }
}

export async function updateClientAction(input: Record<string, unknown>) {
  try {
    const parsed = clientUpdateSchema.parse(input);
    const { id, ...fields } = parsed;

    if (!isSupabaseConfigured()) {
      return { ok: true };
    }

    const { workspace, supabase } = await requireWorkspaceContext();

    const { error } = await supabase
      .from('clients')
      .update(fields)
      .eq('id', id)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/clients');
    revalidatePath(`/clients/${id}`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update client' };
  }
}

export async function rotateClientPortalTokenAction(clientId: string) {
  try {
    if (!isSupabaseConfigured()) {
      return {
        ok: true,
        portalToken: 'demo-portal-nebula',
        expiresAt: new Date(Date.now() + 90 * 86400_000).toISOString(),
      };
    }

    const { workspace, supabase } = await requireWorkspaceContext();
    const { rawToken, tokenHash, expiresAt } = generatePortalToken(90);

    const { error } = await supabase
      .from('clients')
      .update({
        portal_token_hash: tokenHash,
        portal_token_expires_at: expiresAt,
      })
      .eq('id', clientId)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/clients/${clientId}`);
    return { ok: true, portalToken: rawToken, expiresAt };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to rotate portal token' };
  }
}
