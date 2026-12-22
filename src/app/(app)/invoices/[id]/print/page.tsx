import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getWorkspaceData } from '@/lib/app-data';
import { formatMoney } from '@/lib/money';
import { PrintTriggerButton } from '@/components/wireframe/print-button';
import { UpiQrCard } from '@/components/invoices/upi-qr-card';

export default async function InvoicePrintPage({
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
  const upiId = data.workspace.payment_methods_json?.upi || '';
  const showWatermark = ['paid', 'overdue', 'draft', 'void'].includes(invoice.status);

  return (
    <div className="min-h-screen py-6 px-4 print:p-0 print:bg-white">
      {/* Floating Print Toolbar */}
      <div className="print:hidden no-print max-w-[820px] mx-auto mb-5 flex items-center justify-between rounded-2xl bg-white border border-slate-200 shadow-sm px-4 py-3">
        <Link href={`/invoices/${invoice.id}`} className="text-xs font-mono text-slate-600 hover:text-slate-900">
          ← Back to Invoice
        </Link>
        <PrintTriggerButton label="Print / Save as PDF" />
      </div>

      {/* Crisp White A4 Paper Sheet */}
      <div className="relative overflow-hidden max-w-[820px] mx-auto bg-white text-neutral-900 rounded-xl shadow-2xl print:shadow-none print:rounded-none p-7 sm:p-10 space-y-6">
        {showWatermark && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 flex items-center justify-center"
          >
            <span className="-rotate-12 text-7xl sm:text-8xl font-black font-mono uppercase tracking-widest text-neutral-900/[0.06]">
              {invoice.status}
            </span>
          </div>
        )}

        <header className="relative z-10 flex justify-between items-start border-b border-neutral-200 pb-5">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-neutral-950">{data.workspace.brand_name}</h1>
            <p className="text-xs font-mono text-neutral-600">{data.workspace.name}</p>
            {data.workspace.document_display?.show_address !== false && data.workspace.address_text && (
              <p className="text-xs text-neutral-600">{data.workspace.address_text}</p>
            )}
            {data.workspace.document_display?.show_email !== false && data.workspace.contact_email && (
              <p className="text-xs font-mono text-neutral-600">{data.workspace.contact_email}</p>
            )}
            {data.workspace.document_display?.show_phone !== false && data.workspace.contact_phone && (
              <p className="text-xs font-mono text-neutral-600">{data.workspace.contact_phone}</p>
            )}
            {data.workspace.document_display?.show_website !== false && data.workspace.website_url && (
              <p className="text-xs font-mono text-neutral-600">{data.workspace.website_url}</p>
            )}
            {data.workspace.document_display?.show_tax_id !== false && data.workspace.gst_number && (
              <p className="text-xs font-mono text-neutral-600">
                GST / Tax ID: {data.workspace.gst_number}
              </p>
            )}
          </div>
          <div className="text-right font-mono text-sm space-y-0.5">
            <p className="text-lg font-bold text-neutral-950">INVOICE {invoice.invoice_number}</p>
            <p className="text-xs text-neutral-600">Issued: {invoice.issue_date}</p>
            <p className="text-xs text-neutral-600">Due: {invoice.due_date}</p>
            <p className="text-xs uppercase font-semibold text-neutral-800">Status: {invoice.status}</p>
          </div>
        </header>

        <section className="relative z-10 text-sm space-y-0.5">
          <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">Billed To</p>
          <p className="font-bold text-neutral-950">{client?.company_name}</p>
          <p className="text-neutral-700">{client?.contact_name} ({client?.contact_email})</p>
          {client?.tax_number && (
            <p className="font-mono text-xs text-neutral-600">Tax ID: {client.tax_number}</p>
          )}
        </section>

        <table className="relative z-10 w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-neutral-300 text-[11px] font-mono uppercase text-neutral-500">
              <th className="py-2">Description</th>
              <th className="py-2 text-right">Qty</th>
              <th className="py-2 text-right">Unit Price</th>
              <th className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {lineItems.map((li) => (
              <tr key={li.id}>
                <td className="py-2 pr-4">
                  <div className="font-medium text-neutral-950">{li.title}</div>
                  {li.description && <div className="text-xs text-neutral-600">{li.description}</div>}
                </td>
                <td className="py-2 text-right font-mono tabular-nums">{li.quantity}</td>
                <td className="py-2 text-right font-mono tabular-nums">
                  {formatMoney(Number(li.unit_price), invoice.currency)}
                </td>
                <td className="py-2 text-right font-mono tabular-nums font-medium">
                  {formatMoney(Number(li.line_total), invoice.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start gap-6 border-t border-neutral-300 pt-4 break-inside-avoid">
          <div>
            {invoice.currency === 'INR' && Number(invoice.balance_due) > 0 && upiId && (
              <UpiQrCard
                upiId={upiId}
                brandName={data.workspace.brand_name}
                balanceDue={Number(invoice.balance_due)}
                invoiceNumber={invoice.invoice_number}
                variant="print"
              />
            )}
          </div>

          <div className="w-72 ml-auto font-mono text-sm space-y-1">
            <div className="flex justify-between text-neutral-600">
              <span>Subtotal:</span>
              <span>{formatMoney(Number(invoice.subtotal), invoice.currency)}</span>
            </div>
            {Number(invoice.discount_amount) > 0 && (
              <div className="flex justify-between text-neutral-600">
                <span>Discount:</span>
                <span>-{formatMoney(Number(invoice.discount_amount), invoice.currency)}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-600">
              <span>{invoice.tax_label} ({invoice.tax_rate}%):</span>
              <span>{formatMoney(Number(invoice.tax_amount), invoice.currency)}</span>
            </div>
            <div className="flex justify-between font-bold text-neutral-950 border-t border-neutral-300 pt-1.5">
              <span>Total:</span>
              <span>{formatMoney(Number(invoice.total_amount), invoice.currency)}</span>
            </div>
            <div className="flex justify-between font-bold text-neutral-950">
              <span>Balance Due:</span>
              <span>{formatMoney(Number(invoice.balance_due), invoice.currency)}</span>
            </div>
            {invoice.currency !== invoice.base_currency && (
              <p className="text-[11px] text-neutral-500 text-right">
                Snapshotted FX: 1 {invoice.currency} = {invoice.fx_rate_to_base} {invoice.base_currency}
              </p>
            )}
          </div>
        </div>

        <footer className="relative z-10 border-t border-neutral-200 pt-4 text-xs font-mono text-neutral-600 space-y-1 break-inside-avoid">
          <p className="font-bold text-neutral-900">Payment Instructions</p>
          {upiId && <p>UPI: {upiId}</p>}
          {data.workspace.bank_details_json?.bank_name && (
            <p>
              Bank: {data.workspace.bank_details_json.bank_name} · Acct: {data.workspace.bank_details_json.account_number} · Routing/IFSC: {data.workspace.bank_details_json.routing_number || data.workspace.bank_details_json.ifsc_code}
            </p>
          )}
          {invoice.notes && <p className="pt-1 text-neutral-700">Notes: {invoice.notes}</p>}
        </footer>
      </div>
    </div>
  );
}
