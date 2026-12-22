import React from 'react';
import { getStatusStyle } from '@/lib/status-styles';
import { cn } from '@/lib/utils';

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const style = getStatusStyle(status);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium font-mono tracking-tight whitespace-nowrap',
        style.pillClass,
        className
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', style.dotClass)} />
      <span>{style.label}</span>
    </span>
  );
}

