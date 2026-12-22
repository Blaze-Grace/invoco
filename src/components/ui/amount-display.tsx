import React from 'react';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

export function AmountDisplay({
  amount,
  currency,
  baseAmount,
  baseCurrency,
  className,
}: {
  amount: number;
  currency: string;
  baseAmount?: number;
  baseCurrency?: string;
  className?: string;
}) {
  const showBase =
    baseCurrency &&
    baseCurrency.toUpperCase() !== currency.toUpperCase() &&
    typeof baseAmount === 'number';

  return (
    <span className={cn('inline-flex flex-col items-end font-mono tabular-nums text-slate-900', className)}>
      <span>{formatMoney(amount, currency)}</span>
      {showBase && (
        <span className="text-[10px] text-slate-400">
          ≈ {formatMoney(baseAmount!, baseCurrency)}
        </span>
      )}
    </span>
  );
}
