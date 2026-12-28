import Link from 'next/link';
import {
  ChevronRight,
  Plus,
  Wallet,
  Clock,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import { getWorkspaceData } from '@/lib/app-data';
import { formatMoney } from '@/lib/money';
import { GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { MonthlyCashflowChart, MonthlyCashflowPoint } from '@/components/dashboard/monthly-cashflow-chart';
import { ChangeRequestTracker } from '@/components/dashboard/change-request-tracker';
import { buildUnifiedActivityTimeline, formatRelativeTime } from '@/lib/activity';

export default async function DashboardPage() {
  const data = await getWorkspaceData();
  const baseCurrency = data.workspace.default_currency;
  const today = new Date();

  let collectedBase = 0;
  let outstandingBase = 0;
  let overdueBase = 0;
  let draftBase = 0;
  let draftCount = 0;

  const aging = {
    current: 0,
    days1_15: 0,
    days16_30: 0,
    days31Plus: 0,
  };

  for (const inv of data.invoices) {
    const fx = Number(inv.fx_rate_to_base || 1);
    if (inv.status === 'draft') {
      draftCount += 1;
      draftBase += Number(inv.total_amount || 0) * fx;
    }
    if (inv.status !== 'void') {
      collectedBase += Number(inv.amount_paid || 0) * fx;
    }
    if (['sent', 'viewed', 'partially_paid', 'overdue'].includes(inv.status) && Number(inv.balance_due) > 0) {
      const balBase = Number(inv.balance_due) * fx;
      outstandingBase += balBase;

      const due = new Date(`${inv.due_date}T00:00:00Z`);
      const diffDays = Math.floor((today.getTime() - due.getTime()) / 86400_000);
      if (diffDays > 0 || inv.status === 'overdue') {
        overdueBase += balBase;
      }

      if (diffDays <= 0) aging.current += balBase;
      else if (diffDays <= 15) aging.days1_15 += balBase;
      else if (diffDays <= 30) aging.days16_30 += balBase;
      else aging.days31Plus += balBase;
    }
  }

  const months: MonthlyCashflowPoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });

    let invoiced = 0;
    let collected = 0;
    for (const inv of data.invoices) {
      if (inv.status === 'void') continue;
      if (inv.issue_date?.startsWith(key)) {
        const fx = Number(inv.fx_rate_to_base || 1);
        invoiced += Number(inv.total_amount || 0) * fx;
        collected += Number(inv.amount_paid || 0) * fx;
      }
    }
    months.push({ month: label, invoiced, collected });
  }

  const activeProjectsCount = data.projects.filter((p) =>
    ['active', 'in_review'].includes(p.status)
  ).length;
  const pendingApprovals = data.approvals.filter((a) => a.status === 'pending');
  const pendingCRs = data.changeRequests.filter(
    (c) => c.status === 'pending_approval' || c.status === 'submitted'
  );
  const unverifiedPayments = data.payments.filter((p) => p.status === 'pending_verification');
  const overdueInvoices = data.invoices.filter((i) => i.status === 'overdue');

  const topClients = [...data.clients]
    .map((c) => {
      const clientInvs = data.invoices.filter((i) => i.client_id === c.id && i.status !== 'void');
      const paidTotal = clientInvs.reduce(
        (sum, i) => sum + Number(i.amount_paid || 0) * Number(i.fx_rate_to_base || 1),
        0
      );
      const ltv = Math.max(Number(c.lifetime_value || 0), paidTotal);
      const overdueCount = clientInvs.filter((i) => i.status === 'overdue').length;
      return { ...c, computedLtv: ltv, onTime: overdueCount === 0 };
    })
    .sort((a, b) => b.computedLtv - a.computedLtv)
    .slice(0, 5);

  const recentActivity = buildUnifiedActivityTimeline({
    invoices: data.invoices,
    payments: data.payments,
    agreements: data.agreements,
    approvals: data.approvals,
    changeRequests: data.changeRequests,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={`${today.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })} · ${data.workspace.brand_name}`}
      />

      {/* Top KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassCard className="p-5 flex flex-col justify-between space-y-4 !bg-[#D8CEFF] !border-[#C7B8FF]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-7 h-7 rounded-lg bg-white/60 text-[#111827] flex items-center justify-center">
              <Wallet className="w-3.5 h-3.5" />
            </span>
            <span>Payments Received</span>
          </div>
          <div>
            <p className="text-2xl sm:text-[28px] font-bold font-mono tabular-nums text-[#111827]">
              {formatMoney(collectedBase, baseCurrency)}
            </p>
            <p className="text-[11px] text-[#111827]/70 mt-1">Total collected ({baseCurrency})</p>
          </div>
        </GlassCard>

        <GlassCard className="p-5 flex flex-col justify-between space-y-4 !bg-[#BBD5FF] !border-[#A3C4FF]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-7 h-7 rounded-lg bg-white/60 text-[#111827] flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </span>
            <span>Unpaid Invoices</span>
          </div>
          <div>
            <p className="text-2xl sm:text-[28px] font-bold font-mono tabular-nums text-[#111827]">
              {formatMoney(outstandingBase, baseCurrency)}
            </p>
            <p className="text-[11px] text-[#111827]/70 mt-1">
              {draftCount > 0
                ? `${draftCount} draft (${formatMoney(draftBase, baseCurrency)}) · send to track`
                : 'Waiting for client payment'}
            </p>
          </div>
        </GlassCard>

        <GlassCard
          className={`p-5 flex flex-col justify-between space-y-4 ${
            overdueBase > 0
              ? '!bg-rose-200 !border-rose-300'
              : '!bg-[#8CE6B4] !border-[#73DB9F]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]/80">
            <span className="w-7 h-7 rounded-lg bg-white/60 text-[#111827] flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </span>
            <span>Overdue</span>
          </div>
          <div>
            <p className={`text-2xl sm:text-[28px] font-bold font-mono tabular-nums ${overdueBase > 0 ? 'text-rose-950' : 'text-[#111827]'}`}>
              {formatMoney(overdueBase, baseCurrency)}
            </p>
            <p className="text-[11px] text-[#111827]/70 mt-1">
              {overdueInvoices.length} invoice{overdueInvoices.length === 1 ? '' : 's'} past due date
            </p>
          </div>
        </GlassCard>

        <GlassCard className="p-5 flex flex-col justify-between space-y-4 !bg-[#169195] !border-[#137C80] text-white">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/80">Active Work</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-white">
              {activeProjectsCount} Projects <span className="text-xs font-sans font-normal text-white/80">· {pendingApprovals.length} waiting approval</span>
            </p>
          </div>
          <div>
            <Link href="/invoices/new">
              <Button size="sm" variant="primary">
                <Plus className="w-3.5 h-3.5" />
                Create Invoice
              </Button>
            </Link>
          </div>
        </GlassCard>
      </section>

      {/* Client Change Request Updates & Responses */}
      <ChangeRequestTracker
        changeRequests={data.changeRequests}
        clients={data.clients}
        projects={data.projects}
      />

      {/* Middle Row: Cashflow Bar Chart + Aging / Action Queue */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-8 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Income</h2>
              <p className="text-xs text-slate-400">12-month billed vs. collected ({baseCurrency})</p>
            </div>
            <Link href="/invoices">
              <Button size="sm" variant="primary">View Invoices</Button>
            </Link>
          </div>
          <MonthlyCashflowChart data={months} currency={baseCurrency} />
        </GlassCard>

        <GlassCard className="lg:col-span-4 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Unpaid Breakdown</h2>
              <p className="text-xs text-slate-400">Grouped by days overdue</p>
            </div>

            <div className="space-y-2">
              {[
                { label: 'Current', val: aging.current },
                { label: '1–15 days', val: aging.days1_15 },
                { label: '16–30 days', val: aging.days16_30 },
                { label: '31+ days', val: aging.days31Plus },
              ].map((row) => (
                <Link
                  key={row.label}
                  href="/invoices"
                  className="flex items-center justify-between p-3 rounded-xl bg-[#F7F8FA] hover:bg-slate-100 transition-colors text-xs"
                >
                  <span className="font-medium text-slate-700">{row.label}</span>
                  <span className="inline-flex items-center gap-2 font-mono font-semibold text-slate-900 privacy-sensitive">
                    {formatMoney(row.val, baseCurrency)}
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <Link href="/invoices" className="block">
            <Button variant="dark" className="w-full">
              View All Unpaid Invoices
            </Button>
          </Link>
        </GlassCard>
      </section>

      {/* Bottom Row: Top Clients Table + Action Queue / Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-8 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Top Clients</h2>
            <Link href="/clients">
              <Button size="sm" variant="primary">View All</Button>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-400">
                  <th className="pb-3">Company</th>
                  <th className="pb-3">Country</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Total Paid ({baseCurrency})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topClients.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 font-medium text-slate-900">
                      <Link href={`/clients/${client.id}`} className="hover:underline">
                        {client.company_name}
                      </Link>
                    </td>
                    <td className="py-3 text-xs text-slate-500 font-mono">
                      {client.country} · {client.preferred_currency}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={client.onTime ? 'active' : 'overdue'} />
                    </td>
                    <td className="py-3 text-right font-mono font-semibold text-slate-900 tabular-nums privacy-sensitive">
                      {formatMoney(client.computedLtv, baseCurrency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-4 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Needs Your Attention</h2>
            <span className="text-[11px] font-mono text-slate-400">Recent updates</span>
          </div>

          <div className="space-y-2.5 text-xs">
            {unverifiedPayments.map((pay) => (
              <Link
                key={pay.id}
                href="/payments"
                className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100/70 transition-colors"
              >
                <span className="font-medium text-amber-900">
                  Verify {pay.method.toUpperCase()} ({formatMoney(Number(pay.amount), pay.currency)})
                </span>
                <ChevronRight className="w-4 h-4 text-amber-700" />
              </Link>
            ))}

            {overdueInvoices.map((inv) => (
              <Link
                key={inv.id}
                href={`/invoices/${inv.id}`}
                className="flex items-center justify-between p-3 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100/70 transition-colors"
              >
                <span className="font-medium text-rose-900 font-mono">
                  Overdue: {inv.invoice_number}
                </span>
                <ChevronRight className="w-4 h-4 text-rose-700" />
              </Link>
            ))}

            {pendingCRs.map((cr) => (
              <Link
                key={cr.id}
                href={`/projects/${cr.project_id}`}
                className="flex items-center justify-between p-3 rounded-xl bg-[#F7F8FA] hover:bg-slate-100 transition-colors"
              >
                <span className="font-medium text-slate-800 truncate">CR: {cr.title}</span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            ))}

            {recentActivity.slice(0, 4).map((ev) => (
              <Link
                key={ev.id}
                href={ev.href}
                className="flex items-center justify-between p-3 rounded-xl bg-[#F7F8FA] hover:bg-slate-100 transition-colors"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-medium text-slate-800 truncate">{ev.title}</p>
                  <p className="text-[10px] font-mono text-slate-400">{formatRelativeTime(ev.timestamp)}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            ))}

            {unverifiedPayments.length === 0 &&
              overdueInvoices.length === 0 &&
              recentActivity.length === 0 && (
                <div className="flex items-center gap-2 text-slate-500 py-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>All queues clear.</span>
                </div>
              )}
          </div>

          <Link href="/clients" className="block pt-1">
            <button
              type="button"
              className="w-full py-2.5 rounded-xl bg-[#BBD5FF] hover:bg-[#a8c8ff] text-[#111827] text-xs font-semibold transition-colors cursor-pointer"
            >
              + Add New Client
            </button>
          </Link>
        </GlassCard>
      </section>
    </div>
  );
}
