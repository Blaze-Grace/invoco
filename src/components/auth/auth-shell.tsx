'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Globe2, FileCheck2, Sparkles } from 'lucide-react';
import { InvoCoLogo } from '@/components/brand/InvoCoLogo';

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F4F5F7] flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Brand Showcase Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-6 relative overflow-hidden bg-[#111827] text-white p-10 xl:p-14 flex-col justify-between">
        {/* Subtle ambient glows matching InvoCo palette */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#169195]/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -right-16 w-96 h-96 rounded-full bg-[#C4F468]/15 blur-3xl"
        />

        {/* Top Logo Pill */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-white/95 shadow-sm">
            <InvoCoLogo />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-white/85">
            <Sparkles className="w-3 h-3 text-[#C4F468]" />
            by ACROSS
          </span>
        </div>

        {/* Center Hero Copy + Bento Highlights */}
        <div className="relative z-10 space-y-8 my-auto py-8 max-w-lg">
          <div className="space-y-3">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#C4F468]">
              Agency Operating System
            </p>
            <h2 className="text-3xl xl:text-4xl font-bold tracking-tight leading-[1.15] text-white">
              Client ops, agreements &amp; multi-currency billing in one calm workspace.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Send zero-login client portals, track change orders with SHA-256 baseline snapshots, and get paid faster across INR, USD, EUR, and GBP.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#D8CEFF] text-[#111827] p-4 space-y-2">
              <div className="w-7 h-7 rounded-lg bg-white/70 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-[#111827]" />
              </div>
              <p className="text-xs font-bold leading-snug">Client Portals</p>
              <p className="text-[11px] text-[#111827]/75 leading-snug">
                Zero-login approvals &amp; e-signatures
              </p>
            </div>

            <div className="rounded-2xl bg-[#BBD5FF] text-[#111827] p-4 space-y-2">
              <div className="w-7 h-7 rounded-lg bg-white/70 flex items-center justify-center">
                <Globe2 className="w-4 h-4 text-[#111827]" />
              </div>
              <p className="text-xs font-bold leading-snug">Multi-Currency</p>
              <p className="text-[11px] text-[#111827]/75 leading-snug">
                UPI QR, GST, Wise &amp; FX snapshots
              </p>
            </div>

            <div className="rounded-2xl bg-[#8CE6B4] text-[#111827] p-4 space-y-2">
              <div className="w-7 h-7 rounded-lg bg-white/70 flex items-center justify-center">
                <FileCheck2 className="w-4 h-4 text-[#111827]" />
              </div>
              <p className="text-xs font-bold leading-snug">Change Orders</p>
              <p className="text-[11px] text-[#111827]/75 leading-snug">
                Live notes &amp; instant scope sign-off
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-5">
          <span>InvoCo by ACROSS</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
          </div>
        </div>
      </aside>

      {/* Right Auth Form Column */}
      <main className="flex-1 lg:col-span-6 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[440px] animate-page-enter space-y-5">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden justify-center pb-1">
            <InvoCoLogo />
          </div>

          <div className="bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_20px_50px_rgba(15,23,42,0.06)] p-7 sm:p-9 space-y-6">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                {subtitle}
              </p>
            </div>

            {children}
          </div>

          <p className="text-center text-[11px] text-[#9CA3AF]">
            Protected by workspace access control ·{' '}
            <Link href="/privacy" className="hover:text-[#4B5563] underline-offset-2 hover:underline">
              Privacy
            </Link>{' '}
            &amp;{' '}
            <Link href="/terms" className="hover:text-[#4B5563] underline-offset-2 hover:underline">
              Terms
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
