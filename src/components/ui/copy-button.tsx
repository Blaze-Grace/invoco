'use client';

import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { useToast } from './toast';
import { cn } from '@/lib/utils';

export function CopyButton({
  value,
  label,
  toastMessage = 'Copied to clipboard',
  className,
}: {
  value: string;
  label?: string;
  toastMessage?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast({ title: toastMessage, tone: 'success' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Clipboard access blocked', tone: 'error' });
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-mono text-slate-700 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer',
        className
      )}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-emerald-600" />
      ) : (
        <Copy className="w-3.5 h-3.5 text-slate-500" />
      )}
      {label && <span>{copied ? 'Copied' : label}</span>}
    </button>
  );
}
