'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Receipt,
  Users,
  FolderKanban,
  FileText,
  Wallet,
  PlusCircle,
  Building,
  ArrowRight,
  X,
} from 'lucide-react';
import { useCommandPaletteStore } from '@/store';
import { MOCK_CLIENTS, MOCK_INVOICES } from '@/lib/mock-data';

export function CommandPalette() {
  const router = useRouter();
  const { isOpen, close, toggle } = useCommandPaletteStore();
  const [search, setSearch] = useState('');

  // Keyboard shortcut Cmd+K / Ctrl+K and Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        toggle();
      }
      if (e.key === 'Escape' && isOpen) {
        close();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, toggle, close]);

  if (!isOpen) return null;

  const navigateTo = (path: string) => {
    close();
    setSearch('');
    router.push(path);
  };

  const filteredClients = MOCK_CLIENTS.filter(
    (c) =>
      c.company_name.toLowerCase().includes(search.toLowerCase()) ||
      c.contact_name?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredInvoices = MOCK_INVOICES.filter(
    (i) =>
      i.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
      i.notes?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-2xl">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-200">
          <Search className="w-5 h-5 text-indigo-600 shrink-0 mr-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Type a command, jump to client, or search invoices..."
            autoFocus
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            onClick={close}
            aria-label="Close command palette"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4 text-xs">
          {/* Quick Actions */}
          <div>
            <span className="px-2 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
              Quick Actions
            </span>
            <div className="mt-1 space-y-1">
              <button
                onClick={() => navigateTo('/invoices/new')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-800 hover:bg-indigo-50 hover:text-indigo-900 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <PlusCircle className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold">Create New Invoice</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-indigo-600" />
              </button>

              <button
                onClick={() => navigateTo('/proposals')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-800 hover:bg-purple-50 hover:text-purple-900 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-purple-600" />
                  <span className="font-semibold">Draft Proposal & SOW</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-purple-600" />
              </button>

              <button
                onClick={() => navigateTo('/clients')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-800 hover:bg-emerald-50 hover:text-emerald-900 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span className="font-semibold">Add New Client Account</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-emerald-600" />
              </button>

              <button
                onClick={() => navigateTo('/finances')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-800 hover:bg-amber-50 hover:text-amber-900 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Wallet className="w-4 h-4 text-amber-600" />
                  <span className="font-semibold">Log Expense or Contractor Payout</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-amber-600" />
              </button>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <span className="px-2 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
              Navigation
            </span>
            <div className="mt-1 grid grid-cols-2 gap-1">
              <button
                onClick={() => navigateTo('/dashboard')}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <Receipt className="w-4 h-4 text-indigo-600" />
                <span>Executive Dashboard</span>
              </button>
              <button
                onClick={() => navigateTo('/invoices')}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <Receipt className="w-4 h-4 text-blue-600" />
                <span>Invoice Engine</span>
              </button>
              <button
                onClick={() => navigateTo('/clients')}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <Building className="w-4 h-4 text-teal-600" />
                <span>Clients CRM</span>
              </button>
              <button
                onClick={() => navigateTo('/projects')}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <FolderKanban className="w-4 h-4 text-amber-600" />
                <span>Projects Kanban</span>
              </button>
            </div>
          </div>

          {/* Filtered Clients */}
          {filteredClients.length > 0 && (
            <div>
              <span className="px-2 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Clients ({filteredClients.length})
              </span>
              <div className="mt-1 space-y-1">
                {filteredClients.map((client) => (
                  <button
                    key={client.id}
                    onClick={() => navigateTo(`/clients/${client.id}`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-800 hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-6 h-6 rounded-md bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-[10px]">
                        {client.company_name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="text-left">
                        <div className="font-semibold">{client.company_name}</div>
                        <div className="text-[10px] text-slate-500">{client.contact_name} · {client.country}</div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-indigo-600 font-semibold">
                      View Dossier →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Filtered Invoices */}
          {filteredInvoices.length > 0 && (
            <div>
              <span className="px-2 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Invoices ({filteredInvoices.length})
              </span>
              <div className="mt-1 space-y-1">
                {filteredInvoices.map((inv) => (
                  <button
                    key={inv.id}
                    onClick={() => navigateTo(`/invoices/${inv.id}`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-800 hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Receipt className="w-4 h-4 text-slate-500" />
                      <div className="text-left">
                        <span className="font-mono font-bold">{inv.invoice_number}</span>
                        <span className="text-[10px] text-slate-500 ml-2">Due {inv.due_date}</span>
                      </div>
                    </div>
                    <span className="font-mono text-emerald-700 font-bold">
                      {inv.currency} {inv.total_amount.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-500">
          <span>Navigate with mouse or keyboard</span>
          <div>
            <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-mono shadow-2xs">ESC</kbd> to close
          </div>
        </div>
      </div>
    </div>
  );
}
