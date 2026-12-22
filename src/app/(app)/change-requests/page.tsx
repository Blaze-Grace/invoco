import { getWorkspaceData } from '@/lib/app-data';
import { ChangeRequestsClient } from '@/components/wireframe/change-requests-client';

export const metadata = {
  title: 'Change Requests',
};

export default async function ChangeRequestsPage() {
  const data = await getWorkspaceData();
  return (
    <ChangeRequestsClient
      changeRequests={data.changeRequests}
      projects={data.projects}
      clients={data.clients}
      baseCurrency={data.workspace.default_currency}
    />
  );
}

