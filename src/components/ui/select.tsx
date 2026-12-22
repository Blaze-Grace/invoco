import * as React from 'react';
import { cn } from '@/lib/utils';

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          'w-full h-9 rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-sm text-slate-900 transition-colors duration-150 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none disabled:opacity-50',
          className
        )}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = 'Select';
