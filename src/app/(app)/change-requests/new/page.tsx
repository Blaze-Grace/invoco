import { getWorkspaceData } from '@/lib/app-data';
import { ChangeRequestForm } from '@/components/change-requests/change-request-form';

export const metadata = {
  title: 'New Change Request',
};

export default async function NewChangeRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ projectId?: string }>;
}) {
  const [{ projectId }, data] = await Promise.all([searchParams, getWorkspaceData()]);

  return (
    <ChangeRequestForm
      projects={data.projects}
      clients={data.clients}
      agreements={data.agreements}
      defaultProjectId={projectId}
    />
  );
}

