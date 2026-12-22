'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface TabItem<T extends string> {
  key: T;
  label: string;
  count?: number;
}

export function Tabs<T extends string>({
  items,
  active,
  onChange,
  className,
}: {
  items: TabItem<T>[];
  active: T;
  onChange: (key: T) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-1.5 overflow-x-auto border-b border-[#EFEFED] pb-2',
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.key === active;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer flex items-center gap-1.5',
              isActive
                ? 'bg-[#C4F468] text-[#111827] font-semibold'
                : 'text-[#6B7280] hover:text-[#111827] hover:bg-white'
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-mono',
                  isActive
                    ? 'bg-[#111827]/10 text-[#111827]'
                    : 'bg-[#F3F4F6] text-[#6B7280]'
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
