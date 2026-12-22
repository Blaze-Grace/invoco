'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Repeat,
  Percent,
  Send,
  CheckCircle,
} from 'lucide-react';
import { DashboardKPIs, formatCurrency } from '@/types/database';
import { useAppStore } from '@/store';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface KPIGridProps {
  kpis: DashboardKPIs;
}

export function KPIGrid({ kpis }: KPIGridProps) {
  const { activeCurrency } = useAppStore();
  const [nudged, setNudged] = useState(false);

  const handleNudgeAllOverdue = () => {
    setNudged(true);
    setTimeout(() => setNudged(false), 3500);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
      {/* 1. Net Collected Revenue */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <Card className="p-6 relative overflow-hidden group hover:border-indigo-300 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider font-mono">
              Net Collected Revenue
            </span>
            <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80">
              <TrendingUp className="w-3 h-3" />
              <span>+{kpis.revenue_delta_pct}% MoM</span>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
              {formatCurrency(kpis.net_collected_revenue, activeCurrency)}
            </div>
            <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
              <span>Fiscal YTD</span>
              <span className="text-slate-300">·</span>
              <span className="text-emerald-700 font-semibold">99.2% Collection Efficiency</span>
            </p>
          </div>
        </Card>
      </motion.div>

      {/* 2. Outstanding Receivables & Nudge Overdue */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.05 }}
      >
        <Card className="p-6 relative overflow-hidden group hover:border-amber-300 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider font-mono">
              Pending Receivables
            </span>
            <span className="text-[11px] font-mono font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200/80">
              Overdue: {formatCurrency(kpis.overdue_receivables, activeCurrency)}
            </span>
          </div>

          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
              {formatCurrency(kpis.outstanding_receivables, activeCurrency)}
            </div>

            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
              <span className="text-[11px] text-slate-500">
                Due soon: <strong className="text-slate-800 font-mono">{formatCurrency(kpis.due_soon_receivables, activeCurrency)}</strong>
              </span>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleNudgeAllOverdue}
                className="h-7 px-2 text-[11px] font-bold text-amber-700 hover:text-amber-800 hover:bg-amber-50"
              >
                {nudged ? (
                  <span className="flex items-center gap-1 text-emerald-700">
                    <CheckCircle className="w-3 h-3" /> Nudged!
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <Send className="w-3 h-3" /> Nudge Overdue
                  </span>
                )}
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* 3. Active MRR & Retainer Pipeline */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.1 }}
      >
        <Card className="p-6 relative overflow-hidden group hover:border-purple-300 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider font-mono">
              Active Retainer MRR
            </span>
            <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200/80">
              <Repeat className="w-3 h-3" />
              <span>Contracted</span>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
              {formatCurrency(kpis.active_mrr, activeCurrency)}
              <span className="text-sm font-normal text-slate-500">/mo</span>
            </div>
            <p className="text-xs text-slate-500 mt-1.5 flex items-center justify-between">
              <span>90-Day Projected:</span>
              <span className="font-mono text-slate-800 font-bold">
                {formatCurrency(kpis.projected_90_day_revenue, activeCurrency)}
              </span>
            </p>
          </div>
        </Card>
      </motion.div>

      {/* 4. Effective Profit Margin */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.15 }}
      >
        <Card className="p-6 relative overflow-hidden group hover:border-teal-300 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider font-mono">
              Effective Profit Margin
            </span>
            <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200/80">
              <Percent className="w-3 h-3" />
              <span>Net Agency</span>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
              {kpis.profit_margin}%
            </div>
            <p className="text-xs text-slate-500 mt-1.5 flex items-center justify-between">
              <span>Expenses Logged:</span>
              <span className="font-mono text-rose-600 font-semibold">
                -{formatCurrency(kpis.total_expenses, activeCurrency)}
              </span>
            </p>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
