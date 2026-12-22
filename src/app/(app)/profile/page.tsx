import Link from 'next/link';
import { ShieldCheck, Settings, Mail, Building2 } from 'lucide-react';
import { getAuthenticatedContext } from '@/lib/workspace-context';
import { getWorkspaceData } from '@/lib/app-data';
import { PageHeader } from '@/components/ui/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';

export default async function ProfilePage() {
  const [ctx, data] = await Promise.all([getAuthenticatedContext(), getWorkspaceData()]);
  const studioInitials = data.workspace.brand_name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Owner Profile"
        subtitle="Manage your personal identity, workspace membership, and studio overview."
        actions={
          <Link href="/settings">
            <Button variant="secondary" size="sm">
              <Settings className="w-3.5 h-3.5" />
              Workspace Settings
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard className="lg:col-span-5 p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#D8CEFF] text-[#111827] font-mono font-bold text-lg flex items-center justify-center border border-slate-200">
              {studioInitials}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{data.workspace.brand_name}</h2>
              <p className="text-xs text-slate-500">{data.workspace.name}</p>
              <span className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#8CE6B4] text-[#064E3B] font-mono text-[11px] font-semibold">
                <ShieldCheck className="w-3 h-3" />
                {ctx.configured && ctx.user ? 'Verified Owner' : 'Demo Sandbox Owner'}
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-100 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F7F8FA]">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Mail className="w-3.5 h-3.5" />
                Email
              </span>
              <span className="font-mono font-medium text-slate-900">
                {ctx.user?.email ?? 'demo@across.studio'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F7F8FA]">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Building2 className="w-3.5 h-3.5" />
                Base Currency
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {data.workspace.default_currency}
              </span>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-7 p-6 space-y-5">
          <h3 className="text-base font-bold text-slate-900">Studio Snapshot</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#D8CEFF] p-4 text-[#111827]">
              <span className="text-[11px] text-slate-700 block">Clients</span>
              <span className="text-2xl font-bold font-mono">{data.clients.length}</span>
            </div>
            <div className="rounded-2xl bg-[#BBD5FF] p-4 text-[#111827]">
              <span className="text-[11px] text-slate-700 block">Projects</span>
              <span className="text-2xl font-bold font-mono">{data.projects.length}</span>
            </div>
            <div className="rounded-2xl bg-[#8CE6B4] p-4 text-[#111827]">
              <span className="text-[11px] text-slate-700 block">Invoices</span>
              <span className="text-2xl font-bold font-mono">{data.invoices.length}</span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-2">
            <Link href="/settings">
              <Button size="sm">Edit Studio & Billing Settings</Button>
            </Link>
            <Link href="/portal/demo-portal-nebula">
              <Button size="sm" variant="secondary">Preview Client Portal</Button>
            </Link>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

