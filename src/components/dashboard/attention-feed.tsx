'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Clock,
  Eye,
  FileCheck2,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { AttentionItem } from '@/types/database';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface AttentionFeedProps {
  items: AttentionItem[];
}

export function AttentionFeed({ items }: AttentionFeedProps) {
  const getIcon = (type: AttentionItem['type']) => {
    switch (type) {
      case 'overdue_invoice':
        return <AlertTriangle className="w-4 h-4 text-rose-600" />;
      case 'pending_approval':
        return <Clock className="w-4 h-4 text-amber-600" />;
      case 'unsigned_proposal':
        return <Eye className="w-4 h-4 text-indigo-600" />;
      default:
        return <FileCheck2 className="w-4 h-4 text-blue-600" />;
    }
  };

  const getBorderColor = (urgency: AttentionItem['urgency']) => {
    switch (urgency) {
      case 'high':
        return 'border-rose-200/80 hover:border-rose-300 bg-rose-50/40 text-rose-900';
      case 'medium':
        return 'border-amber-200/80 hover:border-amber-300 bg-amber-50/40 text-amber-900';
      default:
        return 'border-indigo-200/80 hover:border-indigo-300 bg-indigo-50/40 text-indigo-900';
    }
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
            <span>Requires Attention</span>
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-mono font-bold">
              {items.length}
            </span>
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Action items directly impacting agency cashflow and project velocity
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3 pt-1">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center text-slate-400 text-xs">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mb-2" />
            <p>All clean! No overdue invoices or blocked deliverables.</p>
          </div>
        ) : (
          items.map((item) => (
            <Link
              key={item.entity_id}
              href={item.action_url}
              className={cn(
                'group flex items-start justify-between p-3.5 rounded-xl border transition-all duration-150',
                getBorderColor(item.urgency)
              )}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 p-1.5 rounded-lg bg-white border border-slate-200 shadow-2xs shrink-0">
                  {getIcon(item.type)}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed font-medium">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 group-hover:text-indigo-600 transition-colors shrink-0 ml-3">
                <span className="hidden sm:inline">Resolve</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  );
}
