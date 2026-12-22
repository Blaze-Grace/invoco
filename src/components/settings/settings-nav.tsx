'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  Palette,
  FileText,
  CreditCard,
  Files,
  Users,
  Bell,
  User,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const SETTINGS_GROUPS = [
  {
    label: 'BUSINESS',
    items: [
      { href: '/settings/business/profile', label: 'Business Profile', icon: Building2 },
      { href: '/settings/business/branding', label: 'Branding', icon: Palette },
      { href: '/settings/business/invoice-defaults', label: 'Invoice Defaults', icon: FileText },
      { href: '/settings/business/tax-payments', label: 'Tax & Payments', icon: CreditCard },
      { href: '/settings/business/documents', label: 'Documents', icon: Files },
    ],
  },
  {
    label: 'WORKSPACE',
    items: [
      { href: '/settings/workspace/team', label: 'Team', icon: Users },
      { href: '/settings/workspace/notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    label: 'ACCOUNT',
    items: [
      { href: '/settings/account/profile', label: 'Personal Profile', icon: User },
      { href: '/settings/account/security', label: 'Security', icon: Shield },
    ],
  },
];

export function SettingsSubNav() {
  const pathname = usePathname() || '/settings/business/profile';

  return (
    <nav className="space-y-6">
      {SETTINGS_GROUPS.map((group) => (
        <div key={group.label} className="space-y-1">
          <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-[0.06em] uppercase text-[#9CA3AF]">
            {group.label}
          </p>
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13.5px] transition-colors',
                  isActive
                    ? 'text-[#111827] font-semibold bg-[#C4F468]'
                    : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F9FAFB] font-medium'
                )}
              >
                <Icon
                  strokeWidth={isActive ? 2 : 1.75}
                  className={cn('w-4 h-4 shrink-0', isActive ? 'text-[#111827]' : 'text-[#9CA3AF]')}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

