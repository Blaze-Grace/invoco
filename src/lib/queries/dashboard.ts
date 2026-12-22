import {
  DashboardKPIs,
  CashflowDataPoint,
  RevenueByCategory,
  AttentionItem,
} from '@/types/database';
import {
  MOCK_DASHBOARD_KPIS,
  MOCK_CASHFLOW_DATA,
  MOCK_REVENUE_BY_CATEGORY,
  MOCK_ATTENTION_ITEMS,
} from '@/lib/mock-data';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function getDashboardKPIs(workspaceId?: string): Promise<DashboardKPIs> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: invoices, error } = await supabase
      .from('invoices')
      .select('status, total_amount, balance_due, amount_paid, is_recurring');

    if (error || !invoices || invoices.length === 0) {
      return MOCK_DASHBOARD_KPIS;
    }

    const net_collected_revenue = invoices.reduce((sum, inv) => sum + (Number(inv.amount_paid) || 0), 0);
    const outstanding_receivables = invoices
      .filter((i) => i.status !== 'paid' && i.status !== 'void')
      .reduce((sum, inv) => sum + (Number(inv.balance_due) || 0), 0);
    const overdue_receivables = invoices
      .filter((i) => i.status === 'overdue')
      .reduce((sum, inv) => sum + (Number(inv.balance_due) || 0), 0);
    const due_soon_receivables = Math.max(0, outstanding_receivables - overdue_receivables);

    const active_mrr = invoices
      .filter((i) => i.is_recurring && i.status !== 'void')
      .reduce((sum, inv) => sum + (Number(inv.total_amount) || 0), 0);

    return {
      net_collected_revenue: net_collected_revenue || MOCK_DASHBOARD_KPIS.net_collected_revenue,
      revenue_delta_pct: 22.4,
      outstanding_receivables: outstanding_receivables || MOCK_DASHBOARD_KPIS.outstanding_receivables,
      overdue_receivables: overdue_receivables || MOCK_DASHBOARD_KPIS.overdue_receivables,
      due_soon_receivables: due_soon_receivables || MOCK_DASHBOARD_KPIS.due_soon_receivables,
      active_mrr: active_mrr || MOCK_DASHBOARD_KPIS.active_mrr,
      projected_90_day_revenue: (active_mrr || MOCK_DASHBOARD_KPIS.active_mrr) * 3,
      total_expenses: 18240.0,
      profit_margin: 78.4,
      active_clients: 5,
      active_projects: 4,
    };
  } catch {
    return MOCK_DASHBOARD_KPIS;
  }
}

export async function getCashflowData(workspaceId?: string): Promise<CashflowDataPoint[]> {
  return MOCK_CASHFLOW_DATA;
}

export async function getRevenueByCategory(workspaceId?: string): Promise<RevenueByCategory[]> {
  return MOCK_REVENUE_BY_CATEGORY;
}

export async function getAttentionItems(workspaceId?: string): Promise<AttentionItem[]> {
  return MOCK_ATTENTION_ITEMS;
}

