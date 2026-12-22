import React from 'react';
import { SettingsSubNav } from '@/components/settings/settings-nav';

export const metadata = {
  title: 'Settings',
};

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <header>
        <h1 className="text-[30px] font-bold tracking-tight text-[#111827]">Settings</h1>
        <p className="text-[14px] text-[#6B7280] mt-1">Manage your InvoCo workspace.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-8 mt-8 pt-2">
        <aside>
          <SettingsSubNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

