'use client';

import React, { useState } from 'react';
import { updateBrandingAction } from '@/actions/parity';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';

export default function BrandingSettingsPage() {
  const { toast } = useToast();
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');
  const [accentColor, setAccentColor] = useState('#4F46E5');
  const [secondaryColor, setSecondaryColor] = useState('#2563EB');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const res = await updateBrandingAction({
      theme_mode: themeMode,
      accent_color: accentColor,
      secondary_color: secondaryColor,
      font_style: 'clean',
    });
    setSaving(false);
    if (!res.ok) toast({ title: 'Could not save branding', description: res.error, tone: 'error' });
    else toast({ title: 'Branding preferences saved', tone: 'success' });
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-bold text-[#111827]">Branding</h2>
        <p className="text-[14px] text-[#6B7280] mt-0.5">
          Customize your accent colors and theme preferences across documents and portals.
        </p>
      </div>
      <div className="border-b border-[#EFEFED]" />

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Primary Accent Color</Label>
            <div className="flex items-center gap-2">
              <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="h-9 w-12 rounded border border-[#E5E7EB] cursor-pointer" />
              <Input value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="font-mono" />
            </div>
          </div>
          <div>
            <Label>Secondary Brand Color</Label>
            <div className="flex items-center gap-2">
              <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="h-9 w-12 rounded border border-[#E5E7EB] cursor-pointer" />
              <Input value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="font-mono" />
            </div>
          </div>
        </div>

        <div>
          <Label>Default Workspace Theme</Label>
          <div className="flex gap-2">
            {(['light', 'dark'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setThemeMode(mode)}
                className={`px-4 py-2 rounded-xl text-xs font-medium capitalize border cursor-pointer ${
                  themeMode === mode
                    ? 'bg-[#E8E7FE] text-[#111827] border-[#5254E8] font-semibold'
                    : 'bg-white text-[#6B7280] border-[#E5E7EB]'
                }`}
              >
                {mode} Mode
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="button" loading={saving} onClick={save}>
            Save Branding
          </Button>
        </div>
      </div>
    </div>
  );
}

