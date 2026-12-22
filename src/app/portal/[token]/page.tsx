import type { Metadata } from 'next';
import { ShieldCheck, AlertCircle, Download } from 'lucide-react';
import { getPortalDataByToken } from '@/lib/app-data';
import { formatMoney } from '@/lib/money';
import { PortalClientActions } from '@/components/wireframe/portal-client-actions';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable, DataTableHead, DataTableBody, DataTableRow } from '@/components/ui/data-table';

export const metadata: Metadata = {
  title: 'Client Portal · ACROSS',
  description: 'Verified client portal for deliverables, agreements, and invoices.',
  robots: { index: false, follow: false },
};

function getDueBadge(dueDateStr: string, status: string): string | null {
  if (status === 'paid' || status === 'void') return null;
  const due = new Date(`${dueDateStr}T00:00:00Z`).getTime();
  const now = Date.now();
  const diffDays = Math.round((due - now) / 86400_000);
  if (diffDays === 0) return 'Due today';
  if (diffDays > 0) return `Due in ${diffDays}d`;
  return `${Math.abs(diffDays)}d overdue`;
}

export default async function ClientPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const portal = await getPortalDataByToken(token);

  if (!portal.valid) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <GlassCard variant="elevated" className="max-w-md w-full p-8 text-center space-y-3 border-rose-400/30">
          <div className="w-11 h-11 mx-auto rounded-full bg-rose-500/12 border border-rose-400/30 flex items-center justify-center text-rose-700">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">Invalid or Expired Portal Link</h1>
          <p className="text-xs text-slate-600">
            Please contact your studio representative to issue a refreshed client portal token.
          </p>
        </GlassCard>
      </div>
    );
  }

  const unsignedCount = portal.agreements.filter((a: any) => a.status === 'sent').length;
  const pendingApprovalsCount = portal.approvals.filter((a: any) => a.status === 'pending').length;
  const unpaidInvoicesCount = portal.invoices.filter((i: any) => Number(i.balance_due) > 0).length;
  const hasActionNeeded = unsignedCount + pendingApprovalsCount + unpaidInvoicesCount > 0;

  const totalMs = portal.milestones.length;
  const doneMs = portal.milestones.filter((m: any) => ['approved', 'billed'].includes(m.status)).length;
  const msPct = totalMs > 0 ? Math.round((doneMs / totalMs) * 100) : 0;

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 max-w-4xl mx-auto space-y-8">
      {/* Branded Portal Header */}
      <GlassCard accentTop className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-900">
            {portal.workspace?.brand_name || 'ACROSS'} · Client Portal
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 mt-1">
            {portal.client.company_name}
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            {portal.client.contact_name} · <span className="font-mono">{portal.client.contact_email}</span>
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/10 border border-emerald-400/25 text-emerald-700 font-mono text-xs self-start sm:self-center">
          <ShieldCheck className="w-3.5 h-3.5" />
          Verified Client Portal
        </span>
      </GlassCard>

      {/* Action Needed Spotlight Banner */}
      {hasActionNeeded && (
        <GlassCard className="p-4 border-cyan-400/30 bg-cyan-400/[0.05] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-medium text-slate-900">
            Action Needed:
          </span>
          <div className="flex flex-wrap gap-3 font-mono text-slate-900">
            {pendingApprovalsCount > 0 && <span>{pendingApprovalsCount} deliverable(s) to review</span>}
            {unsignedCount > 0 && <span>{unsignedCount} agreement(s) to sign</span>}
            {unpaidInvoicesCount > 0 && <span>{unpaidInvoicesCount} open invoice(s)</span>}
          </div>
        </GlassCard>
      )}

      {/* Project Stage Stepper & Milestone Progress */}
      {portal.projects.length > 0 && (
        <GlassCard className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">
              {portal.projects[0].name}
            </span>
            <div className="flex items-center gap-1.5 text-[10px] font-mono">
              {['planning', 'active', 'in_review', 'completed'].map((stage) => {
                const isCurrent = portal.projects[0].status === stage;
                return (
                  <span
                    key={stage}
                    className={`px-2 py-0.5 rounded-full border uppercase ${
                      isCurrent
                        ? 'bg-[#C4F468] text-[#111827] border-[#C4F468] font-semibold'
                        : 'bg-[#F7F8FA] text-slate-400 border-slate-200/80'
                    }`}
                  >
                    {stage.replace('_', ' ')}
                  </span>
                );
              })}
            </div>
          </div>

          {totalMs > 0 && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-600">Milestone Progress</span>
                <span className="text-slate-900">
                  {doneMs} / {totalMs} completed ({msPct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200/70 overflow-hidden">
                <div
                  style={{ width: `${msPct}%` }}
                  className="h-full bg-gradient-to-r from-[#169195] to-[#8CE6B4] rounded-full"
                />
              </div>
            </div>
          )}
        </GlassCard>
      )}

      {/* Invoices */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Invoices ({portal.invoices.length})
        </h2>
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="p-3.5">Invoice #</th>
              <th className="p-3.5">Due</th>
              <th className="p-3.5 text-right">Total</th>
              <th className="p-3.5 text-right">Balance Due</th>
              <th className="p-3.5">Status</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {portal.invoices.map((inv: any) => {
              const dueLabel = getDueBadge(inv.due_date, inv.status);
              return (
                <DataTableRow key={inv.id}>
                  <td className="p-3.5 font-mono font-semibold text-slate-900">{inv.invoice_number}</td>
                  <td className="p-3.5 font-mono text-xs text-slate-600">
                    <span>{inv.due_date}</span>
                    {dueLabel && (
                      <span className="ml-2 text-[10px] text-amber-700">({dueLabel})</span>
                    )}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums text-slate-600">
                    {formatMoney(Number(inv.total_amount), inv.currency)}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatMoney(Number(inv.balance_due), inv.currency)}
                  </td>
                  <td className="p-3.5">
                    <StatusBadge status={inv.status} />
                  </td>
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
      </section>

      {/* Interactive Portal Actions */}
      <PortalClientActions
        token={token}
        clientName={portal.client.contact_name}
        clientEmail={portal.client.contact_email}
        workspace={portal.workspace}
        projects={portal.projects}
        agreements={portal.agreements}
        approvals={portal.approvals}
        invoices={portal.invoices}
      />

      {/* Shared Documents */}
      {portal.documents.length > 0 && (
        <GlassCard className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Shared Files ({portal.documents.length})
          </h2>
          <div className="space-y-2">
            {portal.documents.map((doc: any) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-3 rounded-lg bg-[#F7F8FA] border border-slate-200/80 text-xs font-mono"
              >
                <span className="text-slate-900">{doc.title} ({doc.file_name})</span>
                <a
                  href={`/api/documents/${doc.id}/download?token=${encodeURIComponent(token)}`}
                  className="inline-flex items-center gap-1 text-slate-900 hover:underline"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
