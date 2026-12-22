'use server';

import { revalidatePath } from 'next/cache';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { paymentRecordSchema, paymentVerifySchema } from '@/lib/validation';
import { assertTransition, FSM, PaymentStatus } from '@/lib/fsm';

export async function recordPaymentAction(formData: FormData | Record<string, unknown>) {
  try {
    const { user, workspace, supabase } = await requireWorkspaceContext();

    const raw =
      formData instanceof FormData
        ? {
            invoice_id: formData.get('invoice_id'),
            amount: formData.get('amount'),
            currency: formData.get('currency') || workspace.default_currency,
            method: formData.get('method') || 'bank_transfer',
            reference_number: formData.get('reference_number'),
            proof_document_id: formData.get('proof_document_id') || null,
            notes: formData.get('notes'),
            auto_verify: formData.get('auto_verify') === 'true',
          }
        : formData;

    const parsed = paymentRecordSchema.parse(raw);

    const { data: invoice } = await supabase
      .from('invoices')
      .select('id, client_id, currency')
      .eq('id', parsed.invoice_id)
      .eq('workspace_id', workspace.id)
      .single();

    if (!invoice) return { ok: false, error: 'Invoice not found' };

    const status: PaymentStatus = parsed.auto_verify ? 'verified' : 'pending_verification';

    const { data, error } = await supabase
      .from('payments')
      .insert({
        workspace_id: workspace.id,
        invoice_id: invoice.id,
        client_id: invoice.client_id,
        amount: parsed.amount,
        currency: parsed.currency || invoice.currency,
        method: parsed.method,
        reference_number: parsed.reference_number || null,
        proof_document_id: parsed.proof_document_id || null,
        status,
        verified_by: parsed.auto_verify ? user.id : null,
        verified_at: parsed.auto_verify ? new Date().toISOString() : null,
        notes: parsed.notes || null,
      })
      .select('id')
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath('/payments');
    revalidatePath(`/invoices/${invoice.id}`);
    revalidatePath('/invoices');
    revalidatePath('/dashboard');
    return { ok: true, id: data.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to record payment' };
  }
}

export async function verifyPaymentAction(input: {
  id: string;
  status: 'verified' | 'rejected';
  notes?: string | null;
}) {
  try {
    const { user, workspace, supabase } = await requireWorkspaceContext();
    const parsed = paymentVerifySchema.parse(input);

    const { data: current } = await supabase
      .from('payments')
      .select('id, invoice_id, status')
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id)
      .single();

    if (!current) return { ok: false, error: 'Payment not found' };
    assertTransition('Payment', FSM.payment, current.status as PaymentStatus, parsed.status);

    const { error } = await supabase
      .from('payments')
      .update({
        status: parsed.status,
        verified_by: user.id,
        verified_at: new Date().toISOString(),
        notes: parsed.notes ?? undefined,
      })
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/payments');
    revalidatePath(`/invoices/${current.invoice_id}`);
    revalidatePath('/invoices');
    revalidatePath('/dashboard');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to verify payment' };
  }
}

