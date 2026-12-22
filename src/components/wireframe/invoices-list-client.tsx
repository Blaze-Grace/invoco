'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Plus,
  Printer,
  Receipt,
  Search,
  Download,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { formatMoney } from '@/lib/money';
import { PageHeader } from '@/components/ui/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable, DataTableHead, DataTableBody, DataTableRow } from '@/components/ui/data-table';
import { CopyButton } from '@/components/ui/copy-button';
import { EmptyState } from '@/components/ui/empty-state';
import { buildSafeCsv } from '@/lib/csv';
import { useToast } from '@/components/ui/toast';

export function InvoicesListClient({
  invoices,
  clients,
}: {
  invoices: any[];
  clients: any[];
}) {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState('all');
  const [currencyFilter, setCurrencyFilter] = useState('all');
  const [search, setSearch] = useState('');

  const counts = {
    draft: invoices.filter((i) => i.status === 'draft').length,
    sent: invoices.filter((i) => ['sent', 'viewed', 'partially_paid'].includes(i.status)).length,
    overdue: invoices.filter((i) => i.status === 'overdue').length,
    paid: invoices.filter((i) => i.status === 'paid').length,
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const client = clients.find((c) => c.id === inv.client_id);
      const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
      const matchesCurrency = currencyFilter === 'all' || inv.currency === currencyFilter;
      const matchesSearch =
        !q ||
        (inv.invoice_number || '').toLowerCase().includes(q) ||
        (client?.company_name || '').toLowerCase().includes(q);
      return matchesStatus && matchesCurrency && matchesSearch;
    });
  }, [invoices, clients, statusFilter, currencyFilter, search]);

  function exportCsv() {
    const headers = ['Invoice #', 'Client', 'Issue Date', 'Due Date', 'Currency', 'Total', 'Balance Due', 'Status'];
    const rows = filtered.map((inv) => {
      const client = clients.find((c) => c.id === inv.client_id);
      return [
        inv.invoice_number,
        client?.company_name || '',
        inv.issue_date,
        inv.due_date,
        inv.currency,
        inv.total_amount,
        inv.balance_due,
        inv.status,
      ];
    });
    const a = document.createElement('a');
    a.href = buildSafeCsv(headers, rows);
    a.download = `invoco_invoices_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast({ title: 'Invoices CSV exported', tone: 'success' });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Billing"
        title={`Invoices (${invoices.length})`}
        subtitle="Create, send, and track client invoices and payment status."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={exportCsv}>
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
            <Link href="/invoices/new">
              <Button size="sm">
                <Plus className="w-3.5 h-3.5" />
                New Invoice
              </Button>
            </Link>
          </>
        }
      />

      {/* Integrated Invoices | Payments Ledger Tabs */}
      <div className="flex items-center gap-2 border-b border-[#EFEFED] pb-2">
        <Link
          href="/invoices"
          className="px-3.5 py-1.5 rounded-xl bg-[#C4F468] text-[#111827] text-xs font-semibold"
        >
          Invoices
        </Link>
        <Link
          href="/payments"
          className="px-3.5 py-1.5 rounded-xl text-[#6B7280] hover:text-[#111827] hover:bg-[#F9FAFB] text-xs font-medium"
        >
          Payments Ledger
        </Link>
      </div>

      {/* Pastel & Lime Summary Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassCard className="p-4 !bg-[#D8CEFF] !border-[#C7B8FF] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <FileText className="w-3.5 h-3.5" />
            </span>
            <span>Drafts</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{counts.draft}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#BBD5FF] !border-[#A3C4FF] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </span>
            <span>Waiting Payment</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{counts.sent}</p>
        </GlassCard>

        <GlassCard className="p-4 !bg-[#8CE6B4] !border-[#73DB9F] flex flex-col justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-6 h-6 rounded-lg bg-white/60 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
            <span>Paid</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827]">{counts.paid}</p>
        </GlassCard>

        <GlassCard
          className={`p-4 flex flex-col justify-between gap-2 ${
            counts.overdue > 0
              ? '!bg-rose-200 !border-rose-300 text-rose-950'
              : '!bg-[#169195] !border-[#137C80] text-white'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold opacity-90">
            <span className="w-6 h-6 rounded-lg bg-white/25 flex items-center justify-center">
              <AlertTriangle className="w-3.5 h-3.5" />
            </span>
            <span>Overdue</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums">{counts.overdue}</p>
        </GlassCard>
      </div>

      {/* Filter Chips & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['all', 'draft', 'sent', 'overdue', 'partially_paid', 'paid'].map((st) => (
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

          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-2.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice # or client..."
              className="pl-8"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No invoices match this filter"
          description="Create a new invoice or switch status filters."
        />
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {filtered.map((inv) => {
              const client = clients.find((c) => c.id === inv.client_id);
              const isOverdue = inv.status === 'overdue';
              return (
                <GlassCard key={inv.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="font-mono font-bold text-sm text-[#111827] hover:text-[#4F46E5]"
                      >
                        {inv.invoice_number}
                      </Link>
                      <p className="text-xs text-[#6B7280] mt-0.5">
                        {client?.company_name ?? '—'}
                      </p>
                    </div>
                    <StatusBadge status={inv.status} />
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-[#EFEFED]">
                    <span className={isOverdue ? 'text-[#BE123C] font-semibold font-mono' : 'text-[#6B7280] font-mono'}>
                      Due {inv.due_date}
                    </span>
                    <div className="text-right font-mono">
                      <span className="font-bold text-[#111827] block tabular-nums">
                        {formatMoney(Number(inv.balance_due), inv.currency)} due
                      </span>
                      <span className="text-[11px] text-[#6B7280] tabular-nums">
                        of {formatMoney(Number(inv.total_amount), inv.currency)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Link href={`/invoices/${inv.id}`} className="flex-1">
                      <Button size="sm" variant="outline" className="w-full min-h-[40px]">
                        Open Invoice
                      </Button>
                    </Link>
                    <Link href={`/invoices/${inv.id}/print`}>
                      <Button size="sm" variant="secondary" className="min-h-[40px]">
                        <Printer className="w-3.5 h-3.5" />
                        PDF
                      </Button>
                    </Link>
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
                  <th className="p-3.5">Invoice #</th>
                  <th className="p-3.5">Client</th>
                  <th className="p-3.5">Issued → Due</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Total</th>
                  <th className="p-3.5 text-right">Balance Due</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </DataTableHead>
              <DataTableBody>
                {filtered.map((inv) => {
                  const client = clients.find((c) => c.id === inv.client_id);
                  const isOverdue = inv.status === 'overdue';

                  return (
                    <DataTableRow key={inv.id}>
                      <td className="p-3.5 font-mono font-bold text-[#111827]">
                        <Link href={`/invoices/${inv.id}`} className="hover:text-[#4F46E5] transition-colors">
                          {inv.invoice_number}
                        </Link>
                      </td>
                      <td className="p-3.5 text-xs font-medium text-[#4B5563]">
                        {client?.company_name ?? '—'}
                      </td>
                      <td className="p-3.5 font-mono text-xs">
                        <span className="text-[#9CA3AF]">{inv.issue_date} → </span>
                        <span className={isOverdue ? 'text-[#BE123C] font-semibold' : 'text-[#4B5563]'}>
                          {inv.due_date}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="p-3.5 text-right font-mono tabular-nums text-[#6B7280]">
                        {formatMoney(Number(inv.total_amount), inv.currency)}
                      </td>
                      <td className="p-3.5 text-right font-mono tabular-nums font-bold text-[#111827]">
                        {formatMoney(Number(inv.balance_due), inv.currency)}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/invoices/${inv.id}`}
                            className="text-xs font-semibold text-[#4F46E5] hover:underline mr-1"
                          >
                            Open
                          </Link>
                          <CopyButton value={`/invoices/${inv.id}`} label="Link" />
                          <Link href={`/invoices/${inv.id}/print`}>
                            <Button size="sm" variant="ghost">
                              <Printer className="w-3.5 h-3.5" />
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </DataTableRow>
                  );
                })}
              </DataTableBody>
            </DataTable>
          </div>
        </>
      )}
    </div>
  );
}
