import { getWorkspaceData } from '@/lib/app-data';
import { SettingsFormClient } from '@/components/wireframe/settings-form-client';

export default async function InvoiceDefaultsSettingsPage() {
  const data = await getWorkspaceData();
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-bold text-[#111827]">Invoice Defaults</h2>
        <p className="text-[14px] text-[#6B7280] mt-0.5">
          Configure invoice numbering prefixes, base currency, and reusable service presets.
        </p>
      </div>
      <div className="border-b border-[#EFEFED]" />
      <SettingsFormClient workspace={data.workspace} />
    </div>
  );
}

