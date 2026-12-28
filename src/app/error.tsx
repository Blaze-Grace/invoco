'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Workspace Error]', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F5F7]">
      <GlassCard variant="elevated" className="max-w-md w-full p-8 text-center space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-rose-600">Workspace Error</p>
        <h1 className="text-xl font-bold text-slate-900">Something went wrong</h1>
        <p className="text-xs text-slate-500">
          An unexpected error occurred while loading this view. Your data remains safe.
        </p>
        {(error?.message || error?.digest) && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-left text-[11px] font-mono text-rose-700 break-words">
            {error.message || 'Server rendering error'}
            {error.digest && <span className="block text-[10px] opacity-75 mt-1">Ref: {error.digest}</span>}
          </div>
        )}
        <div className="flex justify-center gap-2 pt-2">
          <Button size="sm" onClick={() => reset()}>
            Try Again
          </Button>
          <Link href="/dashboard">
            <Button size="sm" variant="secondary">Dashboard</Button>
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
