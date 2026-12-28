'use client';

import React from 'react';
import Link from 'next/link';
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
    <div className="relative min-h-screen bg-white overflow-hidden flex items-center justify-center p-4 sm:p-6">
      {/* Centered 4:3 Stage keeping 3D clay models close around the form */}
      <div className="relative w-full max-w-[1060px] min-h-[620px] sm:min-h-[680px] flex flex-col items-center justify-between py-8 sm:py-10 px-4">
        {/* Custom 3D Clay InvoCo-Themed Frame Illustration (Desktop & Tablet) */}
        <div
          aria-hidden
          className="pointer-events-none hidden md:flex absolute inset-0 items-center justify-center select-none"
        >
          <img
            src="/auth-3d-frame.jpg"
            alt=""
            className="w-full h-full max-h-[760px] object-contain object-center"
          />
        </div>

        {/* Top Spacer */}
        <div className="h-4" />

        {/* Center Minimal Stack */}
        <main className="relative z-10 w-full max-w-[330px] flex flex-col items-center text-center animate-page-enter">
          <Link href="/login" className="mb-4 inline-flex items-center">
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

          <div className="w-full mt-6 space-y-3 text-left">{children}</div>
        </main>

        {/* Bottom Legal Footer */}
        <footer className="relative z-10 max-w-xs text-center text-[11px] text-[#6B7280] leading-relaxed pt-6">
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
    </div>
  );
}
