'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Send } from 'lucide-react';
import { updateWorkspaceAction } from '@/actions/workspace';
import { saveServicePresetsAction, saveUiPreferencesAction, toggleIntakeAction } from '@/actions/polish';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { CopyButton } from '@/components/ui/copy-button';
import { useToast } from '@/components/ui/toast';

type SectionKey = 'profile' | 'currency' | 'payments' | 'presets' | 'appearance' | 'reminders' | 'all';

interface ServicePreset {
  id: string;
  label: string;
  description: string;
  unit_price: number;
  currency: string;
}

export function SettingsFormClient({ workspace }: { workspace: any }) {
  const router = useRouter();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<SectionKey>('profile');
  const [prefix, setPrefix] = useState(workspace.invoice_prefix || 'ACR-');
  const [nextNum, setNextNum] = useState(workspace.next_invoice_number || 1001);
  const [saving, setSaving] = useState(false);

  // Service Presets
  const [presets, setPresets] = useState<ServicePreset[]>(() => {
    const defaults: ServicePreset[] = [
      { id: 'p1', label: 'Discord Server Setup', description: 'Taxonomy, roles & onboarding', unit_price: 1500, currency: 'USD' },
      { id: 'p2', label: 'Custom Engagement Bot', description: 'TypeScript slash commands', unit_price: 1200, currency: 'USD' },
      { id: 'p3', label: 'Monthly Maintenance', description: 'Retainer & SLA support', unit_price: 600, currency: 'USD' },
    ];
    if (typeof window !== 'undefined') {
      try {
        const savedPresets = window.localStorage.getItem('invoco_service_presets');
        if (savedPresets) return JSON.parse(savedPresets);
      } catch {
        // Ignore
      }
    }
    if (Array.isArray(workspace.service_presets) && workspace.service_presets.length > 0) {
      return workspace.service_presets;
    }
    return defaults;
  });
  const [newPresetLabel, setNewPresetLabel] = useState('');
  const [newPresetDesc, setNewPresetDesc] = useState('');
  const [newPresetPrice, setNewPresetPrice] = useState('');

  // Appearance
  const [density, setDensity] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem('invoco_density') || workspace.ui_preferences?.density || 'comfortable';
    }
    return workspace.ui_preferences?.density || 'comfortable';
  });

  // Discord & Intake
  const [webhookUrl, setWebhookUrl] = useState(workspace.discord_webhook_url || '');
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [intakeToken, setIntakeToken] = useState<string | null>(null);
  const [intakeEnabled, setIntakeEnabled] = useState(Boolean(workspace.intake_enabled));

  async function onSubmit(formData: FormData) {
    setSaving(true);
    const res = await updateWorkspaceAction(formData);
    setSaving(false);
    if (!res.ok) {
      toast({ title: 'Save failed', description: res.error, tone: 'error' });
    } else {
      toast({ title: 'Workspace settings saved', tone: 'success' });
      router.refresh();
    }
  }

  async function addPreset() {
    if (!newPresetLabel.trim()) return;
    const next = [
      ...presets,
      {
        id: `preset_${Date.now()}`,
        label: newPresetLabel.trim(),
        description: newPresetDesc.trim(),
        unit_price: parseFloat(newPresetPrice) || 0,
        currency: workspace.default_currency || 'USD',
      },
    ];
    setPresets(next);
    setNewPresetLabel('');
    setNewPresetDesc('');
    setNewPresetPrice('');
    try {
      window.localStorage.setItem('invoco_service_presets', JSON.stringify(next));
    } catch {
      // Ignore
    }
    await saveServicePresetsAction(next).catch(() => {});
    toast({ title: 'Service preset added', tone: 'success' });
  }

  async function removePreset(id: string) {
    const next = presets.filter((p) => p.id !== id);
    setPresets(next);
    try {
      window.localStorage.setItem('invoco_service_presets', JSON.stringify(next));
    } catch {
      // Ignore
    }
    await saveServicePresetsAction(next).catch(() => {});
    toast({ title: 'Preset removed', tone: 'info' });
  }

  async function applyDensity(nextDensity: string) {
    setDensity(nextDensity);
    document.documentElement.setAttribute('data-density', nextDensity);
    try {
      window.localStorage.setItem('invoco_density', nextDensity);
    } catch {
      // Ignore
    }
    await saveUiPreferencesAction({ accent: 'obsidian_cyan', density: nextDensity }).catch(() => {});
    toast({ title: `Table density set to ${nextDensity}`, tone: 'success' });
  }

  async function handleTestWebhook() {
    if (!webhookUrl.startsWith('https://discord.com/api/webhooks/')) {
      toast({ title: 'Enter a valid Discord webhook URL first', tone: 'error' });
      return;
    }
    setTestingWebhook(true);
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          embeds: [
            {
              title: `InvoCo Test Alert · ${workspace.brand_name}`,
              description: 'Discord webhook connection verified successfully.',
              color: 0x169195,
            },
          ],
        }),
      });
      if (res.ok) {
        toast({ title: 'Test webhook delivered to Discord!', tone: 'success' });
      } else {
        toast({ title: `Discord returned HTTP ${res.status}`, tone: 'error' });
      }
    } catch {
      toast({ title: 'Could not reach Discord webhook', tone: 'error' });
    } finally {
      setTestingWebhook(false);
    }
  }

  async function handleToggleIntake(enable: boolean) {
    const res = await toggleIntakeAction(enable);
    if (!res.ok) {
      toast({ title: 'Could not toggle intake', description: res.error, tone: 'error' });
      return;
    }
    setIntakeEnabled(enable);
    if (res.intakeToken) setIntakeToken(res.intakeToken);
    toast({ title: enable ? 'Public intake enabled' : 'Public intake disabled', tone: 'info' });
  }

  const navItems: { key: SectionKey; label: string }[] = [
    { key: 'profile', label: 'Business Profile' },
    { key: 'currency', label: 'Currency & Tax' },
    { key: 'payments', label: 'Payment Methods' },
    { key: 'presets', label: 'Service Presets' },
    { key: 'appearance', label: 'Table Density' },
    { key: 'reminders', label: 'Reminders, Discord & Intake' },
    { key: 'all', label: 'Show All Sections' },
  ];

  const isVisible = (key: SectionKey) => activeSection === 'all' || activeSection === key;

  return (
    <form action={onSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <GlassCard className="lg:col-span-3 p-2.5 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setActiveSection(item.key)}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              activeSection === item.key
                ? 'bg-[#C4F468] text-[#111827] font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-[#F7F8FA]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </GlassCard>

      <div className="lg:col-span-9 space-y-5">
        <GlassCard className={`p-6 space-y-4 ${isVisible('profile') ? '' : 'hidden'}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Business Profile</h2>
            <span className="px-3 py-1 rounded-full bg-[#D8CEFF] font-mono text-xs font-semibold text-slate-900">
              Next Invoice: {prefix}{nextNum}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Workspace Name</Label>
              <Input name="name" defaultValue={workspace.name} required />
            </div>
            <div>
              <Label>Studio / Brand Name</Label>
              <Input name="brand_name" defaultValue={workspace.brand_name} required />
            </div>
            <div>
              <Label>Invoice Prefix</Label>
              <Input
                name="invoice_prefix"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                className="font-mono"
              />
            </div>
            <div>
              <Label>Next Invoice Number</Label>
              <Input
                name="next_invoice_number"
                type="number"
                value={nextNum}
                onChange={(e) => setNextNum(parseInt(e.target.value, 10) || 1)}
                className="font-mono"
              />
            </div>
          </div>
        </GlassCard>

        <GlassCard className={`p-6 space-y-4 ${isVisible('currency') ? '' : 'hidden'}`}>
          <h2 className="text-base font-bold text-slate-900">Currency & Tax Defaults</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <Label>Base Currency</Label>
              <Select name="default_currency" defaultValue={workspace.default_currency}>
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </Select>
            </div>
            <div>
              <Label>Tax Label</Label>
              <Input name="tax_label" defaultValue={workspace.tax_label} />
            </div>
            <div>
              <Label>Default Tax Rate (%)</Label>
              <Input name="default_tax_rate" type="number" step="0.01" defaultValue={workspace.default_tax_rate} className="font-mono" />
            </div>
            <div>
              <Label>GST / Tax ID</Label>
              <Input name="gst_number" defaultValue={workspace.gst_number || ''} className="font-mono" />
            </div>
          </div>
        </GlassCard>

        <GlassCard className={`p-6 space-y-4 ${isVisible('payments') ? '' : 'hidden'}`}>
          <h2 className="text-base font-bold text-slate-900">Payment Methods</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>UPI ID (enables Scan-to-Pay QR for INR)</Label>
              <Input name="upi" defaultValue={workspace.payment_methods_json?.upi || ''} placeholder="across@okaxis" className="font-mono" />
            </div>
            <div>
              <Label>PayPal Link</Label>
              <Input name="paypal" defaultValue={workspace.payment_methods_json?.paypal || ''} placeholder="https://paypal.me/..." className="font-mono" />
            </div>
            <div>
              <Label>Wise Link</Label>
              <Input name="wise" defaultValue={workspace.payment_methods_json?.wise || ''} placeholder="https://wise.com/pay/..." className="font-mono" />
            </div>
            <div>
              <Label>Bank Name</Label>
              <Input name="bank_name" defaultValue={workspace.bank_details_json?.bank_name || ''} />
            </div>
            <div>
              <Label>Account Number</Label>
              <Input name="account_number" defaultValue={workspace.bank_details_json?.account_number || ''} className="font-mono" />
            </div>
            <div>
              <Label>IFSC / Routing</Label>
              <Input name="ifsc_code" defaultValue={workspace.bank_details_json?.ifsc_code || ''} className="font-mono" />
            </div>
          </div>
        </GlassCard>

        <GlassCard className={`p-6 space-y-4 ${isVisible('presets') ? '' : 'hidden'}`}>
          <h2 className="text-base font-bold text-slate-900">Reusable Service Presets</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <Input value={newPresetLabel} onChange={(e) => setNewPresetLabel(e.target.value)} placeholder="Preset Name" />
            <Input value={newPresetDesc} onChange={(e) => setNewPresetDesc(e.target.value)} placeholder="Description" />
            <Input type="number" value={newPresetPrice} onChange={(e) => setNewPresetPrice(e.target.value)} placeholder="Unit Price" className="font-mono" />
            <Button type="button" variant="dark" onClick={addPreset}>
              <Plus className="w-3.5 h-3.5" />
              Add Preset
            </Button>
          </div>
          <div className="space-y-2">
            {presets.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-[#F7F8FA] border border-slate-200/70 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{p.label}</span>
                  {p.description && <span className="text-slate-500 ml-2">— {p.description}</span>}
                </div>
                <div className="flex items-center gap-3 font-mono">
                  <span className="text-slate-900 font-semibold">{p.unit_price}</span>
                  <button type="button" onClick={() => removePreset(p.id)} className="text-rose-600 hover:text-rose-700 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className={`p-6 space-y-4 ${isVisible('appearance') ? '' : 'hidden'}`}>
          <h2 className="text-base font-bold text-slate-900">Ledger Table Density</h2>
          <div className="flex gap-2">
            {['comfortable', 'compact'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => applyDensity(d)}
                className={`px-4 py-2 rounded-xl text-xs font-mono capitalize border cursor-pointer ${
                  density === d
                    ? 'bg-[#C4F468] text-[#111827] border-[#C4F468] font-semibold'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </GlassCard>

        <GlassCard className={`p-6 space-y-5 ${isVisible('reminders') ? '' : 'hidden'}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Discord Webhook & Public Intake</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 font-mono text-[10px] text-slate-700">
              {webhookUrl ? 'Webhook Configured' : 'Copy-Text Fallback Active'}
            </span>
          </div>

          <div className="space-y-2">
            <Label>Discord Webhook URL (Optional)</Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                name="discord_webhook_url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://discord.com/api/webhooks/..."
                className="font-mono text-xs flex-1"
              />
              <Button type="button" variant="secondary" loading={testingWebhook} onClick={handleTestWebhook}>
                <Send className="w-3.5 h-3.5" />
                Test Webhook
              </Button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-900">Public Client Intake Brief Link</p>
                <p className="text-[11px] text-slate-500">Allow prospective clients to submit project briefs directly.</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant={intakeEnabled ? 'danger' : 'dark'}
                onClick={() => handleToggleIntake(!intakeEnabled)}
              >
                {intakeEnabled ? 'Disable Intake' : 'Enable & Generate Link'}
              </Button>
            </div>
            {intakeToken && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#F7F8FA] border border-slate-200 text-xs font-mono">
                <span className="text-slate-900">/intake/{intakeToken}</span>
                <CopyButton value={`/intake/${intakeToken}`} label="Copy" />
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-xs font-semibold text-slate-900">Reminder Cadence Variables</p>
            <p className="text-[11px] font-mono text-slate-500">
              Available placeholders: {'{{invoice_number}}'}, {'{{amount}}'}, {'{{due_date}}'}
            </p>
            <Textarea
              rows={2}
              readOnly
              value={workspace.reminder_templates_json?.T_PLUS_3 || 'Reminder: Invoice {{invoice_number}} ({{amount}}) is 3 days past due.'}
              className="font-mono text-xs bg-[#F7F8FA]"
            />
          </div>
        </GlassCard>

        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={saving}>
            Save Workspace Settings
          </Button>
        </div>
      </div>
    </form>
  );
}
