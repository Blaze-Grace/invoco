import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, FileText } from 'lucide-react';
import { getWorkspaceData } from '@/lib/app-data';
import { formatMoney } from '@/lib/money';
import { RotatePortalTokenButton } from '@/components/wireframe/rotate-portal-token';
import { ClientDossierActions } from '@/components/clients/client-dossier-actions';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { CopyButton } from '@/components/ui/copy-button';
import { DataTable, DataTableHead, DataTableBody, DataTableRow } from '@/components/ui/data-table';

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getWorkspaceData();
  const client = data.clients.find((c) => c.id === id);

  if (!client) notFound();

  const clientProjects = data.projects.filter((p) => p.client_id === client.id);
  const clientInvoices = data.invoices.filter((i) => i.client_id === client.id);
  const clientChangeRequests = data.changeRequests.filter((cr) => cr.client_id === client.id);
  const baseCurrency = data.workspace.default_currency;

  const totalBilledBase = clientInvoices
    .filter((i) => i.status !== 'void')
    .reduce((sum, i) => sum + Number(i.total_amount || 0) * Number(i.fx_rate_to_base || 1), 0);
  const collectedBase = clientInvoices
    .filter((i) => i.status !== 'void')
    .reduce((sum, i) => sum + Number(i.amount_paid || 0) * Number(i.fx_rate_to_base || 1), 0);
  const unpaidBase = clientInvoices
    .filter((i) => i.status !== 'void')
    .reduce((sum, i) => sum + Number(i.balance_due || 0) * Number(i.fx_rate_to_base || 1), 0);
  const onTimeRate =
    clientInvoices.length > 0
      ? Math.round(
          (clientInvoices.filter((i) => i.status !== 'overdue').length / clientInvoices.length) * 100
        )
      : 100;

  const initials = client.company_name
    .split(' ')
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/clients"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#6B7280] hover:text-[#111827] mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Clients
        </Link>

        <GlassCard accentTop className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#D8CEFF] border border-violet-200 flex items-center justify-center font-mono text-base font-semibold text-violet-900 shrink-0">
                {initials}
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl font-bold text-[#111827]">{client.company_name}</h1>
                  <StatusBadge status={client.status} />
                  <span className="px-2 py-0.5 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] font-mono text-[11px] text-[#111827]">
                    {client.preferred_currency}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[#4B5563]">
                  <span className="font-medium">{client.contact_name}</span>
                  <CopyButton value={client.contact_email} label={client.contact_email} />
                  {client.phone && <CopyButton value={client.phone} label={client.phone} />}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <ClientDossierActions client={client} />
              <div className="text-left lg:text-right">
                <span className="text-[11px] font-mono uppercase text-[#6B7280] block">
                  Lifetime Value ({baseCurrency})
                </span>
                <span className="text-2xl font-bold font-mono tabular-nums text-[#111827]">
                  {formatMoney(Math.max(Number(client.lifetime_value || 0), collectedBase), baseCurrency)}
                </span>
              </div>
            </div>
          </div>

          {/* LTV Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#EFEFED] font-mono">
            <div>
              <span className="text-[10px] text-[#6B7280] uppercase block">Total Billed</span>
              <span className="text-sm font-semibold tabular-nums text-[#111827]">
                {formatMoney(totalBilledBase, baseCurrency)}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#6B7280] uppercase block">Collected</span>
              <span className="text-sm font-semibold tabular-nums text-[#047857]">
                {formatMoney(collectedBase, baseCurrency)}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#6B7280] uppercase block">Unpaid</span>
              <span className="text-sm font-semibold tabular-nums text-[#B45309]">
                {formatMoney(unpaidBase, baseCurrency)}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#6B7280] uppercase block">On-Time Rate</span>
              <span className="text-sm font-semibold tabular-nums text-[#111827]">
                {onTimeRate}%
              </span>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Portal Access + Account Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <GlassCard className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#111827]">Client Portal Access</h2>
          <RotatePortalTokenButton clientId={client.id} />
        </GlassCard>

        <GlassCard className="p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
            <FileText className="w-4 h-4 text-[#4F46E5]" />
            <span>Billing Profile & Notes</span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs pt-1">
            <div>
              <span className="text-[#6B7280] block">Country</span>
              <span className="font-mono font-medium text-[#111827]">{client.country || '—'}</span>
            </div>
            <div>
              <span className="text-[#6B7280] block">Tax / GST / EIN</span>
              <span className="font-mono font-medium text-[#111827]">{client.tax_number || '—'}</span>
            </div>
          </div>
          {client.notes && (
            <p className="text-xs text-[#4B5563] pt-2 border-t border-[#EFEFED]">
              {client.notes}
            </p>
          )}
        </GlassCard>
      </div>

      {/* Projects */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[#111827]">Projects ({clientProjects.length})</h2>
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="p-3.5">Project</th>
              <th className="p-3.5">Billing Model</th>
              <th className="p-3.5 text-right">Budget</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Open</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {clientProjects.map((proj) => (
              <DataTableRow key={proj.id}>
                <td className="p-3.5 font-semibold text-[#111827]">{proj.name}</td>
                <td className="p-3.5 font-mono text-xs text-[#4B5563] capitalize">{proj.billing_model}</td>
                <td className="p-3.5 text-right font-mono tabular-nums text-[#111827]">
                  {formatMoney(Number(proj.budget), proj.currency)}
                </td>
                <td className="p-3.5">
                  <StatusBadge status={proj.status} />
                </td>
                <td className="p-3.5 text-right">
                  <Link href={`/projects/${proj.id}`} className="text-xs font-semibold text-[#4F46E5] hover:underline">
                    Open →
                  </Link>
                </td>
              </DataTableRow>
            ))}
          </DataTableBody>
        </DataTable>
      </section>

      {/* Change Requests */}
      {clientChangeRequests.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-[#111827]">
            Change Requests ({clientChangeRequests.length})
          </h2>
          <DataTable>
            <DataTableHead>
              <tr>
                <th className="p-3.5">Change Request</th>
                <th className="p-3.5 text-right">Cost Delta</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Open</th>
              </tr>
            </DataTableHead>
            <DataTableBody>
              {clientChangeRequests.map((cr) => (
                <DataTableRow key={cr.id}>
                  <td className="p-3.5 font-semibold text-[#111827]">
                    {cr.change_number ? `${cr.change_number}: ` : ''}{cr.title}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums text-[#111827]">
                    {Number(cr.impact_amount) >= 0 ? '+' : ''}
                    {formatMoney(Number(cr.impact_amount || 0), cr.currency)}
                  </td>
                  <td className="p-3.5">
                    <StatusBadge status={cr.status} />
                  </td>
                  <td className="p-3.5 text-right">
                    <Link href={`/change-requests/${cr.id}`} className="text-xs font-semibold text-[#4F46E5] hover:underline">
                      Open →
                    </Link>
                  </td>
                </DataTableRow>
              ))}
            </DataTableBody>
          </DataTable>
        </section>
      )}

      {/* Invoices */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[#111827]">Invoices ({clientInvoices.length})</h2>
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="p-3.5">Invoice #</th>
              <th className="p-3.5">Due Date</th>
              <th className="p-3.5 text-right">Total</th>
              <th className="p-3.5 text-right">Balance Due</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Open</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {clientInvoices.map((inv) => (
              <DataTableRow key={inv.id}>
                <td className="p-3.5 font-mono font-semibold text-[#111827]">{inv.invoice_number}</td>
                <td className="p-3.5 font-mono text-xs text-[#4B5563]">{inv.due_date}</td>
                <td className="p-3.5 text-right font-mono tabular-nums text-[#111827]">
                  {formatMoney(Number(inv.total_amount), inv.currency)}
                </td>
                <td className="p-3.5 text-right font-mono tabular-nums text-[#111827]">
                  {formatMoney(Number(inv.balance_due), inv.currency)}
                </td>
                <td className="p-3.5">
                  <StatusBadge status={inv.status} />
                </td>
                <td className="p-3.5 text-right">
                  <Link href={`/invoices/${inv.id}`} className="text-xs font-semibold text-[#4F46E5] hover:underline">
                    Open →
                  </Link>
                </td>
              </DataTableRow>
            ))}
          </DataTableBody>
        </DataTable>
      </section>
    </div>
  );
}
