'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, FileText, Sparkles, TrendingUp, Receipt } from 'lucide-react';
import { InvoCoLogo } from '@/components/brand/InvoCoLogo';

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-white overflow-hidden flex flex-col items-center justify-between px-4 py-10 sm:py-12">
      {/* Subtle Pastel Ambient Glows matching InvoCo Theme */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[520px] h-[220px] rounded-full bg-[#BBD5FF]/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 -left-24 w-80 h-80 rounded-full bg-[#D8CEFF]/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-10 -right-20 w-80 h-80 rounded-full bg-[#8CE6B4]/25 blur-3xl"
      />

      {/* Graceful Curved Sketch Line across bottom (Pitch-inspired, InvoCo colors) */}
      <svg
        aria-hidden
        viewBox="0 0 1440 260"
        fill="none"
        className="pointer-events-none hidden md:block absolute bottom-8 left-0 w-full h-56 opacity-70"
      >
        <path
          d="M 140 20 C 120 190, 420 245, 740 225 C 1030 207, 1140 170, 1275 185"
          stroke="#CBD5E1"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M 1275 185 Q 1300 172 1320 192 T 1365 184"
          stroke="#169195"
          strokeWidth="2.25"
          strokeLinecap="round"
        />
      </svg>

      {/* Floating Decorative Cards (Desktop & Tablet) */}
      {/* Top-Left: Mini Currency & Invoice Tile Cluster */}
      <div
        aria-hidden
        className="pointer-events-none hidden md:flex flex-col gap-2.5 absolute top-14 left-10 lg:left-20 -rotate-6 select-none"
      >
        <div className="flex items-center gap-2">
          <div className="w-11 h-11 rounded-2xl bg-[#C4F468] border border-[#b2e650] shadow-[0_10px_25px_rgba(17,24,39,0.08)] flex items-center justify-center font-mono font-bold text-[#111827] text-base">
            ₹
          </div>
          <div className="w-10 h-10 rounded-2xl bg-[#D8CEFF] border border-[#c7b8ff] shadow-[0_10px_25px_rgba(17,24,39,0.08)] flex items-center justify-center font-mono font-bold text-[#111827] text-sm translate-y-2">
            $
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_12px_30px_rgba(15,23,42,0.07)] px-3.5 py-2.5 flex items-center gap-2.5 translate-x-6">
          <span className="w-7 h-7 rounded-lg bg-[#169195]/15 text-[#169195] flex items-center justify-center">
            <Receipt className="w-4 h-4" />
          </span>
          <div>
            <p className="text-[11px] font-bold text-[#111827] font-mono">INV-1001</p>
            <p className="text-[10px] text-[#047857] font-semibold">Paid · Instant</p>
          </div>
        </div>
      </div>

      {/* Top-Right: Floating Client Approval Card */}
      <div
        aria-hidden
        className="pointer-events-none hidden md:block absolute top-16 right-10 lg:right-20 rotate-6 select-none"
      >
        <div className="rounded-2xl bg-[#8CE6B4] border border-[#73DB9F] shadow-[0_14px_32px_rgba(15,23,42,0.09)] p-3.5 w-48 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/80 text-[10px] font-bold text-[#111827]">
              <CheckCircle2 className="w-3 h-3 text-[#047857]" />
              Approved
            </span>
            <Sparkles className="w-3.5 h-3.5 text-[#111827]/70" />
          </div>
          <p className="text-xs font-bold text-[#111827] leading-snug">
            Scope &amp; Milestone Signed
          </p>
          <div className="h-1.5 w-24 rounded-full bg-white/60" />
        </div>
      </div>

      {/* Bottom-Left: Floating Cashflow & Agreement Pastel Cards */}
      <div
        aria-hidden
        className="pointer-events-none hidden md:flex items-end gap-3 absolute bottom-14 left-8 lg:left-16 select-none"
      >
        <div className="rounded-2xl bg-[#D8CEFF] border border-[#C7B8FF] shadow-[0_16px_34px_rgba(15,23,42,0.08)] p-4 w-44 -rotate-6 space-y-2">
          <div className="flex items-center justify-between text-[#111827]">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">
              Monthly Income
            </span>
            <TrendingUp className="w-3.5 h-3.5" />
          </div>
          <div className="flex items-end gap-1.5 h-10 pt-1">
            <span className="w-3 h-4 rounded-t bg-white/75" />
            <span className="w-3 h-6 rounded-t bg-white/85" />
            <span className="w-3 h-5 rounded-t bg-white/75" />
            <span className="w-3 h-9 rounded-t bg-[#111827]" />
            <span className="w-3 h-7 rounded-t bg-white/90" />
          </div>
        </div>

        <div className="rounded-2xl bg-[#BBD5FF] border border-[#A3C4FF] shadow-[0_12px_28px_rgba(15,23,42,0.07)] px-3.5 py-2.5 rotate-3 flex items-center gap-2 -translate-y-4">
          <FileText className="w-4 h-4 text-[#111827]" />
          <span className="text-[11px] font-bold text-[#111827]">SHA-256 Verified</span>
        </div>
      </div>

      {/* Bottom-Right: Floating Studio Card */}
      <div
        aria-hidden
        className="pointer-events-none hidden md:block absolute bottom-16 right-10 lg:right-20 -rotate-3 select-none"
      >
        <div className="rounded-2xl bg-[#169195] text-white shadow-[0_16px_36px_rgba(22,145,149,0.22)] p-4 w-48 space-y-2">
          <p className="text-[10px] font-mono uppercase tracking-wider text-white/80">
            Client Portal
          </p>
          <p className="text-xs font-semibold leading-snug">
            Zero-login review &amp; UPI QR pay
          </p>
          <span className="inline-block px-2.5 py-1 rounded-lg bg-[#C4F468] text-[#111827] text-[10px] font-bold">
            Live Ready
          </span>
        </div>
      </div>

      {/* Top Spacer */}
      <div className="h-4" />

      {/* Center Minimal Stack */}
      <main className="relative z-10 w-full max-w-[360px] flex flex-col items-center text-center animate-page-enter">
        <Link href="/login" className="mb-5 inline-flex items-center">
          <InvoCoLogo />
        </Link>

        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111827]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1.5 leading-relaxed">
            {subtitle}
          </p>
        )}

        <div className="w-full mt-7 space-y-3 text-left">{children}</div>
      </main>

      {/* Bottom Legal Footer */}
      <footer className="relative z-10 max-w-xs text-center text-[11px] text-[#6B7280] leading-relaxed pt-8">
        By continuing, you agree to InvoCo&apos;s{' '}
        <Link href="/terms" className="text-[#169195] font-medium hover:underline">
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="text-[#169195] font-medium hover:underline">
          Privacy Policy
        </Link>
        .
      </footer>
    </div>
  );
}
