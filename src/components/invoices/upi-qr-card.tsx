'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { formatMoney } from '@/lib/money';
import { CopyButton } from '@/components/ui/copy-button';

export function UpiQrCard({
  upiId,
  brandName,
  balanceDue,
  invoiceNumber,
  variant = 'dark',
}: {
  upiId: string;
  brandName: string;
  balanceDue: number;
  invoiceNumber: string;
  variant?: 'dark' | 'print';
}) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');

  const amount2dp = balanceDue.toFixed(2);
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    brandName
  )}&am=${amount2dp}&cu=INR&tn=${encodeURIComponent(invoiceNumber)}`;

  useEffect(() => {
    let active = true;
    QRCode.toString(upiUri, {
      type: 'svg',
      margin: 1,
      width: 148,
      color: { dark: '#050507', light: '#FFFFFF' },
    })
      .then((svg) => {
        if (active) setSvgMarkup(svg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [upiUri]);

  if (!upiId || balanceDue <= 0) return null;

  return (
    <div
      className={
        variant === 'print'
          ? 'inline-flex items-center gap-4 border border-neutral-300 rounded-lg p-3 bg-white text-neutral-900 break-inside-avoid'
          : 'inline-flex flex-col sm:flex-row items-center gap-4 rounded-2xl bg-white border border-slate-200 p-4 shadow-xs'
      }
    >
      {/* Crisp white quiet-zone container for reliable mobile scanning */}
      <div className="bg-white p-2.5 rounded-xl shrink-0 border border-slate-200">
        {svgMarkup ? (
          <div
            className="w-[128px] h-[128px] [&>svg]:w-full [&>svg]:h-full"
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />
        ) : (
          <div className="w-[128px] h-[128px] bg-neutral-100 animate-pulse rounded" />
        )}
      </div>

      <div className="space-y-1.5 text-xs">
        <p className={variant === 'print' ? 'font-mono font-bold text-neutral-900' : 'font-mono font-semibold text-[#169195]'}>
          SCAN TO PAY VIA UPI
        </p>
        <p className={variant === 'print' ? 'font-mono text-neutral-700' : 'font-mono text-slate-700 privacy-sensitive'}>
          {upiId}
        </p>
        <p className={variant === 'print' ? 'font-mono font-bold text-neutral-950' : 'font-mono font-semibold text-slate-900 tabular-nums privacy-sensitive'}>
          Exact Amount: {formatMoney(balanceDue, 'INR')}
        </p>
        {variant === 'dark' && (
          <div className="pt-1">
            <CopyButton value={upiId} label="Copy UPI ID" toastMessage="UPI ID copied" />
          </div>
        )}
      </div>
    </div>
  );
}

