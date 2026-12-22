'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin';
import { hashPortalToken, isTokenExpired } from '@/lib/tokens';
import { hashAgreementSnapshot } from '@/lib/crypto';
import { assertTransition, FSM, ApprovalStatus, AgreementStatus } from '@/lib/fsm';
import {
  portalAgreementSignSchema,
  portalApprovalActionSchema,
  portalChangeRequestSchema,
  portalPaymentProofSchema,
} from '@/lib/validation';

async function resolveVerifiedPortalClient(rawToken: string) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured.');
  }
  const admin = createAdminClient();
  const tokenHash = hashPortalToken(rawToken);

  const { data: client, error } = await admin
    .from('clients')
    .select('*')
    .eq('portal_token_hash', tokenHash)
    .maybeSingle();

  if (error || !client) {
    throw new Error('Invalid or unrecognized client portal token.');
  }
  if (isTokenExpired(client.portal_token_expires_at)) {
    throw new Error('This portal link has expired. Please request a refreshed link.');
  }
  return { admin, client };
}

export async function portalReviewApprovalAction(input: {
  token: string;
  approval_id: string;
  decision: 'approved' | 'changes_requested';
  reviewer_name: string;
  feedback?: string | null;
}) {
  try {
    const parsed = portalApprovalActionSchema.parse(input);
    const { admin, client } = await resolveVerifiedPortalClient(parsed.token);

    const { data: approval } = await admin
      .from('approvals')
      .select('id, status, project_id')
      .eq('id', parsed.approval_id)
      .eq('client_id', client.id)
      .single();

    if (!approval) return { ok: false, error: 'Approval item not found for this client' };
    assertTransition('Approval', FSM.approval, approval.status as ApprovalStatus, parsed.decision);

    const { error } = await admin
      .from('approvals')
      .update({
        status: parsed.decision,
        reviewed_by: parsed.reviewer_name,
        reviewed_at: new Date().toISOString(),
        feedback: parsed.feedback || null,
      })
      .eq('id', parsed.approval_id)
      .eq('client_id', client.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/portal/${parsed.token}`);
    revalidatePath(`/projects/${approval.project_id}`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to submit review' };
  }
}

export async function portalSignAgreementAction(input: {
  token: string;
  agreement_id: string;
  signed_by_name: string;
  signed_by_email: string;
}) {
  try {
    const parsed = portalAgreementSignSchema.parse(input);
    const { admin, client } = await resolveVerifiedPortalClient(parsed.token);

    const { data: agreement } = await admin
      .from('agreements')
      .select('*')
      .eq('id', parsed.agreement_id)
      .eq('client_id', client.id)
      .single();

    if (!agreement) return { ok: false, error: 'Agreement not found for this client' };
    assertTransition('Agreement', FSM.agreement, agreement.status as AgreementStatus, 'signed');

    const snapshotHash = hashAgreementSnapshot({
      agreementId: agreement.id,
      title: agreement.title,
      scopeMarkdown: agreement.scope_markdown,
      termsMarkdown: agreement.terms_markdown,
      totalValue: Number(agreement.total_value),
      currency: agreement.currency,
      signedByName: parsed.signed_by_name,
      signedByEmail: parsed.signed_by_email,
    });

    const { error } = await admin
      .from('agreements')
      .update({
        status: 'signed',
        snapshot_hash: snapshotHash,
        signed_by_name: parsed.signed_by_name,
        signed_by_email: parsed.signed_by_email,
        signed_at: new Date().toISOString(),
      })
      .eq('id', agreement.id)
      .eq('client_id', client.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/portal/${parsed.token}`);
    revalidatePath(`/projects/${agreement.project_id}`);
    return { ok: true, snapshotHash };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to sign agreement' };
  }
}

export async function portalSubmitChangeRequestAction(input: {
  token: string;
  project_id: string;
  title: string;
  description: string;
}) {
  try {
    const parsed = portalChangeRequestSchema.parse(input);
    const { admin, client } = await resolveVerifiedPortalClient(parsed.token);

    const { data: project } = await admin
      .from('projects')
      .select('id, currency')
      .eq('id', parsed.project_id)
      .eq('client_id', client.id)
      .single();

    if (!project) return { ok: false, error: 'Project not found for this client' };

    const { error } = await admin.from('change_requests').insert({
      workspace_id: client.workspace_id,
      project_id: project.id,
      client_id: client.id,
      title: parsed.title,
      description: parsed.description,
      impact_amount: 0,
      impact_days: 0,
      currency: project.currency,
      status: 'submitted',
      requested_by: client.contact_name,
    });

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/portal/${parsed.token}`);
    revalidatePath(`/projects/${project.id}`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to submit change request' };
  }
}

export async function portalSubmitPaymentProofAction(input: {
  token: string;
  invoice_id: string;
  amount: number;
  method: 'upi' | 'bank_transfer' | 'paypal' | 'wise' | 'stripe' | 'crypto' | 'cash' | 'other';
  reference_number: string;
  notes?: string | null;
}) {
  try {
    const parsed = portalPaymentProofSchema.parse(input);
    const { admin, client } = await resolveVerifiedPortalClient(parsed.token);

    const { data: invoice } = await admin
      .from('invoices')
      .select('id, currency')
      .eq('id', parsed.invoice_id)
      .eq('client_id', client.id)
      .single();

    if (!invoice) return { ok: false, error: 'Invoice not found for this client' };

    const { error } = await admin.from('payments').insert({
      workspace_id: client.workspace_id,
      invoice_id: invoice.id,
      client_id: client.id,
      amount: parsed.amount,
      currency: invoice.currency,
      method: parsed.method,
      reference_number: parsed.reference_number,
      status: 'pending_verification',
      notes: parsed.notes || null,
    });

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/portal/${parsed.token}`);
    revalidatePath('/payments');
    revalidatePath(`/invoices/${invoice.id}`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to submit payment proof' };
  }
}

