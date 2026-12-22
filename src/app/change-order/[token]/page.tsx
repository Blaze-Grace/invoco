import type { Metadata } from 'next';
import { AlertCircle } from 'lucide-react';
import { getChangeOrderByToken } from '@/lib/app-data';
import { ClientChangeOrderView } from '@/components/change-requests/client-change-order-view';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const data = await getChangeOrderByToken(token);
  const brand = data.valid ? data.workspace?.brand_name || 'InvoCo' : 'InvoCo';
  return {
    title: `Change Request Review · ${brand}`,
    description: 'Secure client change request review and approval page.',
    robots: { index: false, follow: false },
  };
}

export default async function ClientChangeOrderPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const data = await getChangeOrderByToken(token);

  if (!data.valid) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-2xl shadow-sm p-8 text-center space-y-3">
          <div className="w-11 h-11 mx-auto rounded-full bg-[#FFF1F2] border border-[#FFE4E6] flex items-center justify-center text-[#BE123C]">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold text-[#111827]">
            Review Link Expired or Invalid
          </h1>
          <p className="text-xs text-[#6B7280] leading-relaxed">
            This change request link is no longer active or has been replaced. Please contact your studio representative for a fresh link.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ClientChangeOrderView
      token={token}
      workspace={data.workspace}
      changeRequest={data.changeRequest}
      project={data.project}
      client={data.client}
      previousContract={data.previousContract}
      milestones={data.milestones}
      attachments={data.attachments}
    />
  );
}

