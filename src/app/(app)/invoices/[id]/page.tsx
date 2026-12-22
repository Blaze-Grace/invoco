import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { getWorkspaceData } from '@/lib/app-data';
import { formatMoney } from '@/lib/money';
import { InvoiceDetailActions } from '@/components/wireframe/invoice-detail-actions';
import { InvoiceStatus } from '@/lib/fsm';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { DataTable, DataTableHead, DataTableBody, DataTableRow } from '@/components/ui/data-table';

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getWorkspaceData();
  const invoice = data.invoices.find((i) => i.id === id);

  if (!invoice) notFound();

  const client = data.clients.find((c) => c.id === invoice.client_id);
  const lineItems = data.lineItems.filter((li) => li.invoice_id === invoice.id);
  const payments = data.payments.filter((p) => p.invoice_id === invoice.id);

  const total = Number(invoice.total_amount || 0);
  const paid = Number(invoice.amount_paid || 0);
  const paidPct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/invoices"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Invoices
        </Link>

        <GlassCard accentTop className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-semibold font-mono text-slate-900">
                  {invoice.invoice_number}
                </h1>
                <StatusBadge status={invoice.status} />
              </div>
              <p className="text-xs text-[#6B7280]">
                {client ? (
                  <Link href={`/clients/${client.id}`} className="font-medium text-[#4F46E5] hover:underline">
                    {client.company_name}
                  </Link>
                ) : (
                  'Client'
                )}{' '}
                · Issued {invoice.issue_date} · Due {invoice.due_date}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link href={`/invoices/${invoice.id}/print`}>
                <Button variant="secondary" size="sm">
                  <Printer className="w-3.5 h-3.5" />
                  Print / PDF
                </Button>
              </Link>
            </div>
          </div>

          {/* Payment Progress + FX Readout */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200/80">
            <div className="sm:col-span-2 space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-[#6B7280]">Payment Progress ({paidPct}%)</span>
                <span className="text-slate-900 tabular-nums">
                  {formatMoney(paid, invoice.currency)} / {formatMoney(total, invoice.currency)}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200/70 overflow-hidden">
                <div
                  style={{ width: `${paidPct}%` }}
                  className="h-full bg-gradient-to-r from-[#169195] to-[#8CE6B4] rounded-full"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] font-mono text-xs">
              <span className="text-[10px] text-[#6B7280] uppercase block">Exchange Rate</span>
              <span className="text-slate-900">
                1 {invoice.currency} = {invoice.fx_rate_to_base} {invoice.base_currency}
              </span>
            </div>
          </div>
        </GlassCard>
      </div>

      <InvoiceDetailActions
        invoiceId={invoice.id}
        invoiceNumber={invoice.invoice_number}
        clientName={client?.contact_name}
        clientEmail={client?.contact_email}
        clientPhone={client?.phone}
        brandName={data.workspace.brand_name}
        upiId={data.workspace.payment_methods_json?.upi}
        dueDate={invoice.due_date}
        currentStatus={invoice.status as InvoiceStatus}
        balanceDue={Number(invoice.balance_due)}
        currency={invoice.currency}
        lastReminderStage={(invoice as any).last_reminder_stage ?? null}
      />

      <DataTable>
        <DataTableHead>
          <tr>
            <th className="p-3.5">Item</th>
            <th className="p-3.5 text-right">Qty</th>
            <th className="p-3.5 text-right">Unit Price</th>
            <th className="p-3.5 text-right">Line Total</th>
          </tr>
        </DataTableHead>
        <DataTableBody>
          {lineItems.map((li) => (
            <DataTableRow key={li.id}>
              <td className="p-3.5">
                <p className="font-medium text-slate-900">{li.title}</p>
                {li.description && <p className="text-xs text-slate-400">{li.description}</p>}
              </td>
              <td className="p-3.5 text-right font-mono tabular-nums text-slate-600">{li.quantity}</td>
              <td className="p-3.5 text-right font-mono tabular-nums text-slate-600">
                {formatMoney(Number(li.unit_price), invoice.currency)}
              </td>
              <td className="p-3.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                {formatMoney(Number(li.line_total), invoice.currency)}
              </td>
            </DataTableRow>
          ))}
        </DataTableBody>
      </DataTable>

      <GlassCard className="p-5 max-w-sm ml-auto font-mono text-xs space-y-1.5">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatMoney(Number(invoice.subtotal), invoice.currency)}</span>
        </div>
        <div className="flex justify-between text-rose-700">
          <span>Discount</span>
          <span className="tabular-nums">-{formatMoney(Number(invoice.discount_amount), invoice.currency)}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>{invoice.tax_label} ({invoice.tax_rate}%)</span>
          <span className="tabular-nums">{formatMoney(Number(invoice.tax_amount), invoice.currency)}</span>
        </div>
        <div className="flex justify-between text-sm font-semibold text-slate-900 border-t border-slate-200 pt-2">
          <span>Total</span>
          <span className="tabular-nums">{formatMoney(total, invoice.currency)}</span>
        </div>
        <div className="flex justify-between text-sm font-semibold text-slate-900">
          <span>Balance Due</span>
          <span className="tabular-nums">{formatMoney(Number(invoice.balance_due), invoice.currency)}</span>
        </div>
      </GlassCard>

      {payments.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Linked Payments ({payments.length})</h2>
          <DataTable>
            <DataTableHead>
              <tr>
                <th className="p-3.5">Method</th>
                <th className="p-3.5">Reference</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Amount</th>
              </tr>
            </DataTableHead>
            <DataTableBody>
              {payments.map((p) => (
                <DataTableRow key={p.id}>
                  <td className="p-3.5 font-mono text-xs text-slate-900">{p.method}</td>
                  <td className="p-3.5 font-mono text-xs text-slate-600">{p.reference_number || '—'}</td>
                  <td className="p-3.5"><StatusBadge status={p.status} /></td>
                  <td className="p-3.5 text-right font-mono tabular-nums text-slate-900">
                    {formatMoney(Number(p.amount), p.currency)}
                  </td>
                </DataTableRow>
              ))}
            </DataTableBody>
          </DataTable>
        </section>
      )}
    </div>
  );
}
