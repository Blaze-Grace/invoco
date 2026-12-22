import React from 'react';
import { cn } from '@/lib/utils';

export type GlassCardVariant = 'default' | 'elevated' | 'interactive' | 'inset';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: GlassCardVariant;
  accentTop?: boolean;
}

const VARIANT_CLASSES: Record<GlassCardVariant, string> = {
  default:
    'bg-white border border-[#E5E7EB] shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
  elevated:
    'bg-white border border-[#E5E7EB] shadow-[0_8px_24px_-8px_rgba(15,23,42,0.08)]',
  interactive:
    'bg-white border border-[#E5E7EB] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:border-[#D1D5DB] hover:shadow-[0_10px_24px_-8px_rgba(15,23,42,0.10)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
  inset:
    'bg-[#F9FAFB] border border-[#E5E7EB]',
};

export function GlassCard({
  variant = 'default',
  accentTop = false,
  className,
  children,
  ...props
}: GlassCardProps) {
  return (
    <div
      className={cn(
        'relative rounded-2xl overflow-hidden text-[#111827]',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {accentTop && (
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 right-0 h-[3px] bg-[#C4F468]"
        />
      )}
      {children}
    </div>
  );
}
