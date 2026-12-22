import { notFound } from 'next/navigation';
import { getChangeRequestDetail } from '@/lib/app-data';
import { ChangeRequestDetailClient } from '@/components/change-requests/change-request-detail-client';

export const metadata = {
  title: 'Change Request Detail',
};

export default async function ChangeRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getChangeRequestDetail(id);
  if (!detail) notFound();

  return (
    <ChangeRequestDetailClient
      changeRequest={detail.changeRequest}
      project={detail.project}
      client={detail.client}
      previousContract={detail.previousContract}
      workspace={detail.workspace}
    />
  );
}

