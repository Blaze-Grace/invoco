import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'dark' | 'secondary' | 'ghost' | 'danger' | 'icon' | 'outline' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-[#C4F468] text-[#111827] font-semibold hover:bg-[#b6ea54] active:scale-[0.97] shadow-xs transition-all duration-150',
      dark:
        'bg-[#111827] text-white font-medium hover:bg-slate-800 active:scale-[0.97] shadow-xs transition-all duration-150',
      secondary:
        'bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F9FAFB] active:scale-[0.97] shadow-xs transition-all duration-150',
      outline:
        'bg-transparent text-[#111827] border border-[#E5E7EB] hover:bg-[#F9FAFB]',
      ghost:
        'bg-transparent text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6]',
      danger:
        'bg-[#FFF1F2] text-[#BE123C] border border-[#FFE4E6] hover:bg-rose-100',
      success:
        'bg-[#ECFDF5] text-[#047857] border border-[#D1FAE5] font-medium hover:bg-emerald-100',
      icon:
        'bg-white text-[#4B5563] border border-[#E5E7EB] hover:bg-[#F9FAFB] shadow-xs',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'h-8 px-3.5 text-xs rounded-xl',
      md: 'h-9 px-4 text-sm rounded-xl',
      lg: 'h-10 px-5 text-sm rounded-xl',
      icon: 'h-9 w-9 p-0 rounded-xl',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/30 focus-visible:outline-none whitespace-nowrap',
          variants[variant],
          sizes[variant === 'icon' ? 'icon' : size],
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
