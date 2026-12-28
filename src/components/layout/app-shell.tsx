'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutGrid,
  Folder,
  Users,
  FilePenLine,
  Receipt,
  FileText,
  UserPlus,
  Settings,
  ChevronDown,
  Menu,
  X,
  Search,
  Plus,
  LogOut,
  Shield,
  User,
} from 'lucide-react';
import { InvoCoLogo } from '@/components/brand/InvoCoLogo';
import { WelcomeTutorial } from '@/components/onboarding/welcome-tutorial';
import { DesktopShortcutPrompt } from '@/components/onboarding/desktop-shortcut-prompt';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { createClient } from '@/lib/supabase/client';
import { switchWorkspaceAction } from '@/actions/parity';
import { cn } from '@/lib/utils';

const WORKSPACE_NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { href: '/projects', label: 'Projects', icon: Folder },
  { href: '/clients', label: 'Clients', icon: Users },
  { href: '/change-requests', label: 'Change Requests', icon: FilePenLine },
  { href: '/invoices', label: 'Invoices', icon: Receipt },
  { href: '/documents', label: 'Documents', icon: FileText },
];

const SYSTEM_NAV = [
  { href: '/team', label: 'Team', icon: UserPlus },
  { href: '/settings/business/profile', matchPrefix: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  brandName,
  role = 'owner',
  allWorkspaces,
  userEmail,
  userName,
  isLiveAuth,
  quickJumpClients,
  quickJumpProjects,
  quickJumpInvoices,
  children,
}: {
  brandName: string;
  role?: 'owner' | 'admin' | 'member' | 'viewer';
  allWorkspaces: { id: string; brand_name: string; role?: string }[];
  userEmail: string | null;
  userName: string | null;
  isLiveAuth: boolean;
  quickJumpClients: { id: string; company_name: string }[];
  quickJumpProjects: { id: string; name: string }[];
  quickJumpInvoices: { id: string; invoice_number: string }[];
  children: React.ReactNode;
}) {
  const pathname = usePathname() || '/dashboard';
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [navTarget, setNavTarget] = useState<string | null>(null);
  const isNavigating = navTarget !== null && navTarget !== pathname;
  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpQuery, setJumpQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    try {
      const savedDensity = window.localStorage.getItem('invoco_density');
      if (savedDensity) document.documentElement.setAttribute('data-density', savedDensity);
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setJumpOpen((prev) => !prev);
        setActiveIndex(0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  async function handleSignOut() {
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (url && url !== 'https://your-project.supabase.co') {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
    } finally {
      router.push('/login');
      router.refresh();
    }
  }

  const q = jumpQuery.trim().toLowerCase();
  const commandItems = useMemo(() => {
    const actions: { id: string; label: string; tag: string; run: () => void }[] = [
      { id: 'cmd_new_inv', label: 'New Invoice', tag: 'ACTION', run: () => router.push('/invoices/new') },
      { id: 'cmd_cr', label: 'Change Requests', tag: 'NAV', run: () => router.push('/change-requests') },
      { id: 'cmd_team', label: 'Team Members', tag: 'NAV', run: () => router.push('/team') },
      { id: 'cmd_settings', label: 'Business Profile Settings', tag: 'NAV', run: () => router.push('/settings/business/profile') },
    ];

    const matchedClients = quickJumpClients
      .filter((c) => !q || c.company_name.toLowerCase().includes(q))
      .slice(0, 4)
      .map((c) => ({
        id: `cli_${c.id}`,
        label: c.company_name,
        tag: 'CLIENT',
        run: () => router.push(`/clients/${c.id}`),
      }));

    const matchedProjects = quickJumpProjects
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map((p) => ({
        id: `proj_${p.id}`,
        label: p.name,
        tag: 'PROJECT',
        run: () => router.push(`/projects/${p.id}`),
      }));

    const matchedInvoices = quickJumpInvoices
      .filter((i) => !q || i.invoice_number.toLowerCase().includes(q))
      .slice(0, 4)
      .map((i) => ({
        id: `inv_${i.id}`,
        label: i.invoice_number,
        tag: 'INVOICE',
        run: () => router.push(`/invoices/${i.id}`),
      }));

    const matchedActions = actions.filter((a) => !q || a.label.toLowerCase().includes(q));
    return [...matchedActions, ...matchedClients, ...matchedProjects, ...matchedInvoices];
  }, [q, quickJumpClients, quickJumpProjects, quickJumpInvoices, router]);

  function handleJumpKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(prev + 1, Math.max(0, commandItems.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && commandItems[activeIndex]) {
      e.preventDefault();
      commandItems[activeIndex].run();
      setJumpOpen(false);
    }
  }

  const displayName = userName || brandName || 'Studio Owner';
  const displayInitials = displayName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const renderSidebar = (isMobile = false) => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      {/* 1. Brand Header */}
      <div className="px-5 pt-6 pb-5">
        <Link href="/dashboard" onClick={() => isMobile && setMobileOpen(false)}>
          <InvoCoLogo />
        </Link>
      </div>

      {/* 2. Workspace Switcher Card */}
      <div className="relative mx-3 mb-6">
        <button
          type="button"
          onClick={() => setWsOpen((prev) => !prev)}
          className="w-full text-left rounded-2xl bg-white border border-[#EBEAE6] px-4 py-3 shadow-[0_2px_6px_rgba(15,23,42,0.04)] flex items-center justify-between gap-2 hover:border-[#D1D5DB] transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[#111827] truncate">{brandName}</p>
            <p className="text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase mt-0.5">
              {role.toUpperCase()}
            </p>
          </div>
          <ChevronDown className="w-4 h-4 text-[#6B7280] shrink-0" />
        </button>

        {wsOpen && (
          <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl bg-white border border-[#E5E7EB] shadow-lg p-1.5 space-y-0.5">
            {allWorkspaces.map((ws) => (
              <button
                key={ws.id}
                type="button"
                onClick={async () => {
                  setWsOpen(false);
                  if (ws.brand_name !== brandName) {
                    await switchWorkspaceAction(ws.id);
                    window.location.assign('/dashboard');
                  }
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] flex items-center justify-between cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="truncate block">{ws.brand_name}</span>
                  {ws.role && (
                    <span className="text-[10px] uppercase tracking-wider text-[#6B7280]">
                      {ws.role}
                    </span>
                  )}
                </div>
                {ws.brand_name === brandName && (
                  <span className="text-[10px] font-mono text-[#4F46E5] shrink-0">Active</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-6">
        <div className="space-y-1">
          <p className="px-3.5 pb-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase text-[#9CA3AF]">
            WORKSPACE
          </p>
          {WORKSPACE_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  if (pathname !== item.href) setNavTarget(item.href);
                  if (isMobile) setMobileOpen(false);
                }}
                className={cn(
                  'relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] transition-all duration-150',
                  isActive || navTarget === item.href
                    ? 'bg-[#C4F468] text-[#111827] font-semibold'
                    : 'text-[#4B5563] hover:bg-slate-100/80 hover:text-[#111827] font-medium'
                )}
              >
                <Icon
                  strokeWidth={1.75}
                  className={cn(
                    'w-[18px] h-[18px] shrink-0',
                    isActive || navTarget === item.href ? 'text-[#111827]' : 'text-[#6B7280]'
                  )}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="space-y-1">
          <p className="px-3.5 pb-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase text-[#9CA3AF]">
            SYSTEM
          </p>
          {SYSTEM_NAV.map((item) => {
            const Icon = item.icon;
            const match = item.matchPrefix ?? item.href;
            const isActive = pathname === item.href || pathname.startsWith(`${match}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  if (pathname !== item.href) setNavTarget(item.href);
                  if (isMobile) setMobileOpen(false);
                }}
                className={cn(
                  'relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] transition-all duration-150',
                  isActive || navTarget === item.href
                    ? 'bg-[#C4F468] text-[#111827] font-semibold'
                    : 'text-[#4B5563] hover:bg-slate-100/80 hover:text-[#111827] font-medium'
                )}
              >
                <Icon
                  strokeWidth={1.75}
                  className={cn(
                    'w-[18px] h-[18px] shrink-0',
                    isActive || navTarget === item.href ? 'text-[#111827]' : 'text-[#6B7280]'
                  )}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* 4. Bottom User Profile Row */}
      <div className="relative p-3 border-t border-[#EAE8E4]">
        <button
          type="button"
          onClick={() => setUserMenuOpen((prev) => !prev)}
          className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-black/[0.03] transition-colors text-left cursor-pointer"
        >
          <div className="w-9 h-9 rounded-full bg-[#D8CEFF] text-[#111827] font-semibold text-xs flex items-center justify-center shrink-0">
            {displayInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-[#111827] truncate">{displayName}</p>
            <p className="text-[11px] text-[#6B7280] truncate">
              {isLiveAuth && userEmail ? userEmail : 'Workspace Account'}
            </p>
          </div>
        </button>

        {userMenuOpen && (
          <div className="absolute bottom-16 left-3 right-3 z-40 rounded-xl bg-white border border-[#E5E7EB] shadow-lg p-1.5 space-y-0.5 text-xs">
            <Link
              href="/settings/account/profile"
              onClick={() => {
                setUserMenuOpen(false);
                if (isMobile) setMobileOpen(false);
              }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
            >
              <User className="w-3.5 h-3.5" />
              Personal Profile
            </Link>
            <Link
              href="/settings/account/security"
              onClick={() => {
                setUserMenuOpen(false);
                if (isMobile) setMobileOpen(false);
              }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
            >
              <Shield className="w-3.5 h-3.5" />
              Security
            </Link>
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen(false);
                if (isMobile) setMobileOpen(false);
                setTutorialOpen(true);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              Quick Tour
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F5F7] text-[#111827]">
      {isNavigating && (
        <div
          aria-hidden="true"
          className="no-print fixed top-0 left-0 right-0 h-[3px] z-[60] overflow-hidden bg-slate-200/50"
        >
          <div className="h-full w-full bg-gradient-to-r from-[#C4F468] via-[#8CE6B4] to-[#169195] animate-nav-progress" />
        </div>
      )}
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-[260px] h-full">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute top-5 right-3 z-20 p-2 text-[#6B7280] hover:text-[#111827]"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebar(true)}
          </div>
        </div>
      )}

      {/* Main Content Canvas */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F4F5F7]">
        {/* Top Utility Strip (Mobile Menu + Command + New Invoice) */}
        <header className="no-print sticky top-0 z-30 h-14 px-4 sm:px-8 flex items-center justify-between gap-4 bg-[#F4F5F7]/90 backdrop-blur-md border-b border-slate-200/80">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E5E7EB] text-[#4B5563]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setJumpOpen(true);
                setActiveIndex(0);
              }}
              className="inline-flex items-center gap-2 h-8 px-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] text-xs text-[#6B7280] hover:text-[#111827] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search or jump...</span>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#E5E7EB] font-mono text-[10px]">
                Ctrl K
              </kbd>
            </button>
          </div>

          <Link href="/invoices/new">
            <Button size="sm">
              <Plus className="w-3.5 h-3.5" />
              <span>New Invoice</span>
            </Button>
          </Link>
        </header>

        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-7">
          <div key={pathname} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Ctrl+K Command Palette */}
      <Modal
        open={jumpOpen}
        onClose={() => setJumpOpen(false)}
        title="Quick Jump"
        description="Use ↑/↓ to navigate, Enter to open, Esc to close."
      >
        <input
          autoFocus
          value={jumpQuery}
          onChange={(e) => {
            setJumpQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleJumpKeyDown}
          placeholder="Search clients, projects, invoices..."
          className="w-full h-10 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] px-3 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#4F46E5] focus:outline-none"
        />

        <div className="max-h-72 overflow-y-auto space-y-1 text-xs">
          {commandItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                item.run();
                setJumpOpen(false);
              }}
              className={cn(
                'w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors cursor-pointer',
                idx === activeIndex
                  ? 'bg-[#E8E7FE] text-[#111827] font-semibold'
                  : 'hover:bg-[#F9FAFB] text-[#4B5563]'
              )}
            >
              <span className="truncate">{item.label}</span>
              <span className="font-mono text-[10px] text-[#6B7280] shrink-0">{item.tag}</span>
            </button>
          ))}
        </div>
      </Modal>
      {/* First-Visit Quick Tutorial */}
      <WelcomeTutorial
        forceOpen={tutorialOpen}
        onForceClose={() => setTutorialOpen(false)}
      />
      {/* Add Shortcut to Desktop Prompt */}
      <DesktopShortcutPrompt />
    </div>
  );
}
