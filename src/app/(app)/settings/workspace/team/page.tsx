import { getWorkspaceData } from '@/lib/app-data';
import { TeamClient } from '@/components/settings/team-client';

export default async function SettingsTeamPage() {
  const data = await getWorkspaceData();
  return <TeamClient members={data.members} />;
}

