'use client';

import React from 'react';
import Link from 'next/link';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F5F7]">
      <GlassCard variant="elevated" className="max-w-md w-full p-8 text-center space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-rose-600">Workspace Error</p>
        <h1 className="text-xl font-bold text-slate-900">Something went wrong</h1>
        <p className="text-xs text-slate-500">
          An unexpected error occurred while loading this view. Your data remains safe.
        </p>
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
