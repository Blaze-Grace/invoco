'use server';

import { revalidatePath } from 'next/cache';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { invoiceCreateSchema, invoiceStatusSchema } from '@/lib/validation';
import { calculateInvoiceTotals } from '@/lib/money';
import { getFxRate } from '@/lib/fx';
import { assertTransition, FSM, InvoiceStatus } from '@/lib/fsm';
import { dispatchNotification } from '@/lib/notifications';

export async function createInvoiceAction(input: Record<string, unknown>) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const parsed = invoiceCreateSchema.parse(input);

    const fxRate =
      parsed.fx_rate_to_base ??
      (await getFxRate(parsed.currency, workspace.default_currency)).rate;

    const totals = calculateInvoiceTotals({
      lineItems: parsed.line_items,
      discountType: parsed.discount_type ?? null,
      discountValue: parsed.discount_value,
      taxRate: parsed.tax_rate,
      currency: parsed.currency,
    });

    const invoiceNumber =
      parsed.invoice_number ||
      `${workspace.invoice_prefix}${workspace.next_invoice_number}`;

    const { data: invoice, error: invErr } = await supabase
      .from('invoices')
      .insert({
        workspace_id: workspace.id,
        client_id: parsed.client_id,
        project_id: parsed.project_id || null,
        milestone_id: parsed.milestone_id || null,
        invoice_number: invoiceNumber,
        status: 'draft',
        currency: parsed.currency,
        base_currency: workspace.default_currency,
        fx_rate_to_base: fxRate,
        issue_date: parsed.issue_date,
        due_date: parsed.due_date,
        subtotal: totals.subtotal,
        discount_type: parsed.discount_type || null,
        discount_value: parsed.discount_value,
        discount_amount: totals.discountAmount,
        tax_label: parsed.tax_label,
        tax_rate: parsed.tax_rate,
        tax_amount: totals.taxAmount,
        total_amount: totals.totalAmount,
        balance_due: totals.totalAmount,
        base_total_amount: Number((totals.totalAmount * fxRate).toFixed(2)),
        notes: parsed.notes || null,
        terms: parsed.terms || null,
      })
      .select('id')
      .single();

    if (invErr || !invoice) {
      return { ok: false, error: invErr?.message || 'Failed to create invoice' };
    }

    const lineRows = parsed.line_items.map((li, idx) => ({
      workspace_id: workspace.id,
      invoice_id: invoice.id,
      title: li.title,
      description: li.description || null,
      quantity: li.quantity,
      unit_price: li.unit_price,
      tax_applicable: li.tax_applicable,
      sort_order: idx,
    }));

    const { error: liErr } = await supabase.from('invoice_line_items').insert(lineRows);
    if (liErr) {
      // Clean up orphaned invoice header if line items failed to insert
      await supabase.from('invoices').delete().eq('id', invoice.id).eq('workspace_id', workspace.id);
      return { ok: false, error: liErr.message };
    }

    if (!parsed.invoice_number) {
      await supabase
        .from('workspaces')
        .update({ next_invoice_number: workspace.next_invoice_number + 1 })
        .eq('id', workspace.id);
    }

    revalidatePath('/invoices');
    revalidatePath('/dashboard');
    return { ok: true, id: invoice.id, invoiceNumber };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to create invoice' };
  }
}

export async function updateInvoiceStatusAction(input: { id: string; status: InvoiceStatus }) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const parsed = invoiceStatusSchema.parse(input);

    const { data: current } = await supabase
      .from('invoices')
      .select(`
        id, invoice_number, status, balance_due, currency, due_date,
        client:clients ( company_name, contact_name, contact_email )
      `)
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id)
      .single();

    if (!current) return { ok: false, error: 'Invoice not found' };
    assertTransition('Invoice', FSM.invoice, current.status as InvoiceStatus, parsed.status);

    const { error } = await supabase
      .from('invoices')
      .update({
        status: parsed.status,
        paid_at: parsed.status === 'paid' ? new Date().toISOString() : undefined,
      })
      .eq('id', parsed.id)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    let notificationResult = null;
    if (parsed.status === 'sent') {
      const client = Array.isArray(current.client) ? current.client[0] : current.client;
      if (client) {
        notificationResult = await dispatchNotification({
          recipientEmail: client.contact_email,
          recipientName: client.contact_name,
          companyName: client.company_name,
          subject: `[${workspace.brand_name}] Invoice ${current.invoice_number}`,
          message: `Your invoice ${current.invoice_number} has been issued and is ready for review/payment.`,
          invoiceNumber: current.invoice_number,
          amountDue: Number(current.balance_due),
          currency: current.currency,
          dueDate: current.due_date,
          discordWebhookUrl: workspace.discord_webhook_url,
        });
      }
    }

    revalidatePath('/invoices');
    revalidatePath(`/invoices/${parsed.id}`);
    revalidatePath('/dashboard');
    return { ok: true, notification: notificationResult };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update invoice status' };
  }
}

export async function deleteDraftInvoiceAction(id: string) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();
    const { data: inv } = await supabase
      .from('invoices')
      .select('id, status')
      .eq('id', id)
      .eq('workspace_id', workspace.id)
      .single();

    if (!inv) return { ok: false, error: 'Invoice not found' };
    if (inv.status !== 'draft') {
      return { ok: false, error: 'Only draft invoices can be deleted. Void sent invoices instead.' };
    }

    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', id)
      .eq('workspace_id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/invoices');
    revalidatePath('/dashboard');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete draft invoice' };
  }
}

