import React from 'react';
import { getShellData } from '@/lib/app-data';
import { AppShell } from '@/components/layout/app-shell';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const shell = await getShellData();

  return (
    <AppShell
      brandName={shell.brandName}
      role={shell.role}
      allWorkspaces={shell.allWorkspaces}
      userEmail={shell.userEmail}
      userName={shell.userName}
      isLiveAuth={shell.isLiveAuth}
      quickJumpClients={shell.quickJumpClients}
      quickJumpProjects={shell.quickJumpProjects}
      quickJumpInvoices={shell.quickJumpInvoices}
    >
      {children}
    </AppShell>
  );
}
