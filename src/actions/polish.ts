'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { generatePortalToken, hashPortalToken } from '@/lib/tokens';
import { z } from 'zod';

const intakeRateMap = new Map<string, number[]>();

export async function duplicateInvoiceAction(invoiceId: string) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();

    const { data: source } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', invoiceId)
      .eq('workspace_id', workspace.id)
      .single();

    if (!source) return { ok: false, error: 'Source invoice not found' };

    const { data: sourceItems } = await supabase
      .from('invoice_line_items')
      .select('*')
      .eq('invoice_id', source.id)
      .order('sort_order', { ascending: true });

    const issueDate = new Date().toISOString().split('T')[0];
    const dueDate = new Date(Date.now() + 14 * 86400_000).toISOString().split('T')[0];
    const invoiceNumber = `${workspace.invoice_prefix}${workspace.next_invoice_number}`;

    const { data: created, error: invErr } = await supabase
      .from('invoices')
      .insert({
        workspace_id: workspace.id,
        client_id: source.client_id,
        project_id: source.project_id,
        milestone_id: null,
        invoice_number: invoiceNumber,
        status: 'draft',
        currency: source.currency,
        base_currency: source.base_currency,
        fx_rate_to_base: source.fx_rate_to_base,
        issue_date: issueDate,
        due_date: dueDate,
        subtotal: source.subtotal,
        discount_type: source.discount_type,
        discount_value: source.discount_value,
        discount_amount: source.discount_amount,
        tax_label: source.tax_label,
        tax_rate: source.tax_rate,
        tax_amount: source.tax_amount,
        total_amount: source.total_amount,
        balance_due: source.total_amount,
        base_total_amount: source.base_total_amount,
        notes: source.notes,
        terms: source.terms,
      })
      .select('id')
      .single();

    if (invErr || !created) {
      return { ok: false, error: invErr?.message || 'Failed to duplicate invoice' };
    }

    if (sourceItems && sourceItems.length > 0) {
      await supabase.from('invoice_line_items').insert(
        sourceItems.map((li, idx) => ({
          workspace_id: workspace.id,
          invoice_id: created.id,
          title: li.title,
          description: li.description,
          quantity: li.quantity,
          unit_price: li.unit_price,
          tax_applicable: li.tax_applicable,
          sort_order: idx,
        }))
      );
    }

    await supabase
      .from('workspaces')
      .update({ next_invoice_number: workspace.next_invoice_number + 1 })
      .eq('id', workspace.id);

    revalidatePath('/invoices');
    return { ok: true, id: created.id, invoiceNumber };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to duplicate invoice' };
  }
}

export async function cloneAgreementVersionAction(agreementId: string) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();

    const { data: source } = await supabase
      .from('agreements')
      .select('*')
      .eq('id', agreementId)
      .eq('workspace_id', workspace.id)
      .single();

    if (!source) return { ok: false, error: 'Agreement not found' };

    const { data: created, error } = await supabase
      .from('agreements')
      .insert({
        workspace_id: workspace.id,
        project_id: source.project_id,
        client_id: source.client_id,
        title: `${source.title} (Revision)`,
        scope_markdown: source.scope_markdown,
        terms_markdown: source.terms_markdown,
        total_value: source.total_value,
        currency: source.currency,
        status: 'draft',
      })
      .select('id')
      .single();

    if (error || !created) return { ok: false, error: error?.message || 'Clone failed' };

    revalidatePath(`/projects/${source.project_id}`);
    return { ok: true, id: created.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to clone agreement' };
  }
}

export async function generateRetainerInvoiceAction(projectId: string) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();

    const { data: project } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .eq('workspace_id', workspace.id)
      .single();

    if (!project) return { ok: false, error: 'Project not found' };

    const issueDate = new Date().toISOString().split('T')[0];
    const dueDate = new Date(Date.now() + 14 * 86400_000).toISOString().split('T')[0];
    const invoiceNumber = `${workspace.invoice_prefix}${workspace.next_invoice_number}`;
    const amount = Number(project.budget || 0);

    const { data: created, error: invErr } = await supabase
      .from('invoices')
      .insert({
        workspace_id: workspace.id,
        client_id: project.client_id,
        project_id: project.id,
        invoice_number: invoiceNumber,
        status: 'draft',
        currency: project.currency,
        base_currency: workspace.default_currency,
        fx_rate_to_base: 1,
        issue_date: issueDate,
        due_date: dueDate,
        subtotal: amount,
        tax_label: workspace.tax_label,
        tax_rate: 0,
        total_amount: amount,
        balance_due: amount,
        base_total_amount: amount,
        notes: `Monthly retainer cycle for ${project.name}`,
      })
      .select('id')
      .single();

    if (invErr || !created) return { ok: false, error: invErr?.message || 'Failed to generate retainer invoice' };

    await supabase.from('invoice_line_items').insert({
      workspace_id: workspace.id,
      invoice_id: created.id,
      title: `${project.name} — Retainer Cycle`,
      description: `Billing cycle starting ${issueDate}`,
      quantity: 1,
      unit_price: amount,
      tax_applicable: true,
      sort_order: 0,
    });

    await supabase
      .from('workspaces')
      .update({ next_invoice_number: workspace.next_invoice_number + 1 })
      .eq('id', workspace.id);

    revalidatePath('/invoices');
    revalidatePath(`/projects/${project.id}`);
    revalidatePath('/dashboard');
    return { ok: true, id: created.id, invoiceNumber };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to generate retainer invoice' };
  }
}

export async function saveServicePresetsAction(presets: unknown[]) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const { error } = await supabase
      .from('workspaces')
      .update({ service_presets: presets })
      .eq('id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath('/settings');
    revalidatePath('/invoices/new');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not save presets' };
  }
}

export async function saveUiPreferencesAction(prefs: { accent: string; density: string }) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const { error } = await supabase
      .from('workspaces')
      .update({ ui_preferences: prefs })
      .eq('id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath('/settings');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not save UI preferences' };
  }
}

export async function toggleIntakeAction(enabled: boolean) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const { rawToken, tokenHash } = generatePortalToken(365);

    const { error } = await supabase
      .from('workspaces')
      .update({
        intake_enabled: enabled,
        ...(enabled ? { intake_token_hash: tokenHash } : {}),
      })
      .eq('id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath('/settings');
    return { ok: true, intakeToken: enabled ? rawToken : null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update intake settings' };
  }
}

export async function portalUploadSignaturePngAction(input: {
  token: string;
  agreement_id: string;
  data_url: string;
}) {
  try {
    if (!isSupabaseConfigured()) return { ok: true, stored: false };
    if (!input.data_url.startsWith('data:image/png;base64,')) {
      return { ok: false, error: 'Signature must be a valid PNG.' };
    }
    const base64 = input.data_url.replace('data:image/png;base64,', '');
    const buf = Buffer.from(base64, 'base64');
    if (buf.byteLength > 250 * 1024) {
      return { ok: false, error: 'Signature PNG exceeds 250 KB limit.' };
    }

    const admin = createAdminClient();
    const tokenHash = hashPortalToken(input.token);
    const { data: client } = await admin
      .from('clients')
      .select('id, workspace_id')
      .eq('portal_token_hash', tokenHash)
      .maybeSingle();

    if (!client) return { ok: false, error: 'Invalid portal token' };

    const { data: agreement } = await admin
      .from('agreements')
      .select('id, project_id')
      .eq('id', input.agreement_id)
      .eq('client_id', client.id)
      .single();

    if (!agreement) return { ok: false, error: 'Agreement not found' };

    const storagePath = `${client.workspace_id}/signature-${agreement.id}-${Date.now()}.png`;
    const { error: uploadErr } = await admin.storage
      .from('invoco-documents')
      .upload(storagePath, buf, { contentType: 'image/png', upsert: false });

    if (uploadErr) return { ok: false, error: uploadErr.message };

    await admin.from('documents').insert({
      workspace_id: client.workspace_id,
      project_id: agreement.project_id,
      client_id: client.id,
      title: `signature-${agreement.id}`,
      file_name: `signature-${agreement.id}.png`,
      storage_path: storagePath,
      mime_type: 'image/png',
      size_bytes: buf.byteLength,
      category: 'other',
      uploaded_by: 'client_portal',
      visible_in_portal: true,
    });

    return { ok: true, stored: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Signature upload failed' };
  }
}

const intakeSchema = z.object({
  token: z.string().min(6),
  honeypot: z.string().max(0).optional(),
  contact_name: z.string().trim().min(2).max(120),
  company_name: z.string().trim().min(2).max(160),
  contact_email: z.string().trim().email(),
  discord_handle: z.string().trim().max(80).optional(),
  preferred_currency: z.string().trim().length(3).default('USD'),
  project_title: z.string().trim().min(2).max(160),
  brief_scope: z.string().trim().min(10).max(4000),
  target_budget: z.coerce.number().min(0).default(0),
  timeline: z.string().trim().max(120).optional(),
});

export async function submitPublicIntakeAction(formData: FormData) {
  try {
    const hdrs = await headers();
    const ip = hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const now = Date.now();
    const recent = (intakeRateMap.get(ip) ?? []).filter((t) => now - t < 60_000);
    if (recent.length >= 5) {
      return { ok: false, error: 'Too many submissions. Please wait a minute and try again.' };
    }
    intakeRateMap.set(ip, [...recent, now]);

    const parsed = intakeSchema.parse({
      token: formData.get('token'),
      honeypot: String(formData.get('website') ?? ''),
      contact_name: formData.get('contact_name'),
      company_name: formData.get('company_name'),
      contact_email: formData.get('contact_email'),
      discord_handle: formData.get('discord_handle') || undefined,
      preferred_currency: formData.get('preferred_currency') || 'USD',
      project_title: formData.get('project_title'),
      brief_scope: formData.get('brief_scope'),
      target_budget: formData.get('target_budget') || 0,
      timeline: formData.get('timeline') || undefined,
    });

    if (!isSupabaseConfigured()) {
      return { ok: true, mode: 'demo' };
    }

    const admin = createAdminClient();
    const tokenHash = hashPortalToken(parsed.token);
    const { data: workspace } = await admin
      .from('workspaces')
      .select('id, brand_name, intake_enabled, discord_webhook_url')
      .eq('intake_token_hash', tokenHash)
      .eq('intake_enabled', true)
      .maybeSingle();

    if (!workspace) {
      return { ok: false, error: 'Intake form is disabled or invalid.' };
    }

    const { tokenHash: portalHash, expiresAt } = generatePortalToken(90);
    const { data: client, error: cliErr } = await admin
      .from('clients')
      .insert({
        workspace_id: workspace.id,
        company_name: parsed.company_name,
        contact_name: parsed.contact_name,
        contact_email: parsed.contact_email,
        preferred_currency: parsed.preferred_currency.toUpperCase(),
        status: 'lead',
        portal_token_hash: portalHash,
        portal_token_expires_at: expiresAt,
        notes: parsed.discord_handle ? `Discord: ${parsed.discord_handle}` : null,
      })
      .select('id')
      .single();

    if (cliErr || !client) return { ok: false, error: cliErr?.message || 'Failed to save lead' };

    const { error: projErr } = await admin.from('projects').insert({
      workspace_id: workspace.id,
      client_id: client.id,
      name: parsed.project_title,
      description: `${parsed.brief_scope}${parsed.timeline ? `\nTimeline: ${parsed.timeline}` : ''}`,
      budget: parsed.target_budget,
      currency: parsed.preferred_currency.toUpperCase(),
      status: 'planning',
    });

    if (projErr) return { ok: false, error: projErr.message };

    if (workspace.discord_webhook_url?.startsWith('https://discord.com/api/webhooks/')) {
      fetch(workspace.discord_webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          embeds: [
            {
              title: `New Intake Brief: ${parsed.project_title}`,
              description: parsed.brief_scope.slice(0, 400),
              color: 0x22d3ee,
              fields: [
                { name: 'Company', value: parsed.company_name, inline: true },
                { name: 'Contact', value: parsed.contact_name, inline: true },
                { name: 'Budget', value: `${parsed.preferred_currency} ${parsed.target_budget}`, inline: true },
              ],
            },
          ],
        }),
      }).catch(() => {});
    }

    return { ok: true, mode: 'live' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Intake submission failed' };
  }
}

