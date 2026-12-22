import {
  Invoice,
  InvoiceFull,
  InvoiceInsert,
  InvoiceLineItem,
  PaymentTransaction,
  PaymentInsert,
} from '@/types/database';
import {
  MOCK_INVOICES,
  MOCK_CLIENTS,
  MOCK_LINE_ITEMS,
  MOCK_PROJECTS,
} from '@/lib/mock-data';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function getInvoices(): Promise<Invoice[]> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .order('issue_date', { ascending: false });

    if (error || !data || data.length === 0) {
      return MOCK_INVOICES;
    }
    return data as Invoice[];
  } catch {
    return MOCK_INVOICES;
  }
}

export async function getInvoiceById(id: string): Promise<InvoiceFull | null> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: inv, error } = await supabase
      .from('invoices')
      .select('*, client:clients(*), line_items:invoice_line_items(*), payments:payments_and_transactions(*), project:projects(id, name)')
      .eq('id', id)
      .single();

    if (error || !inv) {
      const mockInv = MOCK_INVOICES.find((i) => i.id === id);
      if (!mockInv) return null;
      const client = MOCK_CLIENTS.find((c) => c.id === mockInv.client_id) || MOCK_CLIENTS[0];
      const line_items = MOCK_LINE_ITEMS.filter((li) => li.invoice_id === id);
      const project = MOCK_PROJECTS.find((p) => p.id === mockInv.project_id) || null;
      return {
        ...mockInv,
        client,
        line_items,
        payments: [],
        project,
      };
    }
    return inv as unknown as InvoiceFull;
  } catch {
    const mockInv = MOCK_INVOICES.find((i) => i.id === id);
    if (!mockInv) return null;
    const client = MOCK_CLIENTS.find((c) => c.id === mockInv.client_id) || MOCK_CLIENTS[0];
    const line_items = MOCK_LINE_ITEMS.filter((li) => li.invoice_id === id);
    const project = MOCK_PROJECTS.find((p) => p.id === mockInv.project_id) || null;
    return {
      ...mockInv,
      client,
      line_items,
      payments: [],
      project,
    };
  }
}

export async function getInvoiceByPublicHash(hash: string): Promise<InvoiceFull | null> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: inv, error } = await supabase
      .from('invoices')
      .select('*, client:clients(*), line_items:invoice_line_items(*), payments:payments_and_transactions(*), project:projects(id, name)')
      .eq('public_share_hash', hash)
      .single();

    if (error || !inv) {
      const mockInv = MOCK_INVOICES.find((i) => i.public_share_hash === hash) || MOCK_INVOICES[0];
      const client = MOCK_CLIENTS.find((c) => c.id === mockInv.client_id) || MOCK_CLIENTS[0];
      const line_items = MOCK_LINE_ITEMS.filter((li) => li.invoice_id === mockInv.id);
      return {
        ...mockInv,
        client,
        line_items,
        payments: [],
        project: null,
      };
    }
    return inv as unknown as InvoiceFull;
  } catch {
    const mockInv = MOCK_INVOICES.find((i) => i.public_share_hash === hash) || MOCK_INVOICES[0];
    const client = MOCK_CLIENTS.find((c) => c.id === mockInv.client_id) || MOCK_CLIENTS[0];
    const line_items = MOCK_LINE_ITEMS.filter((li) => li.invoice_id === mockInv.id);
    return {
      ...mockInv,
      client,
      line_items,
      payments: [],
      project: null,
    };
  }
}

export async function recordPayment(payment: PaymentInsert): Promise<PaymentTransaction> {
  return {
    ...payment,
    id: `pay_${Date.now()}`,
    created_at: new Date().toISOString(),
  } as PaymentTransaction;
}

