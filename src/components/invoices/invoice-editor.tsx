'use client';

import React from 'react';
import {
  Plus,
  Trash2,
  Sparkles,
  Repeat,
  Percent,
  Receipt,
  Building,
  Calendar,
  Layers,
  FileText,
} from 'lucide-react';
import { useInvoiceStudioStore } from '@/store';
import { MOCK_CLIENTS, MOCK_SERVICE_CATALOG, MOCK_PROJECTS } from '@/lib/mock-data';
import { CurrencyCode } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

export function InvoiceEditor() {
  const {
    selectedClientId,
    selectedClient,
    setClient,
    currency,
    setCurrency,
    issueDate,
    setIssueDate,
    dueDate,
    setDueDate,
    projectId,
    setProjectId,
    lineItems,
    addLineItem,
    updateLineItem,
    removeLineItem,
    insertFromCatalog,
    discountType,
    discountValue,
    setDiscount,
    taxLabel,
    taxRatePercentage,
    setTax,
    isGstSplit,
    cgstRate,
    sgstRate,
    igstRate,
    setGstSplit,
    isRecurring,
    recurringInterval,
    setRecurring,
    notes,
    setNotes,
    termsAndConditions,
    setTerms,
  } = useInvoiceStudioStore();

  const handleClientChange = (clientId: string) => {
    const client = MOCK_CLIENTS.find((c) => c.id === clientId) || null;
    setClient(client);
  };

  const clientProjects = selectedClientId
    ? MOCK_PROJECTS.filter((p) => p.client_id === selectedClientId)
    : [];

  return (
    <div className="space-y-6 pb-24 text-xs">
      {/* 1. Client & Project Assignment */}
      <Card className="p-5 space-y-4 bg-white border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Building className="w-4 h-4 text-indigo-600" />
          <h3 className="font-bold text-slate-900 text-sm">Client & Scope Association</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-700 font-medium mb-1.5">Select Client Account *</label>
            <select
              value={selectedClientId || ''}
              onChange={(e) => handleClientChange(e.target.value)}
              className="w-full h-10 rounded-lg bg-white border border-slate-200 px-3 text-slate-800 text-xs shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
            >
              <option value="" disabled>Choose client...</option>
              {MOCK_CLIENTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company_name} ({c.preferred_currency})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1.5">Associated Project (Optional)</label>
            <select
              value={projectId || ''}
              onChange={(e) => setProjectId(e.target.value || null)}
              className="w-full h-10 rounded-lg bg-white border border-slate-200 px-3 text-slate-800 text-xs shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
            >
              <option value="">No linked project</option>
              {clientProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Currency and Dates */}
        <div className="grid grid-cols-3 gap-3 pt-2">
          <div>
            <label className="block text-slate-500 mb-1 font-mono text-[11px] font-semibold">CURRENCY</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full h-9 rounded-lg bg-white border border-slate-200 px-2 text-indigo-700 font-mono text-xs font-semibold shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              <option value="USD">USD ($)</option>
              <option value="INR">INR (₹ - GST)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-500 mb-1 font-mono text-[11px] font-semibold">ISSUE DATE</label>
            <Input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="h-9 text-xs bg-white border-slate-200 text-slate-900"
            />
          </div>

          <div>
            <label className="block text-slate-500 mb-1 font-mono text-[11px] font-semibold">DUE DATE</label>
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="h-9 text-xs bg-white border-slate-200 text-slate-900"
            />
          </div>
        </div>
      </Card>

      {/* 2. Dynamic Line Items Builder */}
      <Card className="p-5 space-y-4 bg-white border-slate-200 shadow-sm">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-sm">Scope Deliverables & Line Items</h3>
          </div>

          {/* Quick Insert Catalog Dropdown */}
          <div className="relative">
            <select
              onChange={(e) => {
                const s = MOCK_SERVICE_CATALOG.find((item) => item.id === e.target.value);
                if (s) insertFromCatalog(s);
                e.target.value = '';
              }}
              defaultValue=""
              className="h-8 px-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-medium text-xs focus:outline-none hover:bg-indigo-100 cursor-pointer transition-colors shadow-xs"
            >
              <option value="" disabled>+ Insert from Service Catalog</option>
              {MOCK_SERVICE_CATALOG.map((s) => (
                <option key={s.id} value={s.id} className="bg-white text-slate-900">
                  {s.item_name} ({s.default_unit_price} {s.currency})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Line Items List */}
        <div className="space-y-3">
          {lineItems.map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 space-y-2">
                  <Input
                    placeholder="Deliverable / Item Title (e.g. Next.js 15 Landing Page)"
                    value={item.title}
                    onChange={(e) => updateLineItem(item.id, { title: e.target.value })}
                    className="font-semibold text-slate-900 h-9 bg-white border-slate-200"
                  />
                  <Input
                    placeholder="Scope description, inclusions, and specifications"
                    value={item.description}
                    onChange={(e) => updateLineItem(item.id, { description: e.target.value })}
                    className="text-xs text-slate-600 h-8 bg-white border-slate-200"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => removeLineItem(item.id)}
                  aria-label="Remove line item"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Price, Qty, Tax Row */}
              <div className="flex items-center justify-between gap-4 pt-1 font-mono text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-20">
                    <label className="text-[10px] text-slate-500 block uppercase font-semibold">QTY</label>
                    <Input
                      type="number"
                      step="any"
                      value={item.quantity}
                      onChange={(e) => updateLineItem(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                      className="h-8 font-mono bg-white border-slate-200 text-slate-900"
                    />
                  </div>

                  <div className="w-32">
                    <label className="text-[10px] text-slate-500 block uppercase font-semibold">UNIT PRICE</label>
                    <Input
                      type="number"
                      step="any"
                      value={item.unit_price}
                      onChange={(e) => updateLineItem(item.id, { unit_price: parseFloat(e.target.value) || 0 })}
                      className="h-8 font-mono bg-white border-slate-200 text-slate-900"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 pt-3">
                    <input
                      type="checkbox"
                      id={`tax-${item.id}`}
                      checked={item.tax_applicable}
                      onChange={(e) => updateLineItem(item.id, { tax_applicable: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <label htmlFor={`tax-${item.id}`} className="text-slate-600 text-[11px] cursor-pointer font-medium">
                      Taxable
                    </label>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-500 uppercase block font-semibold">LINE TOTAL</span>
                  <span className="text-sm font-bold text-slate-900 font-mono">
                    {(item.quantity * item.unit_price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => addLineItem()}
            className="w-full text-xs font-semibold border-dashed border-slate-300 text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/50 hover:border-indigo-300"
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> Add Custom Line Item
          </Button>
        </div>
      </Card>

      {/* 3. Taxes & Indian GST Engine */}
      <Card className="p-5 space-y-4 bg-white border-slate-200 shadow-sm">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Percent className="w-4 h-4 text-emerald-600" />
            <h3 className="font-bold text-slate-900 text-sm">Tax & GST Configuration</h3>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setGstSplit(false, 0, 0, 0)}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                !isGstSplit
                  ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                  : 'text-slate-600 bg-slate-100 hover:bg-slate-200'
              }`}
            >
              Standard Tax
            </button>
            <button
              type="button"
              onClick={() => setGstSplit(true, 9, 9, 0)}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                isGstSplit
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 bg-slate-100 hover:bg-slate-200'
              }`}
            >
              India Split GST (18%)
            </button>
          </div>
        </div>

        {isGstSplit ? (
          <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div>
              <label className="text-[10px] text-emerald-800 font-mono block font-semibold">CGST (Intra-state %)</label>
              <Input
                type="number"
                value={cgstRate}
                onChange={(e) => setGstSplit(true, parseFloat(e.target.value) || 0, sgstRate, igstRate)}
                className="h-8 font-mono text-xs mt-1 bg-white border-emerald-300 text-slate-900"
              />
            </div>
            <div>
              <label className="text-[10px] text-emerald-800 font-mono block font-semibold">SGST (State %)</label>
              <Input
                type="number"
                value={sgstRate}
                onChange={(e) => setGstSplit(true, cgstRate, parseFloat(e.target.value) || 0, igstRate)}
                className="h-8 font-mono text-xs mt-1 bg-white border-emerald-300 text-slate-900"
              />
            </div>
            <div>
              <label className="text-[10px] text-emerald-800 font-mono block font-semibold">IGST (Inter-state %)</label>
              <Input
                type="number"
                value={igstRate}
                onChange={(e) => setGstSplit(true, 0, 0, parseFloat(e.target.value) || 0)}
                className="h-8 font-mono text-xs mt-1 bg-white border-emerald-300 text-slate-900"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] text-slate-700 block mb-1 font-medium">Tax Label</label>
              <Input
                value={taxLabel}
                onChange={(e) => setTax(taxRatePercentage, e.target.value)}
                placeholder="e.g. Sales Tax, VAT, or 0% Export"
                className="h-9 bg-white border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-700 block mb-1 font-medium">Tax Rate Percentage (%)</label>
              <Input
                type="number"
                step="any"
                value={taxRatePercentage}
                onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
                className="h-9 font-mono bg-white border-slate-200 text-slate-900"
              />
            </div>
          </div>
        )}
      </Card>

      {/* 4. Discounts & Retainer Schedule */}
      <Card className="p-5 space-y-4 bg-white border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Repeat className="w-4 h-4 text-purple-600" />
          <h3 className="font-bold text-slate-900 text-sm">Discounts & Recurring Schedule</h3>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-[11px] text-slate-700 block mb-1 font-medium">Discount Mode</label>
            <div className="flex items-center gap-2">
              <select
                value={discountType || 'none'}
                onChange={(e) => {
                  const val = e.target.value === 'none' ? null : (e.target.value as any);
                  setDiscount(val, discountValue);
                }}
                className="h-9 rounded-lg bg-white border border-slate-200 px-2.5 text-xs text-slate-800 shadow-xs focus:border-indigo-500"
              >
                <option value="none">No Discount</option>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount</option>
              </select>

              {discountType && (
                <Input
                  type="number"
                  value={discountValue}
                  onChange={(e) => setDiscount(discountType, parseFloat(e.target.value) || 0)}
                  placeholder="Value"
                  className="h-9 font-mono w-24 bg-white border-slate-200 text-slate-900"
                />
              )}
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-700 block mb-1 font-medium">Recurring Retainer Auto-Bill</label>
            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="recurring-toggle"
                checked={isRecurring}
                onChange={(e) => setRecurring(e.target.checked, 'monthly')}
                className="rounded border-slate-300 text-indigo-600 cursor-pointer"
              />
              <label htmlFor="recurring-toggle" className="text-slate-700 text-xs cursor-pointer font-medium">
                Auto-generate monthly retainer
              </label>
            </div>
          </div>
        </div>
      </Card>

      {/* 5. Notes & Terms */}
      <Card className="p-5 space-y-4 bg-white border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <FileText className="w-4 h-4 text-slate-600" />
          <h3 className="font-bold text-slate-900 text-sm">Notes & Terms of Settlement</h3>
        </div>

        <div>
          <label className="text-[11px] text-slate-600 block mb-1 font-medium">Client Remittance Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Payment due via wire transfer or UPI. Thank you for partnering with Apex Studio!"
            className="w-full rounded-lg bg-white border border-slate-200 p-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-xs"
          />
        </div>

        <div>
          <label className="text-[11px] text-slate-600 block mb-1 font-medium">Terms & Conditions</label>
          <textarea
            value={termsAndConditions}
            onChange={(e) => setTerms(e.target.value)}
            rows={2}
            placeholder="Work delivered according to SOW terms. Invoices overdue by >15 days incur 1.5% interest."
            className="w-full rounded-lg bg-white border border-slate-200 p-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-xs"
          />
        </div>
      </Card>
    </div>
  );
}
