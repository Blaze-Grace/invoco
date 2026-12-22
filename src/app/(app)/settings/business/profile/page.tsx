import { getWorkspaceData } from '@/lib/app-data';
import { BusinessProfileClient } from '@/components/settings/business-profile-client';

export default async function SettingsBusinessProfilePage() {
  const data = await getWorkspaceData();
  return <BusinessProfileClient workspace={data.workspace} />;
}

