'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutGrid,
  List,
  Plus,
  FolderKanban,
  Search,
  Calendar,
  Briefcase,
  CheckCircle2,
  Wallet,
} from 'lucide-react';
import { createProjectAction } from '@/actions/projects';
import { formatMoney } from '@/lib/money';
import { PageHeader } from '@/components/ui/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable, DataTableHead, DataTableBody, DataTableRow } from '@/components/ui/data-table';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/ui/toast';

export function ProjectsDirectoryClient({
  projects,
  clients,
  milestones,
  invoices = [],
  defaultCurrency,
}: {
  projects: any[];
  clients: any[];
  milestones: any[];
  invoices?: any[];
  defaultCurrency: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modelFilter, setModelFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((proj) => {
      const client = clients.find((c) => c.id === proj.client_id);
      const matchesStatus = statusFilter === 'all' || proj.status === statusFilter;
      const matchesModel = modelFilter === 'all' || proj.billing_model === modelFilter;
      const matchesSearch =
        !q ||
        proj.name.toLowerCase().includes(q) ||
        (proj.service_type || '').toLowerCase().includes(q) ||
        (client?.company_name || '').toLowerCase().includes(q);
      return matchesStatus && matchesModel && matchesSearch;
    });
  }, [projects, clients, statusFilter, modelFilter, search]);

  const activeCount = projects.filter((p) => p.status === 'active').length;
  const totalBudget = projects.reduce((sum, p) => sum + Number(p.budget || 0), 0);
  const totalMs = milestones.length;
  const doneMs = milestones.filter((m) => ['approved', 'billed'].includes(m.status)).length;
  const overallMsPct = totalMs > 0 ? Math.round((doneMs / totalMs) * 100) : 0;

  async function onSubmit(formData: FormData) {
    setLoading(true);
    setErrorMsg(null);
    const res = await createProjectAction(formData);
    setLoading(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Failed to create project');
      return;
    }
    toast({ title: 'Project created', tone: 'success' });
    setModalOpen(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Work"
        title={`Projects (${projects.length})`}
        subtitle="Organize client projects, track milestones, and manage approvals in one place."
        actions={
          <>
            <div className="inline-flex rounded-xl bg-white border border-[#E5E7EB] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'grid' ? 'bg-[#C4F468] text-[#111827]' : 'text-[#6B7280] hover:text-[#111827]'
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'table' ? 'bg-[#C4F468] text-[#111827]' : 'text-[#6B7280] hover:text-[#111827]'
                }`}
                aria-label="Table view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              New Project
            </Button>
          </>
        }
      />

      {/* Pastel KPI Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassCard className="p-4 !bg-[#D8CEFF] !border-[#C7B8FF] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <FolderKanban className="w-3.5 h-3.5" />
            </span>
            <span>Total Projects</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{projects.length}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#BBD5FF] !border-[#A3C4FF] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <Briefcase className="w-3.5 h-3.5" />
            </span>
            <span>Active Projects</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{activeCount}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#8CE6B4] !border-[#73DB9F] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <Wallet className="w-3.5 h-3.5" />
            </span>
            <span>Total Project Value</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">
            {formatMoney(totalBudget, defaultCurrency)}
          </p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#169195] !border-[#137C80] text-white flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-white/85">
            <span className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
            <span>Milestone Completion</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-white">
            {overallMsPct}%{' '}
            <span className="text-xs font-sans font-normal text-white/80">
              ({doneMs}/{totalMs})
            </span>
          </p>
        </GlassCard>
      </div>

      {/* Filters & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['all', 'active', 'planning', 'in_review', 'completed', 'on_hold'].map((st) => (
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
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            className="w-40"
          >
            <option value="all">All Models</option>
            <option value="milestone">Milestone</option>
            <option value="fixed">Fixed</option>
            <option value="retainer">Retainer</option>
            <option value="hourly">Hourly</option>
          </Select>

          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-2.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="pl-8"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={projects.length === 0 ? 'No projects yet' : 'No matching projects'}
          description={
            projects.length === 0
              ? 'Create a project to manage milestones, agreements, and client approvals.'
              : 'Try adjusting your status filter or search query.'
          }
          action={
            projects.length === 0 ? (
              <Button size="sm" onClick={() => setModalOpen(true)}>
                + New Project
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((proj) => {
            const client = clients.find((c) => c.id === proj.client_id);
            const projMs = milestones.filter((m) => m.project_id === proj.id);
            const doneCount = projMs.filter((m) => ['approved', 'billed'].includes(m.status)).length;
            const pct = projMs.length > 0 ? Math.round((doneCount / projMs.length) * 100) : 0;

            const projInvoices = invoices.filter(
              (inv) => inv.project_id === proj.id && inv.status !== 'void'
            );
            const billedTotal = projInvoices.reduce(
              (sum, inv) => sum + Number(inv.total_amount || 0),
              0
            );

            return (
              <Link key={proj.id} href={`/projects/${proj.id}`}>
                <GlassCard variant="interactive" className="p-5 h-full flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#6B7280] truncate">
                        {client?.company_name ?? 'Unknown Client'}
                      </span>
                      <StatusBadge status={proj.status} />
                    </div>
                    <h2 className="text-base font-bold text-[#111827] line-clamp-2">
                      {proj.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#6B7280]">
                      <span className="px-2 py-0.5 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] capitalize">
                        {proj.billing_model}
                      </span>
                      <span>{proj.service_type}</span>
                      {proj.target_end_date && (
                        <span className="inline-flex items-center gap-1 ml-auto">
                          <Calendar className="w-3 h-3" />
                          {proj.target_end_date}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[#EFEFED]">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-[#6B7280]">
                        Milestones ({doneCount}/{projMs.length})
                      </span>
                      <span className="text-[#111827] font-bold tabular-nums">
                        {formatMoney(Number(proj.budget), proj.currency)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-gradient-to-r from-[#169195] to-[#8CE6B4] rounded-full"
                      />
                    </div>
                    {billedTotal > 0 && (
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#6B7280]">
                        <span>Invoiced</span>
                        <span className="tabular-nums text-[#111827]">
                          {formatMoney(billedTotal, proj.currency)}
                        </span>
                      </div>
                    )}
                  </div>
                </GlassCard>
              </Link>
            );
          })}
        </div>
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="p-3.5">Project</th>
              <th className="p-3.5">Client</th>
              <th className="p-3.5">Model</th>
              <th className="p-3.5">Deadline</th>
              <th className="p-3.5 text-right">Budget</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Open</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {filtered.map((proj) => {
              const client = clients.find((c) => c.id === proj.client_id);
              return (
                <DataTableRow key={proj.id}>
                  <td className="p-3.5 font-semibold text-[#111827]">{proj.name}</td>
                  <td className="p-3.5 text-xs text-[#4B5563]">{client?.company_name ?? '—'}</td>
                  <td className="p-3.5 font-mono text-xs text-[#4B5563] capitalize">{proj.billing_model}</td>
                  <td className="p-3.5 font-mono text-xs text-[#6B7280]">{proj.target_end_date ?? '—'}</td>
                  <td className="p-3.5 text-right font-mono font-semibold tabular-nums text-[#111827]">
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
              );
            })}
          </DataTableBody>
        </DataTable>
      )}

      {/* Create Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create New Project"
        description="Link a client and configure billing model & budget."
      >
        <form action={onSubmit} className="space-y-3">
          <div>
            <Label>Client *</Label>
            <Select name="client_id" required>
              <option value="">Select client...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Project Name *</Label>
            <Input name="name" required placeholder="Discord Community Architecture" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Billing Model</Label>
              <Select name="billing_model" defaultValue="milestone">
                <option value="milestone">Milestone</option>
                <option value="fixed">Fixed</option>
                <option value="retainer">Retainer</option>
                <option value="hourly">Hourly</option>
              </Select>
            </div>
            <div>
              <Label>Service Type</Label>
              <Input name="service_type" defaultValue="discord_studio" />
            </div>
            <div>
              <Label>Budget</Label>
              <Input name="budget" type="number" step="0.01" defaultValue="0" className="font-mono" />
            </div>
            <div>
              <Label>Currency</Label>
              <Select name="currency" defaultValue={defaultCurrency}>
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </Select>
            </div>
          </div>

          {errorMsg && <p className="text-xs text-[#BE123C]">{errorMsg}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Create Project
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
