import { getWorkspaceData } from '@/lib/app-data';
import { SettingsFormClient } from '@/components/wireframe/settings-form-client';

export default async function TaxPaymentsSettingsPage() {
  const data = await getWorkspaceData();
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-bold text-[#111827]">Tax & Payments</h2>
        <p className="text-[14px] text-[#6B7280] mt-0.5">
          Set default GST/VAT rates and configure UPI, Bank Transfer, PayPal, and Wise instructions.
        </p>
      </div>
      <div className="border-b border-[#EFEFED]" />
      <SettingsFormClient workspace={data.workspace} />
    </div>
  );
}

