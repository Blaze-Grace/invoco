import React from 'react';
import { getAuthenticatedContext } from '@/lib/workspace-context';
import { getWorkspaceData } from '@/lib/app-data';
import { AppShell } from '@/components/layout/app-shell';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [ctx, data] = await Promise.all([getAuthenticatedContext(), getWorkspaceData()]);

  return (
    <AppShell
      brandName={data.workspace.brand_name}
      allWorkspaces={data.allWorkspaces.map((w: any) => ({ id: w.id, brand_name: w.brand_name }))}
      userEmail={ctx.user?.email ?? null}
      userName={(ctx.user?.user_metadata?.full_name as string) ?? null}
      isLiveAuth={Boolean(ctx.configured && ctx.user)}
      quickJumpClients={data.clients.map((c) => ({ id: c.id, company_name: c.company_name }))}
      quickJumpProjects={data.projects.map((p) => ({ id: p.id, name: p.name }))}
      quickJumpInvoices={data.invoices.map((i) => ({ id: i.id, invoice_number: i.invoice_number }))}
    >
      {children}
    </AppShell>
  );
}
