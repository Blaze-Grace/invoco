'use client';

import React, { useState } from 'react';
import { formatMoney } from '@/lib/money';
import { EmptyState } from '@/components/ui/empty-state';
import { BarChart3 } from 'lucide-react';

export interface MonthlyCashflowPoint {
  month: string;
  invoiced: number;
  collected: number;
}

export function MonthlyCashflowChart({
  data,
  currency,
}: {
  data: MonthlyCashflowPoint[];
  currency: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const hasData = data.some((d) => d.invoiced > 0 || d.collected > 0);
  if (!hasData) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No cashflow data yet"
        description="Issue your first invoice to populate the 12-month invoiced vs. collected chart."
      />
    );
  }

  const maxVal = Math.max(...data.flatMap((d) => [d.invoiced, d.collected]), 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#4B5563]">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#C4B5FD]" />
            Invoiced
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#4B5563]">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#6EE7B7]" />
            Collected
          </span>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="font-mono text-[11px] bg-slate-900 text-white px-2.5 py-1 rounded-lg">
            <span className="text-slate-400 mr-2">{data[hoveredIdx].month}</span>
            <span className="text-violet-200 mr-2">
              Inv: {formatMoney(data[hoveredIdx].invoiced, currency)}
            </span>
            <span className="text-emerald-200">
              Col: {formatMoney(data[hoveredIdx].collected, currency)}
            </span>
          </div>
        )}
      </div>

      <div className="h-52 flex items-end gap-2 pt-4 border-b border-slate-100 pb-2">
        {data.map((point, idx) => {
          const invH = Math.max(Math.round((point.invoiced / maxVal) * 100), point.invoiced > 0 ? 6 : 0);
          const colH = Math.max(Math.round((point.collected / maxVal) * 100), point.collected > 0 ? 6 : 0);
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={point.month}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer"
            >
              <div className="w-full flex items-end justify-center gap-1 h-40">
                <div
                  style={{ height: `${invH}%` }}
                  className={`w-2.5 sm:w-3 rounded-t-md bg-[#C4B5FD] transition-all duration-150 ${
                    isHovered ? 'bg-[#A78BFA]' : ''
                  }`}
                />
                <div
                  style={{ height: `${colH}%` }}
                  className={`w-2.5 sm:w-3 rounded-t-md bg-[#6EE7B7] transition-all duration-150 ${
                    isHovered ? 'bg-[#34D399]' : ''
                  }`}
                />
              </div>
              <span className="text-[10px] font-mono text-slate-400 group-hover:text-slate-900 truncate">
                {point.month}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
