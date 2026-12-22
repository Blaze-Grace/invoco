'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Download, Eye, Check, X, CreditCard } from 'lucide-react';
import { verifyPaymentAction } from '@/actions/payments';
import { formatMoney } from '@/lib/money';
import { PageHeader } from '@/components/ui/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable, DataTableHead, DataTableBody, DataTableRow } from '@/components/ui/data-table';
import { CopyButton } from '@/components/ui/copy-button';
import { Modal } from '@/components/ui/modal';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/ui/toast';
import { buildSafeCsv } from '@/lib/csv';

export function PaymentsLedgerClient({
  payments,
  invoices,
  clients,
}: {
  payments: any[];
  invoices: any[];
  clients: any[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [proofDocId, setProofDocId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const pendingPayments = payments.filter((p) => p.status === 'pending_verification');

  async function decide(id: string, status: 'verified' | 'rejected') {
    setLoadingId(id);
    const res = await verifyPaymentAction({ id, status });
    setLoadingId(null);
    if (!res.ok) {
      toast({ title: 'Verification failed', description: res.error, tone: 'error' });
    } else {
      toast({ title: `Payment ${status}`, tone: status === 'verified' ? 'success' : 'info' });
      router.refresh();
    }
  }

  function exportCsv() {
    const headers = ['Invoice', 'Client', 'Method', 'Reference', 'Amount', 'Currency', 'Status'];
    const rows = payments.map((p) => {
      const inv = invoices.find((i) => i.id === p.invoice_id);
      const client = clients.find((c) => c.id === p.client_id);
      return [
        inv?.invoice_number ?? '',
        client?.company_name ?? '',
        p.method,
        p.reference_number ?? '',
        p.amount,
        p.currency,
        p.status,
      ];
    });
    const a = document.createElement('a');
    a.href = buildSafeCsv(headers, rows);
    a.download = `invoco_payments_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast({ title: 'Payments CSV exported', tone: 'success' });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Payments"
        title={`Payments (${payments.length})`}
        subtitle="Review payment proofs uploaded by clients and track received funds."
        actions={
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </Button>
        }
      />

      {/* Pending Verification Attention Section */}
      {pendingPayments.length > 0 && (
        <GlassCard className="p-5 border-amber-400/30 bg-amber-500/[0.04] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-amber-700">
              Pending Verification ({pendingPayments.length})
            </h2>
            <span className="text-[11px] font-mono text-amber-700/80">
              Client proof submissions awaiting review
            </span>
          </div>

          <div className="space-y-2.5">
            {pendingPayments.map((pay) => {
              const inv = invoices.find((i) => i.id === pay.invoice_id);
              const client = clients.find((c) => c.id === pay.client_id);

              return (
                <div
                  key={pay.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-[#F7F8FA] border border-slate-200"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold text-slate-900">
                        {inv?.invoice_number ?? 'Invoice'}
                      </span>
                      <span className="text-xs text-slate-600">{client?.company_name}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px] text-slate-900 uppercase">
                        {pay.method}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-slate-400">
                      Ref: {pay.reference_number || 'N/A'} ·{' '}
                      <strong className="text-slate-900">
                        {formatMoney(Number(pay.amount), pay.currency)}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {pay.proof_document_id && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setProofDocId(pay.proof_document_id)}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Proof
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="success"
                      loading={loadingId === pay.id}
                      onClick={() => decide(pay.id, 'verified')}
                    >
                      <Check className="w-3.5 h-3.5" />
                      Verify
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      loading={loadingId === pay.id}
                      onClick={() => decide(pay.id, 'rejected')}
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* Full Ledger */}
      {payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payments recorded yet"
          description="Record a payment from an invoice or wait for a client to submit proof via the portal."
        />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="p-3.5">Invoice</th>
              <th className="p-3.5">Client</th>
              <th className="p-3.5">Method</th>
              <th className="p-3.5">Reference / UTR</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Amount</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {payments.map((pay) => {
              const inv = invoices.find((i) => i.id === pay.invoice_id);
              const client = clients.find((c) => c.id === pay.client_id);

              return (
                <DataTableRow key={pay.id}>
                  <td className="p-3.5 font-mono font-semibold text-slate-900">
                    {inv ? (
                      <Link href={`/invoices/${inv.id}`} className="hover:text-slate-900">
                        {inv.invoice_number}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="p-3.5 text-xs text-slate-600">{client?.company_name ?? '—'}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[11px] uppercase text-slate-600">
                      {pay.method}
                    </span>
                  </td>
                  <td className="p-3.5">
                    {pay.reference_number ? (
                      <CopyButton value={pay.reference_number} label={pay.reference_number} />
                    ) : (
                      <span className="text-xs font-mono text-slate-400">—</span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <StatusBadge status={pay.status} />
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatMoney(Number(pay.amount), pay.currency)}
                  </td>
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
      )}

      <Modal
        open={Boolean(proofDocId)}
        onClose={() => setProofDocId(null)}
        title="Payment Proof"
        description="Served via short-lived signed Supabase Storage URL."
      >
        {proofDocId && (
          <div className="space-y-4">
            <iframe
              src={`/api/documents/${proofDocId}/download`}
              className="w-full h-80 rounded-lg border border-slate-200 bg-[#F7F8FA]"
              title="Payment Proof Preview"
            />
            <div className="flex justify-end">
              <a
                href={`/api/documents/${proofDocId}/download`}
                target="_blank"
                rel="noreferrer"
              >
                <Button size="sm" variant="secondary">Open in New Tab</Button>
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

