'use server';

import { revalidatePath } from 'next/cache';
import { requireWorkspaceContext } from '@/lib/workspace-context';
import { workspaceUpdateSchema } from '@/lib/validation';

export async function updateWorkspaceAction(formData: FormData | Record<string, unknown>) {
  try {
    const { workspace, supabase } = await requireWorkspaceContext();

    const raw =
      formData instanceof FormData
        ? {
            name: formData.get('name'),
            brand_name: formData.get('brand_name'),
            default_currency: formData.get('default_currency'),
            tax_label: formData.get('tax_label'),
            default_tax_rate: formData.get('default_tax_rate'),
            gst_number: formData.get('gst_number'),
            invoice_prefix: formData.get('invoice_prefix'),
            next_invoice_number: formData.get('next_invoice_number'),
            discord_webhook_url: formData.get('discord_webhook_url'),
            bank_details_json: {
              bank_name: String(formData.get('bank_name') ?? ''),
              account_name: String(formData.get('account_name') ?? ''),
              account_number: String(formData.get('account_number') ?? ''),
              routing_number: String(formData.get('routing_number') ?? ''),
              ifsc_code: String(formData.get('ifsc_code') ?? ''),
            },
            payment_methods_json: {
              upi: String(formData.get('upi') ?? ''),
              paypal: String(formData.get('paypal') ?? ''),
              wise: String(formData.get('wise') ?? ''),
              stripe: String(formData.get('stripe') ?? ''),
              bank_transfer: String(formData.get('bank_transfer') ?? ''),
            },
          }
        : formData;

    const parsed = workspaceUpdateSchema.parse(raw);

    const { error } = await supabase
      .from('workspaces')
      .update({
        ...parsed,
        discord_webhook_url: parsed.discord_webhook_url || null,
      })
      .eq('id', workspace.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/settings');
    revalidatePath('/dashboard');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to update workspace' };
  }
}

