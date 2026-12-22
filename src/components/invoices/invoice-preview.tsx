'use client';

import React from 'react';
import { useInvoiceStudioStore } from '@/store';
import { MOCK_WORKSPACE } from '@/lib/mock-data';
import { formatCurrency } from '@/types/database';
import { Sparkles, Sun, Moon, QrCode } from 'lucide-react';

export function InvoicePreview() {
  const {
    selectedClient,
    currency,
    issueDate,
    dueDate,
    invoiceNumber,
    lineItems,
    discountType,
    discountValue,
    discountAmount,
    taxLabel,
    taxRatePercentage,
    taxAmount,
    isGstSplit,
    cgstRate,
    sgstRate,
    igstRate,
    subtotal,
    totalAmount,
    notes,
    termsAndConditions,
    previewTheme,
    setPreviewTheme,
  } = useInvoiceStudioStore();

  const isDark = previewTheme === 'obsidian';

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Theme Switcher Header */}
      <div className="flex items-center justify-between px-2">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-500 font-semibold">
          Live A4 Sheet Preview
        </span>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs">
          <button
            onClick={() => setPreviewTheme('minimal')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
              !isDark
                ? 'bg-white text-slate-900 font-bold shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-500" /> Clean Print
          </button>
          <button
            onClick={() => setPreviewTheme('obsidian')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
              isDark
                ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Moon className="w-3.5 h-3.5" /> Obsidian Executive
          </button>
        </div>
      </div>

      {/* A4 Document Canvas */}
      <div
        className={`w-full rounded-2xl shadow-2xl transition-all duration-300 p-8 sm:p-10 font-sans border ${
          isDark
            ? 'bg-[#0A0D14] border-white/[0.1] text-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.8)]'
            : 'bg-white border-slate-200 text-slate-900 shadow-xl'
        }`}
      >
        {/* Invoice Top Row */}
        <div className="flex items-start justify-between pb-8 border-b border-inherit">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-bold text-white text-xs">
                AP
              </div>
              <span className={`text-base font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-950'}`}>
                {MOCK_WORKSPACE.agency_name}
              </span>
            </div>
            <div className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              <p>{MOCK_WORKSPACE.address_json.line1}</p>
              <p>{MOCK_WORKSPACE.address_json.city}, {MOCK_WORKSPACE.address_json.state} {MOCK_WORKSPACE.address_json.postal_code}</p>
              <p className="font-mono pt-1 font-medium">{MOCK_WORKSPACE.tax_id_label}: {MOCK_WORKSPACE.tax_id_value}</p>
            </div>
          </div>

          <div className="text-right space-y-1">
            <span className={`text-2xl font-black font-mono tracking-tight uppercase ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
              INVOICE
            </span>
            <div className="font-mono font-bold text-xs text-inherit">
              {invoiceNumber || 'INV-2026-0044'}
            </div>
            <div className={`text-[11px] font-mono space-y-0.5 pt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <p>Issued: <strong className="text-inherit">{issueDate}</strong></p>
              <p>Due: <strong className={isDark ? 'text-amber-400' : 'text-amber-600'}>{dueDate}</strong></p>
            </div>
          </div>
        </div>

        {/* Client Billing Details */}
        <div className="py-6 border-b border-inherit grid grid-cols-2 gap-6 text-xs">
          <div>
            <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider block mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              BILLED TO:
            </span>
            {selectedClient ? (
              <div className="space-y-1">
                <div className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {selectedClient.company_name}
                </div>
                <div className={isDark ? 'text-slate-400' : 'text-slate-600'}>
                  {selectedClient.contact_name} ({selectedClient.contact_email})
                </div>
                <div className={isDark ? 'text-slate-400' : 'text-slate-600'}>
                  {selectedClient.country}
                </div>
                {selectedClient.tax_number && (
                  <div className="font-mono pt-1 text-[11px] font-medium text-inherit">
                    Tax/GST ID: {selectedClient.tax_number}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-400 italic">Select a client account to preview</div>
            )}
          </div>

          <div className="text-right">
            <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider block mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              PAYMENT METHOD & CURRENCY:
            </span>
            <div className="font-mono text-xs space-y-1">
              <span className={`inline-block px-2 py-0.5 rounded font-bold ${isDark ? 'bg-indigo-500/20 text-indigo-300' : 'bg-indigo-100 text-indigo-700'}`}>
                {currency} Settlement
              </span>
              <p className={isDark ? 'text-slate-400' : 'text-slate-500'}>
                ACH / Wire / UPI / Stripe
              </p>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="py-6 border-b border-inherit">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b font-mono font-semibold text-[10px] uppercase tracking-wider ${isDark ? 'border-white/[0.08] text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                <th className="pb-2.5">Scope Item</th>
                <th className="pb-2.5 text-center">Qty</th>
                <th className="pb-2.5 text-right">Unit Price</th>
                <th className="pb-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className={`divide-y font-sans ${isDark ? 'divide-white/[0.04]' : 'divide-slate-100'}`}>
              {lineItems.map((item, idx) => (
                <tr key={idx} className="py-3">
                  <td className="py-3 pr-4">
                    <div className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {item.title || 'Untitled Deliverable'}
                    </div>
                    {item.description && (
                      <div className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {item.description}
                      </div>
                    )}
                  </td>
                  <td className="py-3 text-center font-mono text-inherit">
                    {item.quantity}
                  </td>
                  <td className="py-3 text-right font-mono text-inherit">
                    {formatCurrency(item.unit_price, currency)}
                  </td>
                  <td className={`py-3 text-right font-mono font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {formatCurrency(item.quantity * item.unit_price, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Breakdown */}
        <div className="py-6 flex justify-end">
          <div className="w-64 space-y-2 text-xs font-mono">
            <div className="flex justify-between text-inherit">
              <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Subtotal:</span>
              <span className="font-semibold">{formatCurrency(subtotal, currency)}</span>
            </div>

            {discountType && discountAmount > 0 && (
              <div className="flex justify-between text-rose-500">
                <span>Discount ({discountType === 'percentage' ? `${discountValue}%` : 'Fixed'}):</span>
                <span>-{formatCurrency(discountAmount, currency)}</span>
              </div>
            )}

            {isGstSplit ? (
              <>
                <div className="flex justify-between text-inherit">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>CGST ({cgstRate}%):</span>
                  <span>{formatCurrency((subtotal - discountAmount) * (cgstRate / 100), currency)}</span>
                </div>
                <div className="flex justify-between text-inherit">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>SGST ({sgstRate}%):</span>
                  <span>{formatCurrency((subtotal - discountAmount) * (sgstRate / 100), currency)}</span>
                </div>
              </>
            ) : (
              taxRatePercentage > 0 && (
                <div className="flex justify-between text-inherit">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>{taxLabel} ({taxRatePercentage}%):</span>
                  <span>{formatCurrency(taxAmount, currency)}</span>
                </div>
              )
            )}

            <div className={`pt-3 border-t flex justify-between text-sm font-extrabold ${isDark ? 'border-white/[0.1] text-emerald-400' : 'border-slate-300 text-indigo-700'}`}>
              <span>TOTAL DUE:</span>
              <span>{formatCurrency(totalAmount, currency)}</span>
            </div>
          </div>
        </div>

        {/* Remittance & Instructions */}
        <div className={`pt-6 border-t text-[11px] space-y-3 ${isDark ? 'border-white/[0.08] text-slate-400' : 'border-slate-200 text-slate-500'}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className={`font-mono font-bold uppercase block mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Remittance & Bank Instructions:
              </span>
              <p>Account: {MOCK_WORKSPACE.bank_details_json.account_name}</p>
              <p>Bank: {MOCK_WORKSPACE.bank_details_json.bank_name} · Routing: {MOCK_WORKSPACE.bank_details_json.routing_number}</p>
              {currency === 'INR' && (
                <p className="text-emerald-400 font-mono mt-0.5">
                  UPI ID: {MOCK_WORKSPACE.payment_links_json.upi} (Instant Settlement)
                </p>
              )}
            </div>

            {currency === 'INR' && (
              <div className="p-2 rounded-lg bg-white p-1 text-slate-900 shrink-0">
                <QrCode className="w-12 h-12" />
              </div>
            )}
          </div>

          {notes && (
            <p className="italic pt-2">Note: {notes}</p>
          )}

          {termsAndConditions && (
            <p className="text-[10px] text-slate-500 border-t border-inherit pt-2">
              Terms: {termsAndConditions}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

