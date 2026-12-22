'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, Plus, Bell, Command, Menu } from 'lucide-react';
import { useAppStore, useCommandPaletteStore } from '@/store';
import { CurrencyCode } from '@/types/database';
import { Button } from '@/components/ui/button';

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': { title: 'Executive Command Center', subtitle: 'Real-time financial intelligence & operations' },
  '/invoices': { title: 'Invoice & Billing Engine', subtitle: 'Manage invoices, recurring schedules & collections' },
  '/invoices/new': { title: 'Live Invoice Studio', subtitle: 'Split-screen real-time invoice builder' },
  '/clients': { title: 'Client Intelligence CRM', subtitle: 'Client relationships, LTV & deliverable tracking' },
  '/projects': { title: 'Projects & Fulfillment', subtitle: 'Kanban boards, milestone deliverables & revisions' },
  '/proposals': { title: 'Proposals & Contracts', subtitle: 'High-converting SOWs & 1-click project conversion' },
  '/finances': { title: 'Finances & Tax Ledger', subtitle: 'Agency operating expenses & fiscal tax reports' },
};

const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'USD', label: 'USD ($)', symbol: '$' },
  { code: 'INR', label: 'INR (₹ - GST)', symbol: '₹' },
  { code: 'EUR', label: 'EUR (€)', symbol: '€' },
  { code: 'GBP', label: 'GBP (£)', symbol: '£' },
];

export function Topbar() {
  const pathname = usePathname();
  const { activeCurrency, setActiveCurrency, toggleSidebar } = useAppStore();
  const { open: openCommandPalette } = useCommandPaletteStore();

  const currentRouteMeta = ROUTE_TITLES[pathname] || {
    title: pathname.split('/')[1]?.toUpperCase() || 'InvoCo',
    subtitle: 'Agency Management Workspace',
  };

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between h-16 px-6 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      {/* Left: Mobile Toggle & Page Headings */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          aria-label="Toggle navigation menu"
          className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            {currentRouteMeta.title}
          </h1>
          <p className="text-xs text-slate-500 hidden sm:block">
            {currentRouteMeta.subtitle}
          </p>
        </div>
      </div>

      {/* Right: Actions, Global Search & Currency Switcher */}
      <div className="flex items-center gap-3">
        {/* Cmd + K Global Command Palette Button */}
        <button
          onClick={openCommandPalette}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100/80 border border-slate-200 text-xs text-slate-600 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-200/60 transition-all duration-150 shadow-xs"
        >
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden md:inline">Jump to client or invoice...</span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono bg-white text-slate-600 rounded border border-slate-300 shadow-2xs">
            <Command className="w-3 h-3" /> K
          </kbd>
        </button>

        {/* Currency Switcher Dropdown */}
        <div className="relative">
          <select
            value={activeCurrency}
            onChange={(e) => setActiveCurrency(e.target.value as CurrencyCode)}
            aria-label="Active currency selector"
            className="h-8 px-2.5 py-1 text-xs font-mono font-bold rounded-lg bg-white border border-slate-300 text-indigo-700 focus:outline-none focus:border-indigo-600 cursor-pointer hover:bg-slate-50 transition-colors shadow-2xs"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code} className="bg-white text-slate-900 font-sans">
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* Notifications */}
        <button
          aria-label="View notifications"
          className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-200/80 transition-colors"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
        </button>

        {/* Quick New Invoice Action */}
        <Link href="/invoices/new">
          <Button size="sm" className="hidden sm:flex items-center gap-1.5 text-xs font-semibold">
            <Plus className="w-3.5 h-3.5" />
            New Invoice
          </Button>
        </Link>
      </div>
    </header>
  );
}
