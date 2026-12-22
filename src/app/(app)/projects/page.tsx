import { getWorkspaceData } from '@/lib/app-data';
import { ProjectsDirectoryClient } from '@/components/wireframe/projects-directory-client';

export const metadata = {
  title: 'Projects',
};

export default async function ProjectsPage() {
  const data = await getWorkspaceData();

  return (
    <ProjectsDirectoryClient
      projects={data.projects}
      clients={data.clients}
      milestones={data.milestones}
      invoices={data.invoices}
      defaultCurrency={data.workspace.default_currency}
    />
  );
}
