'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUp, ArrowDown, Plus, Trash2 } from 'lucide-react';
import { calculateInvoiceTotals, formatMoney } from '@/lib/money';
import { createInvoiceAction } from '@/actions/invoices';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';

interface LineItemDraft {
  title: string;
  description: string;
  quantity: number;
  unit_price: number;
  tax_applicable: boolean;
}

export function InvoiceBuilderClient({
  clients,
  projects,
  defaultCurrency,
  defaultTaxLabel,
  defaultTaxRate,
  brandName = 'ACROSS / Discord Studio',
  paymentMethods = {},
}: {
  clients: { id: string; company_name: string; preferred_currency: string; contact_email?: string }[];
  projects: { id: string; client_id: string; name: string }[];
  defaultCurrency: string;
  defaultTaxLabel: string;
  defaultTaxRate: number;
  brandName?: string;
  paymentMethods?: Record<string, string>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [clientId, setClientId] = useState(clients[0]?.id ?? '');
  const [projectId, setProjectId] = useState('');
  const [currency, setCurrency] = useState(clients[0]?.preferred_currency ?? defaultCurrency);
  const [fxRate, setFxRate] = useState(1);
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() =>
    new Date(Date.now() + 14 * 86400_000).toISOString().split('T')[0]
  );
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed' | ''>('');
  const [discountValue, setDiscountValue] = useState(0);
  const [taxLabel, setTaxLabel] = useState(defaultTaxLabel);
  const [taxRate, setTaxRate] = useState(defaultTaxRate);
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('Net-14 settlement.');
  const [items, setItems] = useState<LineItemDraft[]>([
    { title: '', description: '', quantity: 1, unit_price: 0, tax_applicable: true },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [presets, setPresets] = useState<
    { id: string; label: string; description: string; unit_price: number; currency: string }[]
  >(() => {
    const defaults = [
      { id: 'p1', label: 'Discord Server Setup', description: 'Taxonomy, roles & onboarding', unit_price: 1500, currency: 'USD' },
      { id: 'p2', label: 'Custom Engagement Bot', description: 'TypeScript slash commands', unit_price: 1200, currency: 'USD' },
      { id: 'p3', label: 'Monthly Maintenance', description: 'Retainer & SLA support', unit_price: 600, currency: 'USD' },
    ];
    if (typeof window === 'undefined') return defaults;
    try {
      const raw = window.localStorage.getItem('invoco_service_presets');
      return raw ? JSON.parse(raw) : defaults;
    } catch {
      return defaults;
    }
  });

  const selectedClient = clients.find((c) => c.id === clientId);
  const filteredProjects = projects.filter((p) => p.client_id === clientId);

  const totals = calculateInvoiceTotals({
    lineItems: items,
    discountType: discountType || null,
    discountValue,
    taxRate,
    currency,
  });

  function updateItem(idx: number, patch: Partial<LineItemDraft>) {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function moveItem(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const res = await createInvoiceAction({
      client_id: clientId,
      project_id: projectId || null,
      currency,
      fx_rate_to_base: fxRate,
      issue_date: issueDate,
      due_date: dueDate,
      discount_type: discountType || null,
      discount_value: discountValue,
      tax_label: taxLabel,
      tax_rate: taxRate,
      notes,
      terms,
      line_items: items.map((item, idx) => ({ ...item, sort_order: idx })),
    });

    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? 'Failed to create invoice');
      toast({ title: 'Invoice creation failed', description: res.error, tone: 'error' });
      return;
    }

    toast({ title: 'Draft invoice created', tone: 'success' });
    router.push(`/invoices/${res.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Mobile Edit | Preview Tabs */}
      <div className="xl:hidden flex gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setMobileTab('edit')}
          className={`flex-1 py-2 rounded-lg text-xs font-mono border ${
            mobileTab === 'edit'
              ? 'bg-[#C4F468] text-[#111827] border-[#C4F468] font-semibold'
              : 'bg-[#F7F8FA] text-slate-600 border-slate-200/80'
          }`}
        >
          Edit Invoice
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={`flex-1 py-2 rounded-lg text-xs font-mono border ${
            mobileTab === 'preview'
              ? 'bg-[#C4F468] text-[#111827] border-[#C4F468] font-semibold'
              : 'bg-[#F7F8FA] text-slate-600 border-slate-200/80'
          }`}
        >
          Live Preview
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 7 Cols: Structured Editor */}
      <div className={`xl:col-span-7 space-y-5 ${mobileTab === 'preview' ? 'hidden xl:block' : ''}`}>
        <GlassCard className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Client & Currency</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Client *</Label>
              <Select
                required
                value={clientId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setClientId(cid);
                  setProjectId('');
                  const c = clients.find((x) => x.id === cid);
                  if (c) setCurrency(c.preferred_currency);
                }}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_name} ({c.preferred_currency})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Project (Optional)</Label>
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">None</option>
                {filteredProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Invoice Currency</Label>
              <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </Select>
            </div>
            <div>
              <Label>Snapshotted FX Rate (to {defaultCurrency})</Label>
              <Input
                type="number"
                step="0.000001"
                min="0.000001"
                value={fxRate}
                onChange={(e) => setFxRate(parseFloat(e.target.value) || 1)}
                className="font-mono"
              />
            </div>
            <div>
              <Label>Issue Date</Label>
              <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className="font-mono" />
            </div>
            <div>
              <Label>Due Date</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="font-mono" />
            </div>
          </div>
        </GlassCard>

        {/* Line Items */}
        <GlassCard className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Line Items</h2>
            <div className="flex items-center gap-2">
              {presets.length > 0 && (
                <Select
                  defaultValue=""
                  onChange={(e) => {
                    const p = presets.find((x) => x.id === e.target.value);
                    if (p) {
                      setItems((prev) => [
                        ...prev,
                        {
                          title: p.label,
                          description: p.description,
                          quantity: 1,
                          unit_price: p.unit_price,
                          tax_applicable: true,
                        },
                      ]);
                    }
                    e.target.value = '';
                  }}
                  className="h-8 text-xs w-44"
                >
                  <option value="" disabled>+ Insert Preset</option>
                  {presets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} ({p.unit_price})
                    </option>
                  ))}
                </Select>
              )}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    { title: '', description: '', quantity: 1, unit_price: 0, tax_applicable: true },
                  ])
                }
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => (
              <GlassCard key={idx} variant="inset" className="p-3.5 space-y-2.5">
                <div className="flex items-start gap-2">
                  <div className="flex-1 space-y-2">
                    <Input
                      required
                      placeholder="Deliverable / Line Item Title *"
                      value={item.title}
                      onChange={(e) => updateItem(idx, { title: e.target.value })}
                    />
                    <Input
                      placeholder="Description (optional)"
                      value={item.description}
                      onChange={(e) => updateItem(idx, { description: e.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                      aria-label="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                      aria-label="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={items.length === 1}
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-rose-400/70 hover:text-rose-700 disabled:opacity-30"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-3">
                    <div className="w-20">
                      <Label className="text-[10px]">Qty</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, { quantity: parseFloat(e.target.value) || 0 })}
                        className="font-mono h-8"
                      />
                    </div>
                    <div className="w-32">
                      <Label className="text-[10px]">Unit Price</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.unit_price}
                        onChange={(e) => updateItem(idx, { unit_price: parseFloat(e.target.value) || 0 })}
                        className="font-mono h-8"
                      />
                    </div>
                    <label className="flex items-center gap-1.5 text-xs text-slate-600 pt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.tax_applicable}
                        onChange={(e) => updateItem(idx, { tax_applicable: e.target.checked })}
                      />
                      Taxable
                    </label>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {formatMoney(item.quantity * item.unit_price, currency)}
                  </span>
                </div>
              </GlassCard>
            ))}
          </div>
        </GlassCard>

        {/* Discount & Tax */}
        <GlassCard className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Discount, Tax & Terms</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <Label>Discount Type</Label>
              <Select value={discountType} onChange={(e) => setDiscountType(e.target.value as any)}>
                <option value="">None</option>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed ({currency})</option>
              </Select>
            </div>
            <div>
              <Label>Discount Value</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={discountValue}
                onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                className="font-mono"
              />
            </div>
            <div>
              <Label>Tax Label</Label>
              <Input value={taxLabel} onChange={(e) => setTaxLabel(e.target.value)} />
            </div>
            <div>
              <Label>Tax Rate (%)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={taxRate}
                onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                className="font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Payment instructions or notes" />
            </div>
            <div>
              <Label>Terms</Label>
              <Textarea value={terms} onChange={(e) => setTerms(e.target.value)} rows={2} />
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Right 5 Cols: Sticky Live WYSIWYG Preview */}
      <div className={`xl:col-span-5 xl:sticky xl:top-20 space-y-4 ${mobileTab === 'edit' ? 'hidden xl:block' : ''}`}>
        <GlassCard variant="elevated" accentTop className="p-6 space-y-5">
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-900">
                Live Preview
              </p>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">{brandName}</h3>
            </div>
            <div className="text-right font-mono text-xs text-slate-600">
              <p>Issued: {issueDate}</p>
              <p className="text-amber-700">Due: {dueDate}</p>
            </div>
          </div>

          <div className="text-xs space-y-0.5">
            <span className="font-mono text-[10px] uppercase text-slate-400 block">Billed To</span>
            <p className="text-sm font-medium text-slate-900">
              {selectedClient?.company_name ?? 'Select a client'}
            </p>
            {selectedClient?.contact_email && (
              <p className="font-mono text-slate-600">{selectedClient.contact_email}</p>
            )}
          </div>

          <div className="border-t border-b border-slate-200 py-3 space-y-2 text-xs">
            {items.map((item, i) => (
              <div key={i} className="flex justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-slate-900 font-medium truncate">
                    {item.title || 'Untitled item'}
                  </p>
                  <p className="text-[11px] font-mono text-slate-400">
                    {item.quantity} × {formatMoney(item.unit_price, currency)}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-slate-900 shrink-0">
                  {formatMoney(item.quantity * item.unit_price, currency)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 font-mono text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatMoney(totals.subtotal, currency)}</span>
            </div>
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-rose-700">
                <span>Discount</span>
                <span className="tabular-nums">-{formatMoney(totals.discountAmount, currency)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>
                {taxLabel} ({taxRate}%)
              </span>
              <span className="tabular-nums">{formatMoney(totals.taxAmount, currency)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-slate-900 pt-2 border-t border-slate-200">
              <span>Total Due</span>
              <span className="tabular-nums text-slate-900">
                {formatMoney(totals.totalAmount, currency)}
              </span>
            </div>
            {currency !== defaultCurrency && (
              <p className="text-[11px] text-slate-400 text-right">
                ≈ {formatMoney(totals.totalAmount * fxRate, defaultCurrency)} (FX {fxRate})
              </p>
            )}
          </div>

          {paymentMethods?.upi && (
            <div className="p-2.5 rounded-lg bg-[#F7F8FA] border border-slate-200/80 text-[11px] font-mono text-slate-600">
              UPI: {paymentMethods.upi}
            </div>
          )}

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <Button type="submit" size="lg" loading={saving} className="w-full">
            Save Draft Invoice
          </Button>
        </GlassCard>
      </div>
      </div>
    </form>
  );
}
