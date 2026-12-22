'use client';

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { RevenueByCategory, SERVICE_CATEGORY_LABELS, formatCurrency } from '@/types/database';
import { useAppStore } from '@/store';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

interface RevenueDonutProps {
  data: RevenueByCategory[];
}

const CATEGORY_COLORS = ['#4f46e5', '#9333ea', '#0284c7', '#059669', '#d97706'];

export function RevenueDonut({ data }: RevenueDonutProps) {
  const { activeCurrency } = useAppStore();
  const total = data.reduce((acc, item) => acc + item.amount, 0);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-bold text-slate-900">
          Revenue by Service Line
        </CardTitle>
        <CardDescription className="text-xs text-slate-500">
          Distribution across agency core offerings
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-between pt-2">
        <div className="relative h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={4}
                dataKey="amount"
              >
                {data.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload as RevenueByCategory;
                    return (
                      <div className="rounded-xl bg-white border border-slate-200 p-2.5 shadow-xl text-xs">
                        <div className="font-bold text-slate-900">
                          {SERVICE_CATEGORY_LABELS[d.category]}
                        </div>
                        <div className="text-slate-600 font-mono mt-0.5">
                          {formatCurrency(d.amount, activeCurrency)} ({d.percentage}%)
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Donut Center Total */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
              Total Share
            </span>
            <span className="text-lg font-extrabold font-mono text-slate-900">
              {formatCurrency(total, activeCurrency).split('.')[0]}
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          {data.map((item, index) => (
            <div
              key={item.category}
              className="flex items-center justify-between text-xs py-0.5"
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }}
                />
                <span className="text-slate-700 truncate max-w-[140px] font-medium">
                  {SERVICE_CATEGORY_LABELS[item.category]}
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <span className="text-slate-500 text-[11px]">{item.percentage}%</span>
                <span className="text-slate-900 font-bold">
                  {formatCurrency(item.amount, activeCurrency)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
