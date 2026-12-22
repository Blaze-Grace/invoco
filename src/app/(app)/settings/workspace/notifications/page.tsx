'use client';

import React, { useState } from 'react';
import { updateNotificationPrefsAction } from '@/actions/parity';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';

export default function NotificationsSettingsPage() {
  const { toast } = useToast();
  const [prefs, setPrefs] = useState({
    email_invoice_paid: true,
    email_agreement_signed: true,
    email_change_request: true,
    email_payment_proof: true,
    discord_alerts: true,
  });
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const res = await updateNotificationPrefsAction(prefs);
    setSaving(false);
    if (!res.ok) toast({ title: 'Save failed', description: res.error, tone: 'error' });
    else toast({ title: 'Notification preferences saved', tone: 'success' });
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-bold text-[#111827]">Notifications</h2>
        <p className="text-[14px] text-[#6B7280] mt-0.5">
          Choose which workspace events trigger email or Discord alerts.
        </p>
      </div>
      <div className="border-b border-[#EFEFED]" />

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {[
          { key: 'email_invoice_paid' as const, label: 'Invoice paid or settled' },
          { key: 'email_agreement_signed' as const, label: 'Agreement signed by client' },
          { key: 'email_change_request' as const, label: 'Client submits change request' },
          { key: 'email_payment_proof' as const, label: 'Client uploads payment proof' },
          { key: 'discord_alerts' as const, label: 'Send Discord webhook embeds' },
        ].map((item) => (
          <label key={item.key} className="flex items-center gap-3 text-sm text-[#374151] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs[item.key]}
              onChange={() => setPrefs((p) => ({ ...p, [item.key]: !p[item.key] }))}
              className="w-4 h-4 rounded border-[#D1D5DB] accent-[#4F46E5]"
            />
            <span>{item.label}</span>
          </label>
        ))}

        <div className="flex justify-end pt-2">
          <Button type="button" loading={saving} onClick={save}>
            Save Preferences
          </Button>
        </div>
      </div>
    </div>
  );
}

