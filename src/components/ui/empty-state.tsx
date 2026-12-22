import React from 'react';
import { LucideIcon } from 'lucide-react';
import { GlassCard } from './glass-card';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <GlassCard variant="default" className="p-10 text-center flex flex-col items-center justify-center space-y-3">
      <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
        <Icon className="w-5 h-5" />
      </div>
      <div className="space-y-1 max-w-sm">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </GlassCard>
  );
}
