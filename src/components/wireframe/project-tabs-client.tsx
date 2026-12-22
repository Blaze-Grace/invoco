'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Eye, EyeOff, Plus, Printer, ExternalLink } from 'lucide-react';
import { formatMoney } from '@/lib/money';
import { createMilestoneAction, updateMilestoneStatusAction } from '@/actions/milestones';
import { createAgreementAction, sendAgreementAction } from '@/actions/agreements';
import { createChangeRequestAction, decideChangeRequestAction } from '@/actions/changeRequests';
import { createApprovalAction, reviewApprovalAction } from '@/actions/approvals';
import { cloneAgreementVersionAction, generateRetainerInvoiceAction } from '@/actions/polish';
import { GlassCard } from '@/components/ui/glass-card';
import { Tabs } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CopyButton } from '@/components/ui/copy-button';
import { useToast } from '@/components/ui/toast';

type TabKey =
  | 'overview'
  | 'milestones'
  | 'agreements'
  | 'change_requests'
  | 'approvals'
  | 'files'
  | 'billing';

export function ProjectTabsClient({
  project,
  client,
  milestones,
  agreements,
  changeRequests,
  approvals,
  documents,
  invoices,
}: {
  project: any;
  client: any;
  milestones: any[];
  agreements: any[];
  changeRequests: any[];
  approvals: any[];
  documents: any[];
  invoices: any[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = useState<TabKey>('overview');
  const [selectedMilestones, setSelectedMilestones] = useState<string[]>([]);

  const tabs = [
    { key: 'overview' as const, label: 'Overview' },
    { key: 'milestones' as const, label: 'Milestones', count: milestones.length },
    { key: 'agreements' as const, label: 'Agreements', count: agreements.length },
    { key: 'change_requests' as const, label: 'Change Requests', count: changeRequests.length },
    { key: 'approvals' as const, label: 'Approvals', count: approvals.length },
    { key: 'files' as const, label: 'Files', count: documents.length },
    { key: 'billing' as const, label: 'Billing', count: invoices.length },
  ];

  async function runAction(promise: Promise<{ ok: boolean; error?: string }>, okText: string) {
    const res = await promise;
    if (!res.ok) {
      toast({ title: 'Action failed', description: res.error, tone: 'error' });
    } else {
      toast({ title: okText, tone: 'success' });
      router.refresh();
    }
  }

  function toggleMilestoneSelect(id: string) {
    setSelectedMilestones((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <div className="space-y-6">
      <Tabs items={tabs} active={tab} onChange={setTab} />

      {tab === 'overview' && (
        <div className="space-y-4">
          {project.billing_model === 'retainer' && project.status === 'active' && (
            <GlassCard className="p-4 border-cyan-400/30 bg-cyan-400/[0.04] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">Active Retainer Project</p>
                <p className="text-[11px] font-mono text-slate-600">
                  Generate next cycle draft invoice for {formatMoney(Number(project.budget), project.currency)}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => runAction(generateRetainerInvoiceAction(project.id), 'Retainer draft invoice generated')}
              >
                Generate Next Cycle Draft
              </Button>
            </GlassCard>
          )}
          <GlassCard className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-[11px] font-mono uppercase text-slate-400 block">Client</span>
              <Link href={`/clients/${project.client_id}`} className="text-slate-900 hover:text-slate-900 font-medium">
                {client?.company_name ?? '—'}
              </Link>
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase text-slate-400 block">Billing Model</span>
              <span className="font-mono text-slate-900">{project.billing_model}</span>
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase text-slate-400 block">Service Track</span>
              <span className="font-mono text-slate-900">{project.service_type}</span>
            </div>
          </div>
          {project.description && (
            <p className="text-sm text-slate-600 pt-3 border-t border-slate-200/80">
              {project.description}
            </p>
          )}
        </GlassCard>
        </div>
      )}

      {tab === 'milestones' && (
        <div className="space-y-5">
          <GlassCard className="p-4">
            <form
              action={(fd) => runAction(createMilestoneAction(fd), 'Milestone added')}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            >
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="currency" value={project.currency} />
              <Input name="title" required placeholder="Milestone title *" />
              <Input name="amount" type="number" step="0.01" required placeholder="Amount *" className="font-mono" />
              <Input name="due_date" type="date" className="font-mono" />
              <Button type="submit" size="md">
                <Plus className="w-3.5 h-3.5" />
                Add Milestone
              </Button>
            </form>
          </GlassCard>

          {/* Vertical Timeline Rail */}
          <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-white shadow-xs">
            {milestones.map((m) => {
              const dotColor =
                m.status === 'approved' || m.status === 'billed'
                  ? 'bg-emerald-400 border-emerald-300'
                  : m.status === 'ready_for_review'
                  ? 'bg-indigo-400 border-indigo-300'
                  : 'bg-[#0F1118] border-white/30';

              return (
                <div key={m.id} className="relative">
                  <span
                    className={`absolute -left-[19px] top-4 w-3 h-3 rounded-full border-2 ${dotColor}`}
                  />
                  <GlassCard className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      {m.status === 'approved' && (
                        <input
                          type="checkbox"
                          checked={selectedMilestones.includes(m.id)}
                          onChange={() => toggleMilestoneSelect(m.id)}
                          className="mt-1 rounded border-white/20 bg-[#F7F8FA]"
                        />
                      )}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-slate-900">{m.title}</span>
                          <StatusBadge status={m.status} />
                        </div>
                        {m.description && <p className="text-xs text-slate-600">{m.description}</p>}
                        <p className="text-[11px] font-mono text-slate-400">
                          Due: {m.due_date || 'Unscheduled'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {formatMoney(Number(m.amount), m.currency)}
                      </span>
                      {m.status === 'pending' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => runAction(updateMilestoneStatusAction({ id: m.id, status: 'in_progress' }), 'Started')}
                        >
                          Start
                        </Button>
                      )}
                      {m.status === 'in_progress' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => runAction(updateMilestoneStatusAction({ id: m.id, status: 'ready_for_review' }), 'Sent for review')}
                        >
                          Review
                        </Button>
                      )}
                      {m.status === 'ready_for_review' && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => runAction(updateMilestoneStatusAction({ id: m.id, status: 'approved' }), 'Milestone approved')}
                        >
                          Approve
                        </Button>
                      )}
                    </div>
                  </GlassCard>
                </div>
              );
            })}
          </div>

          {selectedMilestones.length > 0 && (
            <GlassCard variant="elevated" accentTop className="p-4 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-900">
                {selectedMilestones.length} approved milestone(s) selected
              </span>
              <Link href="/invoices/new">
                <Button size="sm">Convert Selected Approved → Invoice</Button>
              </Link>
            </GlassCard>
          )}
        </div>
      )}

      {tab === 'agreements' && (
        <div className="space-y-5">
          <GlassCard className="p-4">
            <form
              action={(fd) => runAction(createAgreementAction(fd), 'Agreement draft created')}
              className="space-y-3"
            >
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="client_id" value={project.client_id} />
              <input type="hidden" name="currency" value={project.currency} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input name="title" required placeholder="Agreement Title *" />
                <Input name="total_value" type="number" step="0.01" required placeholder="Total Value *" className="font-mono" />
              </div>
              <Textarea name="scope_markdown" required rows={2} placeholder="Scope of work (markdown) *" />
              <Textarea name="terms_markdown" rows={2} placeholder="Commercial terms" />
              <Button type="submit" size="sm">+ Create Agreement Draft</Button>
            </form>
          </GlassCard>

          <div className="space-y-3">
            {agreements.map((agr, idx) => (
              <GlassCard key={agr.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] text-slate-600">
                      v{agreements.length - idx}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900">{agr.title}</h3>
                    {agr.status === 'signed' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700">
                        <Lock className="w-3 h-3" /> Immutable
                      </span>
                    )}
                  </div>
                  <StatusBadge status={agr.status} />
                </div>

                <p className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {formatMoney(Number(agr.total_value), agr.currency)}
                </p>

                {agr.snapshot_hash && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F7F8FA] border border-slate-200">
                    <span
                      title={agr.snapshot_hash}
                      className="font-mono text-[11px] text-slate-600 truncate max-w-md"
                    >
                      SHA-256: {agr.snapshot_hash}
                    </span>
                    <CopyButton value={agr.snapshot_hash} label="Copy Hash" />
                  </div>
                )}

                {agr.signed_by_name && (
                  <p className="text-xs font-mono text-slate-400">
                    Signed by {agr.signed_by_name} ({agr.signed_by_email}) · {agr.signed_at}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link href={`/agreements/${agr.id}/print`}>
                    <Button size="sm" variant="secondary">
                      <Printer className="w-3.5 h-3.5" />
                      Print / PDF
                    </Button>
                  </Link>
                  {agr.status === 'draft' && (
                    <Button
                      size="sm"
                      onClick={() => runAction(sendAgreementAction(agr.id), 'Agreement sent to portal')}
                    >
                      Send to Client Portal
                    </Button>
                  )}
                  {(agr.status === 'signed' || agr.status === 'superseded') && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => runAction(cloneAgreementVersionAction(agr.id), 'Cloned to new draft version')}
                    >
                      Clone to New Version
                    </Button>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {tab === 'change_requests' && (
        <div className="space-y-5">
          <GlassCard className="p-4">
            <form
              action={(fd) => runAction(createChangeRequestAction(fd), 'Change request submitted')}
              className="space-y-3"
            >
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="client_id" value={project.client_id} />
              <input type="hidden" name="currency" value={project.currency} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <Input name="title" required placeholder="Change Request Title *" />
                <Input name="impact_amount" type="number" step="0.01" defaultValue="0" placeholder="Cost Impact" className="font-mono" />
                <Input name="impact_days" type="number" defaultValue="0" placeholder="Timeline Shift (days)" className="font-mono" />
              </div>
              <Textarea name="description" required rows={2} placeholder="Scope delta description *" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button type="submit" size="sm">+ Quick Submit Change Request</Button>
                <Link href={`/change-requests/new?projectId=${project.id}`}>
                  <Button type="button" size="sm" variant="outline">
                    + Full Change Request (Client Link)
                  </Button>
                </Link>
              </div>
            </form>
          </GlassCard>

          <div className="space-y-3">
            {changeRequests.map((cr) => {
              const amount = Number(cr.impact_amount);
              const isPositive = amount >= 0;
              return (
                <GlassCard key={cr.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/change-requests/${cr.id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-[#4F46E5] hover:underline"
                      >
                        {cr.change_number ? `${cr.change_number}: ` : ''}{cr.title}
                      </Link>
                      <StatusBadge status={cr.status} />
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[11px] border ${
                          isPositive
                            ? 'bg-emerald-400/10 text-emerald-700 border-emerald-400/25'
                            : 'bg-slate-400/10 text-slate-300 border-slate-400/25'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {formatMoney(amount, cr.currency)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full font-mono text-[11px] bg-slate-100 border border-slate-200 text-slate-600">
                        {cr.impact_days >= 0 ? `+${cr.impact_days}d` : `${cr.impact_days}d`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{cr.description}</p>
                  </div>

                  {cr.status === 'submitted' && (
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => runAction(decideChangeRequestAction({ id: cr.id, status: 'approved' }), 'Change request approved')}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => runAction(decideChangeRequestAction({ id: cr.id, status: 'rejected' }), 'Change request rejected')}
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'approvals' && (
        <div className="space-y-5">
          <GlassCard className="p-4">
            <form
              action={(fd) => runAction(createApprovalAction(fd), 'Approval item created')}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
              <input type="hidden" name="project_id" value={project.id} />
              <input type="hidden" name="client_id" value={project.client_id} />
              <Input name="title" required placeholder="Deliverable Title *" />
              <Input name="deliverable_url" placeholder="Staging / Loom / Figma URL" />
              <Button type="submit" size="md">+ Request Sign-Off</Button>
            </form>
          </GlassCard>

          <div className="space-y-3">
            {approvals.map((app) => (
              <GlassCard key={app.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900">{app.title}</span>
                    <StatusBadge status={app.status} />
                  </div>
                  {app.deliverable_url && (
                    <a
                      href={app.deliverable_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-mono text-slate-900 hover:underline"
                    >
                      {app.deliverable_url} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {app.feedback && (
                    <blockquote className="text-xs text-slate-600 border-l-2 border-white/15 pl-2.5 mt-1">
                      “{app.feedback}”
                    </blockquote>
                  )}
                </div>

                {app.status === 'pending' && (
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() =>
                      runAction(
                        reviewApprovalAction({
                          id: app.id,
                          status: 'approved',
                          reviewed_by: 'Owner Override',
                        }),
                        'Marked approved'
                      )
                    }
                  >
                    Mark Approved
                  </Button>
                )}
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {tab === 'files' && (
        <GlassCard className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Project Files ({documents.length})</h3>
            <Link href="/documents" className="text-xs font-mono text-slate-900 hover:underline">
              Open Vault →
            </Link>
          </div>
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between p-3 rounded-lg bg-[#F7F8FA] border border-slate-200/80 text-xs"
            >
              <div className="flex items-center gap-2.5">
                {doc.visible_in_portal ? (
                  <Eye className="w-4 h-4 text-slate-900" />
                ) : (
                  <EyeOff className="w-4 h-4 text-slate-400" />
                )}
                <span className="font-medium text-slate-900">{doc.title}</span>
                <span className="font-mono text-slate-400">{doc.file_name}</span>
              </div>
              <a href={`/api/documents/${doc.id}/download`} className="font-mono text-slate-900 hover:underline">
                Download
              </a>
            </div>
          ))}
        </GlassCard>
      )}

      {tab === 'billing' && (
        <GlassCard className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Linked Invoices ({invoices.length})</h3>
            <Link href="/invoices/new">
              <Button size="sm">+ Create Invoice</Button>
            </Link>
          </div>
          {invoices.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between p-3 rounded-lg bg-[#F7F8FA] border border-slate-200/80 text-sm"
            >
              <Link href={`/invoices/${inv.id}`} className="font-mono font-semibold text-slate-900 hover:underline">
                {inv.invoice_number}
              </Link>
              <span className="font-mono tabular-nums text-slate-900">
                {formatMoney(Number(inv.total_amount), inv.currency)}
              </span>
              <StatusBadge status={inv.status} />
            </div>
          ))}
        </GlassCard>
      )}
    </div>
  );
}
