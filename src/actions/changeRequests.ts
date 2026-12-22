'use server';

import { randomBytes, randomUUID } from 'crypto';
import { revalidatePath } from 'next/cache';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import {
  changeRequestCreateSchema,
  changeRequestDecisionSchema,
  changeRequestOwnerNoteSchema,
  changeRequestClientNoteSchema,
  changeRequestClientDeclineSchema,
  changeRequestClientApproveSchema,
} from '@/lib/validation';
import { assertTransition, FSM, ChangeRequestStatus } from '@/lib/fsm';
import { hashPortalToken, isTokenExpired } from '@/lib/tokens';
import { hashChangeRequestSnapshot } from '@/lib/crypto';
import { sanitizePlainText } from '@/lib/sanitize';
import { dispatchNotification } from '@/lib/notifications';

const MAX_NOTES_PER_CR = 30;

export interface ChangeRequestNote {
  id: string;
  author_role: 'client' | 'owner';
  author_name: string;
  author_email: string;
  body: string;
  created_at: string;
}

export async function createChangeRequestAction(
  formData: FormData | Record<string, unknown>,
  options?: { initialStatus?: 'draft' | 'submitted' }
) {
  try {
    let raw: Record<string, unknown>;
    if (formData instanceof FormData) {
      let scopeItems: unknown[] = [];
      const rawScope = formData.get('scope_items');
      if (typeof rawScope === 'string' && rawScope.trim()) {
        try {
          scopeItems = JSON.parse(rawScope);
        } catch {
          scopeItems = [];
        }
      }
      raw = {
        project_id: formData.get('project_id'),
        client_id: formData.get('client_id'),
        title: formData.get('title'),
        description: formData.get('description'),
        reason: formData.get('reason') || 'Scope Addition',
        agreement_id: formData.get('agreement_id') || null,
        scope_items: scopeItems,
        impact_amount: formData.get('impact_amount') || 0,
        impact_days: formData.get('impact_days') || 0,
        currency: formData.get('currency') || 'USD',
        requested_by: formData.get('requested_by') || 'owner',
      };
    } else {
      raw = formData;
    }

    const parsed = changeRequestCreateSchema.parse(raw);

    if (!isSupabaseConfigured()) {
      return {
        ok: true,
        id: '77777777-7777-4777-8777-777777777701',
        changeNumber: 'CR-001',
      };
    }

    const { workspace, supabase } = await requireWorkspaceContext();

    // Fetch project baseline & count existing CRs for change_number
    const [{ data: project }, { count }] = await Promise.all([
      supabase
        .from('projects')
        .select('budget, target_end_date')
        .eq('id', parsed.project_id)
        .eq('workspace_id', workspace.id)
        .single(),
      supabase
        .from('change_requests')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', workspace.id),
    ]);

    const seq = (count ?? 0) + 1;
    const changeNumber = `CR-${String(seq).padStart(3, '0')}`;
    const status: ChangeRequestStatus = options?.initialStatus ?? 'submitted';

    const insertPayload: Record<string, unknown> = {
      workspace_id: workspace.id,
      project_id: parsed.project_id,
      client_id: parsed.client_id,
      title: parsed.title,
      description: parsed.description,
      impact_amount: parsed.impact_amount,
      impact_days: parsed.impact_days,
      currency: parsed.currency,
      requested_by: parsed.requested_by,
      status,
      change_number: changeNumber,
      reason: parsed.reason,
      agreement_id: parsed.agreement_id || null,
      scope_items: parsed.scope_items,
      baseline_total: project?.budget ?? 0,
      baseline_due_date: project?.target_end_date ?? null,
    };

    let { data, error } = await supabase
      .from('change_requests')
      .insert(insertPayload)
      .select('id')
      .single();

    // Graceful fallback if migration 005 columns have not been applied yet
    if (error && error.message?.toLowerCase().includes('column')) {
      const fallbackPayload = {
        workspace_id: workspace.id,
        project_id: parsed.project_id,
        client_id: parsed.client_id,
        title: parsed.title,
        description: parsed.description,
        impact_amount: parsed.impact_amount,
        impact_days: parsed.impact_days,
        currency: parsed.currency,
        requested_by: parsed.requested_by,
        status,
      };
      const retry = await supabase
        .from('change_requests')
        .insert(fallbackPayload)
        .select('id')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      return { ok: false, error: error?.message || 'Failed to create change request' };
    }

    revalidatePath('/change-requests');
    revalidatePath(`/projects/${parsed.project_id}`);
    return { ok: true, id: data.id, changeNumber };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to create change request',
    };
  }
}

export async function sendChangeRequestLinkAction(id: string, ttlDays = 30) {
  try {
    if (!isSupabaseConfigured()) {
      return {
        ok: true,
        rawToken: 'demo-cr-token',
        sharePath: '/change-order/demo-cr-token',
        changeNumber: 'CR-001',
        expiresAt: new Date(Date.now() + ttlDays * 86400_000).toISOString(),
      };
    }

    const { workspace, supabase } = await requireWorkspaceContext();

    const { data: cr, error: crErr } = await supabase
      .from('change_requests')
      .select('*')
      .eq('id', id)
      .eq('workspace_id', workspace.id)
      .single();

    if (crErr || !cr) {
      return { ok: false, error: 'Change request not found' };
    }

    if (cr.status === 'approved' || cr.status === 'billed') {
      return { ok: false, error: 'This change request is already finalized.' };
    }

    // Transition draft -> submitted (or rejected -> draft -> submitted if re-sending)
    if (cr.status === 'draft') {
      assertTransition('ChangeRequest', FSM.changeRequest, 'draft', 'submitted');
    }

    const [{ data: project }, { data: agreements }, { count }] = await Promise.all([
      supabase
        .from('projects')
        .select('id, name, budget, target_end_date')
        .eq('id', cr.project_id)
        .single(),
      supabase
        .from('agreements')
        .select('*')
        .eq('project_id', cr.project_id)
        .order('created_at', { ascending: false }),
      supabase
        .from('change_requests')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', workspace.id),
    ]);

    const agreementList = agreements ?? [];
    const targetAgreement =
      (cr.agreement_id && agreementList.find((a) => a.id === cr.agreement_id)) ||
      agreementList.find((a) => a.status === 'signed') ||
      agreementList.find((a) => a.status === 'sent') ||
      agreementList[0] ||
      null;

    const changeNumber = cr.change_number || `CR-${String(count ?? 1).padStart(3, '0')}`;
    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = hashPortalToken(rawToken);
    const expiresAt = new Date(Date.now() + ttlDays * 86400_000).toISOString();

    const contractSnapshot = targetAgreement
      ? {
          agreement_id: targetAgreement.id,
          title: targetAgreement.title,
          version: 1,
          scope_markdown: targetAgreement.scope_markdown,
          terms_markdown: targetAgreement.terms_markdown,
          total_value: Number(targetAgreement.total_value ?? 0),
          currency: targetAgreement.currency,
          signed_at: targetAgreement.signed_at,
          signed_by_name: targetAgreement.signed_by_name,
        }
      : null;

    const { error: updErr } = await supabase
      .from('change_requests')
      .update({
        status: 'submitted',
        change_number: changeNumber,
        baseline_total: cr.baseline_total ?? project?.budget ?? 0,
        baseline_due_date: cr.baseline_due_date ?? project?.target_end_date ?? null,
        agreement_id: cr.agreement_id ?? targetAgreement?.id ?? null,
        previous_contract_snapshot: cr.previous_contract_snapshot ?? contractSnapshot,
        public_token_hash: tokenHash,
        token_expires_at: expiresAt,
        sent_at: cr.sent_at ?? new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', cr.id)
      .eq('workspace_id', workspace.id);

    if (updErr) {
      if (updErr.message?.toLowerCase().includes('column')) {
        return {
          ok: false,
          error:
            'Database columns missing. Please run supabase/migrations/005_change_request_client_review.sql in Supabase SQL Editor.',
        };
      }
      return { ok: false, error: updErr.message };
    }

    revalidatePath('/change-requests');
    revalidatePath(`/change-requests/${cr.id}`);
    revalidatePath(`/projects/${cr.project_id}`);

    return {
      ok: true,
      rawToken,
      sharePath: `/change-order/${rawToken}`,
      changeNumber,
      expiresAt,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to generate client review link',
    };
  }
}

export async function decideChangeRequestAction(input: {
  id: string;
  status: 'approved' | 'rejected' | 'billed';
  approved_by?: string;
}) {
  try {
    const parsed = changeRequestDecisionSchema.parse(input);
    if (!isSupabaseConfigured()) {
      return { ok: true };
    }

    const { workspace, supabase } = await requireWorkspaceContext();

    const { data: current } = await supabase
      .from('change_requests')
      .select('id, project_id, status')
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id)
      .single();

    if (!current) return { ok: false, error: 'Change request not found' };
    assertTransition(
      'ChangeRequest',
      FSM.changeRequest,
      current.status as ChangeRequestStatus,
      parsed.status
    );

    const { error } = await supabase
      .from('change_requests')
      .update({
        status: parsed.status,
        approved_by: parsed.approved_by ?? 'owner',
        approved_at: parsed.status === 'approved' ? new Date().toISOString() : null,
      })
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath('/change-requests');
    revalidatePath(`/change-requests/${parsed.id}`);
    revalidatePath(`/projects/${current.project_id}`);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to update change request',
    };
  }
}

export async function replyChangeRequestNoteAction(input: { id: string; body: string }) {
  try {
    const parsed = changeRequestOwnerNoteSchema.parse(input);
    const cleanBody = sanitizePlainText(parsed.body, 2000);
    if (!cleanBody) return { ok: false, error: 'Note cannot be empty' };

    if (!isSupabaseConfigured()) {
      return {
        ok: true,
        note: {
          id: randomUUID(),
          author_role: 'owner' as const,
          author_name: 'ACROSS / Discord Studio',
          author_email: 'hello@yourdomain.com',
          body: cleanBody,
          created_at: new Date().toISOString(),
        },
      };
    }

    const { workspace, supabase } = await requireWorkspaceContext();

    const { data: cr } = await supabase
      .from('change_requests')
      .select('id, project_id, client_notes')
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id)
      .single();

    if (!cr) return { ok: false, error: 'Change request not found' };

    const existing: ChangeRequestNote[] = Array.isArray(cr.client_notes) ? cr.client_notes : [];
    if (existing.length >= MAX_NOTES_PER_CR) {
      return { ok: false, error: 'Note thread limit reached for this change request.' };
    }

    const newNote: ChangeRequestNote = {
      id: randomUUID(),
      author_role: 'owner',
      author_name: workspace.brand_name || workspace.name || 'Studio Owner',
      author_email: (workspace as { contact_email?: string | null }).contact_email || '',
      body: cleanBody,
      created_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('change_requests')
      .update({
        client_notes: [...existing, newNote],
        updated_at: new Date().toISOString(),
      })
      .eq('id', cr.id)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };
    revalidatePath(`/change-requests/${cr.id}`);
    return { ok: true, note: newNote };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to post reply' };
  }
}

// ============================================================================
// PUBLIC TOKEN-VERIFIED CLIENT ACTIONS (zero anon RLS, strictly admin client)
// ============================================================================

export async function addClientChangeRequestNoteAction(input: {
  token: string;
  author_name?: string;
  author_email?: string;
  body: string;
}) {
  try {
    const parsed = changeRequestClientNoteSchema.parse(input);
    const cleanBody = sanitizePlainText(parsed.body, 2000);
    if (!cleanBody) return { ok: false, error: 'Please enter a valid note.' };

    if (!isSupabaseConfigured()) {
      const note: ChangeRequestNote = {
        id: randomUUID(),
        author_role: 'client',
        author_name: sanitizePlainText(parsed.author_name || 'Client', 120) || 'Client',
        author_email: parsed.author_email || '',
        body: cleanBody,
        created_at: new Date().toISOString(),
      };
      return { ok: true, note };
    }

    const admin = createAdminClient();
    const tokenHash = hashPortalToken(parsed.token);
    const { data: cr } = await admin
      .from('change_requests')
      .select('*')
      .eq('public_token_hash', tokenHash)
      .maybeSingle();

    if (!cr || isTokenExpired(cr.token_expires_at)) {
      return { ok: false, error: 'This review link is invalid or has expired.' };
    }

    const existing: ChangeRequestNote[] = Array.isArray(cr.client_notes) ? cr.client_notes : [];
    if (existing.length >= MAX_NOTES_PER_CR) {
      return { ok: false, error: 'Maximum note limit reached on this change request.' };
    }

    const [{ data: client }, { data: workspace }] = await Promise.all([
      admin.from('clients').select('contact_name, contact_email, company_name').eq('id', cr.client_id).single(),
      admin.from('workspaces').select('discord_webhook_url, brand_name').eq('id', cr.workspace_id).single(),
    ]);

    const newNote: ChangeRequestNote = {
      id: randomUUID(),
      author_role: 'client',
      author_name:
        sanitizePlainText(parsed.author_name, 120) || client?.contact_name || 'Client',
      author_email: parsed.author_email || client?.contact_email || '',
      body: cleanBody,
      created_at: new Date().toISOString(),
    };

    const { error } = await admin
      .from('change_requests')
      .update({
        client_notes: [...existing, newNote],
        updated_at: new Date().toISOString(),
      })
      .eq('id', cr.id);

    if (error) return { ok: false, error: error.message };

    if (workspace?.discord_webhook_url) {
      await dispatchNotification({
        recipientEmail: '',
        recipientName: newNote.author_name,
        companyName: client?.company_name || 'Client',
        subject: `New Note on ${cr.change_number || 'Change Request'}: ${cr.title}`,
        message: cleanBody,
        discordWebhookUrl: workspace.discord_webhook_url,
      });
    }

    revalidatePath(`/change-order/${parsed.token}`);
    revalidatePath(`/change-requests/${cr.id}`);
    return { ok: true, note: newNote };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to save note' };
  }
}

export async function declineClientChangeRequestAction(input: {
  token: string;
  author_name?: string;
  author_email?: string;
  note: string;
}) {
  try {
    const parsed = changeRequestClientDeclineSchema.parse(input);
    const cleanNote = sanitizePlainText(parsed.note, 2000);
    if (!cleanNote) return { ok: false, error: 'Please explain why you are declining.' };

    if (!isSupabaseConfigured()) {
      return { ok: true, status: 'rejected' as const, decisionNote: cleanNote };
    }

    const admin = createAdminClient();
    const tokenHash = hashPortalToken(parsed.token);
    const { data: cr } = await admin
      .from('change_requests')
      .select('*')
      .eq('public_token_hash', tokenHash)
      .maybeSingle();

    if (!cr || isTokenExpired(cr.token_expires_at)) {
      return { ok: false, error: 'This review link is invalid or has expired.' };
    }

    if (cr.status !== 'submitted') {
      return { ok: false, error: `This change request has already been ${cr.status}.` };
    }

    assertTransition('ChangeRequest', FSM.changeRequest, 'submitted', 'rejected');

    const [{ data: client }, { data: workspace }] = await Promise.all([
      admin.from('clients').select('contact_name, contact_email, company_name').eq('id', cr.client_id).single(),
      admin.from('workspaces').select('discord_webhook_url').eq('id', cr.workspace_id).single(),
    ]);

    const actorName =
      sanitizePlainText(parsed.author_name, 120) || client?.contact_name || 'Client';
    const actorEmail = parsed.author_email || client?.contact_email || '';

    const existingNotes: ChangeRequestNote[] = Array.isArray(cr.client_notes)
      ? cr.client_notes
      : [];
    const declineNoteEntry: ChangeRequestNote = {
      id: randomUUID(),
      author_role: 'client',
      author_name: actorName,
      author_email: actorEmail,
      body: `[Declined] ${cleanNote}`,
      created_at: new Date().toISOString(),
    };

    const { error } = await admin
      .from('change_requests')
      .update({
        status: 'rejected',
        client_decision_note: cleanNote,
        client_notes: [...existingNotes, declineNoteEntry],
        updated_at: new Date().toISOString(),
      })
      .eq('id', cr.id)
      .eq('status', 'submitted');

    if (error) return { ok: false, error: error.message };

    await admin.from('approvals').insert({
      workspace_id: cr.workspace_id,
      project_id: cr.project_id,
      client_id: cr.client_id,
      title: `${cr.change_number ? `${cr.change_number}: ` : ''}${cr.title}`,
      notes: cleanNote,
      status: 'changes_requested',
      reviewed_by: `${actorName}${actorEmail ? ` (${actorEmail})` : ''}`,
      reviewed_at: new Date().toISOString(),
    });

    if (workspace?.discord_webhook_url) {
      await dispatchNotification({
        recipientEmail: '',
        recipientName: actorName,
        companyName: client?.company_name || 'Client',
        subject: `Change Request Declined: ${cr.change_number || ''} ${cr.title}`,
        message: cleanNote,
        discordWebhookUrl: workspace.discord_webhook_url,
      });
    }

    revalidatePath(`/change-order/${parsed.token}`);
    revalidatePath(`/change-requests/${cr.id}`);
    revalidatePath(`/projects/${cr.project_id}`);
    return { ok: true, status: 'rejected' as const, decisionNote: cleanNote };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to decline change request',
    };
  }
}

export async function approveClientChangeRequestAction(input: {
  token: string;
  signed_by_name: string;
  signed_by_email: string;
  signature_text?: string;
  note?: string;
  consent: true;
}) {
  try {
    const parsed = changeRequestClientApproveSchema.parse(input);
    const cleanNote = sanitizePlainText(parsed.note, 2000);
    const signerName = sanitizePlainText(parsed.signed_by_name, 120);
    const signerEmail = parsed.signed_by_email.trim().toLowerCase();

    if (!isSupabaseConfigured()) {
      const sha = hashChangeRequestSnapshot({
        changeRequestId: '77777777-7777-4777-8777-777777777701',
        changeNumber: 'CR-001',
        title: 'Add Stripe Subscription Role Sync',
        description: 'Sync active Stripe customer tiers directly to Discord VIP roles via webhook.',
        impactAmount: 650,
        impactDays: 4,
        currency: 'USD',
        signedByName: signerName,
        signedByEmail: signerEmail,
      });
      return {
        ok: true,
        status: 'approved' as const,
        sha256: sha,
        approvedAt: new Date().toISOString(),
      };
    }

    const admin = createAdminClient();
    const tokenHash = hashPortalToken(parsed.token);
    const { data: cr } = await admin
      .from('change_requests')
      .select('*')
      .eq('public_token_hash', tokenHash)
      .maybeSingle();

    if (!cr || isTokenExpired(cr.token_expires_at)) {
      return { ok: false, error: 'This review link is invalid or has expired.' };
    }

    if (cr.status === 'approved') {
      return {
        ok: true,
        status: 'approved' as const,
        sha256: cr.content_sha256,
        approvedAt: cr.approved_at,
      };
    }

    if (cr.status !== 'submitted') {
      return { ok: false, error: `This change request has already been ${cr.status}.` };
    }

    const sha256 = hashChangeRequestSnapshot({
      changeRequestId: cr.id,
      changeNumber: cr.change_number || cr.id.slice(0, 8),
      title: cr.title,
      description: cr.description,
      impactAmount: Number(cr.impact_amount || 0),
      impactDays: Number(cr.impact_days || 0),
      currency: cr.currency,
      signedByName: signerName,
      signedByEmail: signerEmail,
    });

    // Call atomic row-locked RPC first
    const { error: rpcError } = await admin.rpc('approve_change_request_atomic', {
      p_change_request_id: cr.id,
      p_signed_by_name: signerName,
      p_signed_by_email: signerEmail,
      p_content_sha256: sha256,
      p_decision_note: cleanNote || null,
    });

    if (rpcError) {
      // Fallback if migration 005 RPC isn't installed yet
      if (rpcError.message?.toLowerCase().includes('function')) {
        const now = new Date().toISOString();
        const { error: updErr } = await admin
          .from('change_requests')
          .update({
            status: 'approved',
            approved_by: signerName,
            approved_at: now,
            updated_at: now,
          })
          .eq('id', cr.id)
          .eq('status', 'submitted');

        if (updErr) return { ok: false, error: updErr.message };

        const { data: proj } = await admin
          .from('projects')
          .select('budget')
          .eq('id', cr.project_id)
          .single();

        if (proj) {
          await admin
            .from('projects')
            .update({
              budget: Math.max(0, Number(proj.budget || 0) + Number(cr.impact_amount || 0)),
              updated_at: now,
            })
            .eq('id', cr.project_id);
        }
      } else {
        return { ok: false, error: rpcError.message };
      }
    }

    // Append optional note to client_notes if provided
    if (cleanNote) {
      const existingNotes: ChangeRequestNote[] = Array.isArray(cr.client_notes)
        ? cr.client_notes
        : [];
      await admin
        .from('change_requests')
        .update({
          client_notes: [
            ...existingNotes,
            {
              id: randomUUID(),
              author_role: 'client',
              author_name: signerName,
              author_email: signerEmail,
              body: `[Approved] ${cleanNote}`,
              created_at: new Date().toISOString(),
            },
          ],
        })
        .eq('id', cr.id);
    }

    const [{ data: client }, { data: workspace }] = await Promise.all([
      admin.from('clients').select('company_name').eq('id', cr.client_id).single(),
      admin.from('workspaces').select('discord_webhook_url').eq('id', cr.workspace_id).single(),
    ]);

    if (workspace?.discord_webhook_url) {
      await dispatchNotification({
        recipientEmail: '',
        recipientName: signerName,
        companyName: client?.company_name || 'Client',
        subject: `Change Request Approved: ${cr.change_number || ''} ${cr.title}`,
        message: `Signed by ${signerName} (${signerEmail}). SHA-256: ${sha256.slice(0, 12)}...`,
        amountDue: Number(cr.impact_amount || 0),
        currency: cr.currency,
        discordWebhookUrl: workspace.discord_webhook_url,
      });
    }

    revalidatePath(`/change-order/${parsed.token}`);
    revalidatePath(`/change-requests/${cr.id}`);
    revalidatePath(`/projects/${cr.project_id}`);
    return {
      ok: true,
      status: 'approved' as const,
      sha256,
      approvedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to approve change request',
    };
  }
}
