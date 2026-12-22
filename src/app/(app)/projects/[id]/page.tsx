import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Plus, FilePenLine } from 'lucide-react';
import { getWorkspaceData } from '@/lib/app-data';
import { formatMoney } from '@/lib/money';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { ProjectTabsClient } from '@/components/wireframe/project-tabs-client';
import { RotatePortalTokenButton } from '@/components/wireframe/rotate-portal-token';
import { ProjectStatusSwitcher } from '@/components/projects/project-status-switcher';

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getWorkspaceData();
  const project = data.projects.find((p) => p.id === id);

  if (!project) notFound();

  const client = data.clients.find((c) => c.id === project.client_id);
  const projectMilestones = data.milestones.filter((m) => m.project_id === project.id);
  const projectInvoices = data.invoices.filter(
    (i) => i.project_id === project.id && i.status !== 'void'
  );
  const approvedCount = projectMilestones.filter((m) =>
    ['approved', 'billed'].includes(m.status)
  ).length;
  const progressPct =
    projectMilestones.length > 0
      ? Math.round((approvedCount / projectMilestones.length) * 100)
      : 0;

  const agreedBudget = Number(project.budget || 0);
  const invoicedTotal = projectInvoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const collectedTotal = projectInvoices.reduce((s, i) => s + Number(i.amount_paid || 0), 0);
  const remainingToBill = Math.max(0, agreedBudget - invoicedTotal);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#6B7280] hover:text-[#111827] mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Projects
        </Link>

        <GlassCard accentTop className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-bold text-[#111827]">{project.name}</h1>
                <StatusBadge status={project.status} />
                <ProjectStatusSwitcher projectId={project.id} initialStatus={project.status} />
              </div>
              <p className="text-xs text-[#6B7280]">
                Client:{' '}
                {client ? (
                  <Link href={`/clients/${client.id}`} className="font-medium text-[#4F46E5] hover:underline">
                    {client.company_name}
                  </Link>
                ) : (
                  '—'
                )}
                {project.target_end_date && ` · Target Due: ${project.target_end_date}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/change-requests/new?projectId=${project.id}`}>
                <Button size="sm" variant="outline">
                  <FilePenLine className="w-3.5 h-3.5" />
                  New Change Request
                </Button>
              </Link>
              <Link href="/invoices/new">
                <Button size="sm" variant="primary">
                  <Plus className="w-3.5 h-3.5" />
                  New Invoice
                </Button>
              </Link>
              {client && <RotatePortalTokenButton clientId={client.id} />}
            </div>
          </div>

          {/* Financial Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#EFEFED]">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] block">
                Agreed Budget
              </span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#111827]">
                {formatMoney(agreedBudget, project.currency)}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] block">
                Invoiced
              </span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#111827]">
                {formatMoney(invoicedTotal, project.currency)}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] block">
                Collected
              </span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#047857]">
                {formatMoney(collectedTotal, project.currency)}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] block">
                Remaining to Bill
              </span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#4B5563]">
                {formatMoney(remainingToBill, project.currency)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-[#EFEFED]">
            <div className="flex justify-between text-xs font-mono text-[#6B7280]">
              <span>Milestone Progress</span>
              <span className="text-[#111827] font-semibold">
                {approvedCount} / {projectMilestones.length} approved ({progressPct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200/70 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-gradient-to-r from-[#169195] to-[#8CE6B4] rounded-full"
              />
            </div>
          </div>
        </GlassCard>
      </div>

      <ProjectTabsClient
        project={project}
        client={client}
        milestones={projectMilestones}
        agreements={data.agreements.filter((a) => a.project_id === project.id)}
        changeRequests={data.changeRequests.filter((c) => c.project_id === project.id)}
        approvals={data.approvals.filter((a) => a.project_id === project.id)}
        documents={data.documents.filter((d) => d.project_id === project.id)}
        invoices={data.invoices.filter((i) => i.project_id === project.id)}
      />
    </div>
  );
}
