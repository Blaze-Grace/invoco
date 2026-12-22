import { getWorkspaceData } from '@/lib/app-data';
import { ClientsDirectoryClient } from '@/components/wireframe/clients-directory-client';

export const metadata = {
  title: 'Clients',
};

export default async function ClientsPage() {
  const data = await getWorkspaceData();

  return (
    <ClientsDirectoryClient
      clients={data.clients}
      projects={data.projects}
      invoices={data.invoices}
      baseCurrency={data.workspace.default_currency}
    />
  );
}
