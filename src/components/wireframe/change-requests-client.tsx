'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Search, FilePenLine, Link2 } from 'lucide-react';
import { decideChangeRequestAction, sendChangeRequestLinkAction } from '@/actions/changeRequests';
import { ShareChangeRequestModal } from '@/components/change-requests/share-link-modal';
import { formatMoney } from '@/lib/money';
import { PageHeader } from '@/components/ui/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable, DataTableHead, DataTableBody, DataTableRow } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/ui/toast';

export function ChangeRequestsClient({
  changeRequests,
  projects,
  clients,
  baseCurrency,
}: {
  changeRequests: any[];
  projects: any[];
  clients: any[];
  baseCurrency: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [shareState, setShareState] = useState<{
    open: boolean;
    sharePath: string;
    cr?: any;
    client?: any;
  }>({ open: false, sharePath: '' });

  const filtered = changeRequests.filter((cr) => {
    const matchesStatus = statusFilter === 'all' || cr.status === statusFilter;
    const matchesProject = projectFilter === 'all' || cr.project_id === projectFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      cr.title.toLowerCase().includes(q) ||
      (cr.description || '').toLowerCase().includes(q);
    return matchesStatus && matchesProject && matchesSearch;
  });

  const pendingCount = changeRequests.filter((c) => c.status === 'submitted').length;
  const approvedCount = changeRequests.filter((c) => c.status === 'approved').length;
  const netDelta = changeRequests
    .filter((c) => c.status === 'approved')
    .reduce((sum, c) => sum + Number(c.impact_amount || 0), 0);

  async function handleGetLink(cr: any) {
    const res = await sendChangeRequestLinkAction(cr.id);
    if (!res.ok || !res.sharePath) {
      toast({ title: 'Link failed', description: res.error, tone: 'error' });
      return;
    }
    const client = clients.find((c) => c.id === cr.client_id);
    setShareState({
      open: true,
      sharePath: res.sharePath,
      cr: { ...cr, change_number: res.changeNumber || cr.change_number },
      client,
    });
  }

  async function handleDecision(id: string, status: 'approved' | 'rejected') {
    const res = await decideChangeRequestAction({ id, status });
    if (!res.ok) {
      toast({ title: 'Decision failed', description: res.error, tone: 'error' });
    } else {
      toast({ title: `Change request ${status}`, tone: 'success' });
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Scope Updates"
        title="Change Requests"
        subtitle="Request extra work or budget changes and let clients approve, decline, or leave a note."
        actions={
          <Link href="/change-requests/new">
            <Button size="sm">
              <Plus className="w-3.5 h-3.5" />
              New Change Request
            </Button>
          </Link>
        }
      />

      {/* Pastel & Lime Summary KPI Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassCard className="p-4 !bg-[#D8CEFF] !border-[#C7B8FF]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#111827]/80 block">Total</span>
          <span className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{changeRequests.length}</span>
        </GlassCard>
        <GlassCard className="p-4 !bg-[#BBD5FF] !border-[#A3C4FF]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#111827]/80 block">Pending Approval</span>
          <span className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{pendingCount}</span>
        </GlassCard>
        <GlassCard className="p-4 !bg-[#8CE6B4] !border-[#73DB9F]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#111827]/80 block">Approved</span>
          <span className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{approvedCount}</span>
        </GlassCard>
        <GlassCard className="p-4 !bg-[#169195] !border-[#137C80] text-white">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-white/85 block">Approved Added Value</span>
          <span className="text-2xl font-bold font-mono tabular-nums text-white">
            {formatMoney(netDelta, baseCurrency)}
          </span>
        </GlassCard>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['all', 'draft', 'submitted', 'approved', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize border transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#C4F468] text-[#111827] border-[#C4F468] font-semibold'
                  : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:bg-[#F9FAFB]'
              }`}
            >
              {st === 'submitted' ? 'Pending Approval' : st}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="w-48"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>

          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-2.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search requests..."
              className="pl-8"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FilePenLine}
          title="No change requests found"
          description="Create a change request to document scope changes and commercial impact."
        />
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {filtered.map((cr) => {
              const proj = projects.find((p) => p.id === cr.project_id);
              const client = clients.find((c) => c.id === cr.client_id);
              const amt = Number(cr.impact_amount || 0);
              return (
                <GlassCard key={cr.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/change-requests/${cr.id}`}
                      className="font-semibold text-sm text-[#111827] hover:text-[#4F46E5]"
                    >
                      {cr.change_number ? `${cr.change_number}: ` : ''}{cr.title}
                    </Link>
                    <StatusBadge status={cr.status} />
                  </div>
                  <p className="text-xs text-[#6B7280] line-clamp-2">{cr.description}</p>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-[#EFEFED]">
                    <span className="text-[#6B7280] truncate">
                      {proj?.name || 'Project'} · {client?.company_name || 'Client'}
                    </span>
                    <span className="font-mono font-bold text-[#111827] tabular-nums">
                      {amt >= 0 ? '+' : ''}{formatMoney(amt, cr.currency)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {['draft', 'submitted', 'rejected'].includes(cr.status) && (
                      <Button size="sm" variant="outline" className="flex-1 min-h-[40px]" onClick={() => handleGetLink(cr)}>
                        <Link2 className="w-3.5 h-3.5" />
                        Get Link
                      </Button>
                    )}
                    {cr.status === 'submitted' && (
                      <>
                        <Button size="sm" variant="success" className="min-h-[40px]" onClick={() => handleDecision(cr.id, 'approved')}>
                          Approve
                        </Button>
                        <Button size="sm" variant="danger" className="min-h-[40px]" onClick={() => handleDecision(cr.id, 'rejected')}>
                          Decline
                        </Button>
                      </>
                    )}
                  </div>
                </GlassCard>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block">
            <DataTable>
          <DataTableHead>
            <tr>
              <th className="p-3.5">Request</th>
              <th className="p-3.5">Project / Client</th>
              <th className="p-3.5 text-right">Cost Delta</th>
              <th className="p-3.5 text-right">Timeline</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {filtered.map((cr) => {
              const proj = projects.find((p) => p.id === cr.project_id);
              const client = clients.find((c) => c.id === cr.client_id);
              const amt = Number(cr.impact_amount || 0);

              return (
                <DataTableRow key={cr.id}>
                  <td className="p-3.5">
                    <Link
                      href={`/change-requests/${cr.id}`}
                      className="font-semibold text-[#111827] hover:text-[#4F46E5] transition-colors block"
                    >
                      {cr.change_number ? `${cr.change_number}: ` : ''}{cr.title}
                    </Link>
                    <p className="text-xs text-[#6B7280] truncate max-w-xs">{cr.description}</p>
                  </td>
                  <td className="p-3.5 text-xs">
                    {proj && (
                      <Link href={`/projects/${proj.id}`} className="font-medium text-[#4F46E5] hover:underline block">
                        {proj.name}
                      </Link>
                    )}
                    <span className="text-[#6B7280]">{client?.company_name ?? '—'}</span>
                  </td>
                  <td className="p-3.5 text-right font-mono font-semibold tabular-nums">
                    {amt >= 0 ? '+' : ''}{formatMoney(amt, cr.currency)}
                  </td>
                  <td className="p-3.5 text-right font-mono text-xs text-[#6B7280]">
                    {cr.impact_days >= 0 ? `+${cr.impact_days}d` : `${cr.impact_days}d`}
                  </td>
                  <td className="p-3.5">
                    <StatusBadge status={cr.status} />
                  </td>
                  <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                    {['draft', 'submitted', 'rejected'].includes(cr.status) && (
                      <Button size="sm" variant="outline" onClick={() => handleGetLink(cr)}>
                        <Link2 className="w-3.5 h-3.5" />
                        Get Link
                      </Button>
                    )}
                    {cr.status === 'submitted' && (
                      <>
                        <Button size="sm" variant="success" onClick={() => handleDecision(cr.id, 'approved')}>
                          Approve
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleDecision(cr.id, 'rejected')}>
                          Decline
                        </Button>
                      </>
                    )}
                  </td>
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
          </div>
        </>
      )}

      <ShareChangeRequestModal
        open={shareState.open}
        onClose={() => setShareState({ open: false, sharePath: '' })}
        sharePath={shareState.sharePath}
        changeNumber={shareState.cr?.change_number}
        title={shareState.cr?.title || 'Change Request'}
        clientName={shareState.client?.contact_name}
        clientEmail={shareState.client?.contact_email}
        clientPhone={shareState.client?.phone}
        impactAmount={Number(shareState.cr?.impact_amount || 0)}
        currency={shareState.cr?.currency || baseCurrency}
      />
    </div>
  );
}

