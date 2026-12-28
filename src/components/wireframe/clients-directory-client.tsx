'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Download,
  Plus,
  Users,
  UserCheck,
  Wallet,
  Clock,
} from 'lucide-react';
import { createClientAction } from '@/actions/clients';
import { formatMoney } from '@/lib/money';
import { PageHeader } from '@/components/ui/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable, DataTableHead, DataTableBody, DataTableRow } from '@/components/ui/data-table';
import { Modal } from '@/components/ui/modal';
import { EmptyState } from '@/components/ui/empty-state';
import { CopyButton } from '@/components/ui/copy-button';
import { useToast } from '@/components/ui/toast';
import { buildSafeCsv } from '@/lib/csv';

export function ClientsDirectoryClient({
  clients,
  projects = [],
  invoices = [],
  baseCurrency,
}: {
  clients: any[];
  projects?: any[];
  invoices?: any[];
  baseCurrency: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currencyFilter, setCurrencyFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      const matchesSearch =
        !q ||
        c.company_name.toLowerCase().includes(q) ||
        c.contact_name.toLowerCase().includes(q) ||
        c.contact_email.toLowerCase().includes(q) ||
        (c.country || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchesCurrency =
        currencyFilter === 'all' || c.preferred_currency === currencyFilter;
      return matchesSearch && matchesStatus && matchesCurrency;
    });
  }, [clients, search, statusFilter, currencyFilter]);

  const activeCount = clients.filter((c) => c.status === 'active').length;
  const totalLtv = clients.reduce((sum, c) => sum + Number(c.lifetime_value || 0), 0);
  const totalOutstanding = invoices
    .filter((i) => !['paid', 'void'].includes(i.status))
    .reduce((sum, i) => sum + Number(i.balance_due || 0) * Number(i.fx_rate_to_base || 1), 0);

  function exportCsv() {
    const headers = ['Company', 'Contact', 'Email', 'Phone', 'Country', 'Currency', 'Status', 'LTV'];
    const rows = filtered.map((c) => [
      c.company_name,
      c.contact_name,
      c.contact_email,
      c.phone || '',
      c.country,
      c.preferred_currency,
      c.status,
      c.lifetime_value ?? 0,
    ]);
    const a = document.createElement('a');
    a.href = buildSafeCsv(headers, rows);
    a.download = `invoco_clients_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast({ title: 'Clients CSV exported', tone: 'success' });
  }

  async function handleCreate(formData: FormData) {
    setSubmitting(true);
    setErrorMsg(null);
    const res = await createClientAction(formData);
    setSubmitting(false);

    if (!res.ok) {
      const msg = res.error ?? 'Failed to create client';
      setErrorMsg(msg);
      toast({ title: 'Could not create client', description: msg, tone: 'error' });
      return;
    }

    toast({ title: 'Client created', tone: 'success' });
    if (res.portalToken) {
      setCreatedToken(res.portalToken);
    } else {
      setModalOpen(false);
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clients"
        title={`Clients (${clients.length})`}
        subtitle="Keep client contact details, billing currencies, and portal links organized."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={exportCsv}>
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setCreatedToken(null);
                setErrorMsg(null);
                setModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Client
            </Button>
          </>
        }
      />

      {/* Pastel & Lime KPI Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassCard className="p-4 !bg-[#D8CEFF] !border-[#C7B8FF] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </span>
            <span>Total Clients</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{clients.length}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#BBD5FF] !border-[#A3C4FF] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <UserCheck className="w-3.5 h-3.5" />
            </span>
            <span>Active Accounts</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{activeCount}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#8CE6B4] !border-[#73DB9F] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <Wallet className="w-3.5 h-3.5" />
            </span>
            <span>Total Earned</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">
            {formatMoney(totalLtv, baseCurrency)}
          </p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#169195] !border-[#137C80] text-white flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-white/85">
            <span className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </span>
            <span>Unpaid Balance</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-white">
            {formatMoney(totalOutstanding, baseCurrency)}
          </p>
        </GlassCard>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['all', 'active', 'lead', 'paused', 'archived'].map((st) => (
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
              {st}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value)}
            className="w-36"
          >
            <option value="all">All Currencies</option>
            <option value="USD">USD</option>
            <option value="INR">INR</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </Select>

          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-2.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, contact, email..."
              className="pl-8"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching clients"
          description="Try clearing your search filter or add a new client account."
        />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="p-3.5">Client</th>
              <th className="p-3.5">Contact</th>
              <th className="p-3.5">Projects</th>
              <th className="p-3.5">Currency</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Unpaid Balance</th>
              <th className="p-3.5 text-right">Total Paid</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {filtered.map((client) => {
              const initials = client.company_name
                .split(' ')
                .slice(0, 2)
                .map((w: string) => w[0])
                .join('')
                .toUpperCase();

              const clientProjects = projects.filter((p) => p.client_id === client.id);
              const activeProjects = clientProjects.filter((p) => p.status === 'active').length;
              const openBalance = invoices
                .filter((i) => i.client_id === client.id && !['paid', 'void'].includes(i.status))
                .reduce((sum, i) => sum + Number(i.balance_due || 0) * Number(i.fx_rate_to_base || 1), 0);

              return (
                <DataTableRow key={client.id}>
                  <td className="p-3.5">
                    <Link href={`/clients/${client.id}`} className="flex items-center gap-3 group">
                      <div className="w-8 h-8 rounded-lg bg-[#D8CEFF] border border-violet-200 flex items-center justify-center font-mono text-xs font-semibold text-violet-900 shrink-0">
                        {initials}
                      </div>
                      <div>
                        <p className="font-semibold text-[#111827] group-hover:text-[#4F46E5] transition-colors">
                          {client.company_name}
                        </p>
                        <p className="text-[11px] font-mono text-[#6B7280]">{client.country}</p>
                      </div>
                    </Link>
                  </td>
                  <td className="p-3.5">
                    <p className="text-xs font-medium text-[#111827]">{client.contact_name}</p>
                    <p className="text-[11px] font-mono text-[#6B7280]">{client.contact_email}</p>
                  </td>
                  <td className="p-3.5 font-mono text-xs text-[#4B5563]">
                    {activeProjects} active / {clientProjects.length}
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] font-mono text-xs text-[#4B5563]">
                      {client.preferred_currency}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <StatusBadge status={client.status} />
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums text-xs text-[#B45309]">
                    {openBalance > 0 ? formatMoney(openBalance, baseCurrency) : '—'}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums font-semibold text-[#111827]">
                    {formatMoney(Number(client.lifetime_value || 0), baseCurrency)}
                  </td>
                  <td className="p-3.5 text-right">
                    <Link
                      href={`/clients/${client.id}`}
                      className="text-xs font-semibold text-[#4F46E5] hover:underline"
                    >
                      Open →
                    </Link>
                  </td>
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
      )}

      {/* Add Client Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add New Client"
        description="Generates a scoped, passwordless client portal token automatically."
      >
        {createdToken ? (
          <div className="space-y-4">
            <p className="text-xs text-[#047857] font-medium">
              Client created. Copy and share their private portal link now:
            </p>
            <div className="p-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] font-mono text-xs text-[#111827] break-all">
              {typeof window !== 'undefined'
                ? `${window.location.origin}/portal/${createdToken}`
                : `/portal/${createdToken}`}
            </div>
            <div className="flex justify-between items-center">
              <CopyButton
                value={
                  typeof window !== 'undefined'
                    ? `${window.location.origin}/portal/${createdToken}`
                    : `/portal/${createdToken}`
                }
                label="Copy Portal Link"
              />
              <Button size="sm" onClick={() => setModalOpen(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <form action={handleCreate} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Company Name *</Label>
                <Input name="company_name" required placeholder="Nebula Labs Inc." />
              </div>
              <div>
                <Label>Contact Name *</Label>
                <Input name="contact_name" required placeholder="Elena Vance" />
              </div>
              <div>
                <Label>Contact Email *</Label>
                <Input name="contact_email" type="email" required placeholder="elena@nebulalabs.io" />
              </div>
              <div>
                <Label>Phone / WhatsApp</Label>
                <Input name="phone" placeholder="+1-415-555-0192" />
              </div>
              <div>
                <Label>Country</Label>
                <Input name="country" defaultValue="US" placeholder="US, IN, GB" />
              </div>
              <div>
                <Label>Preferred Currency</Label>
                <Select name="preferred_currency" defaultValue={baseCurrency}>
                  <option value="USD">USD</option>
                  <option value="INR">INR</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </Select>
              </div>
              <div>
                <Label>Tax / GST / EIN</Label>
                <Input name="tax_number" placeholder="Optional" />
              </div>
              <div>
                <Label>Status</Label>
                <Select name="status" defaultValue="active">
                  <option value="active">Active</option>
                  <option value="lead">Lead</option>
                  <option value="paused">Paused</option>
                </Select>
              </div>
            </div>
            <div>
              <Label>Internal Notes</Label>
              <Textarea name="notes" rows={2} placeholder="Billing preferences, Slack/Discord handle, etc." />
            </div>

            {errorMsg && <p className="text-xs text-[#BE123C]">{errorMsg}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Create Client
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
