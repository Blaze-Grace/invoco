import { getWorkspaceData } from '@/lib/app-data';
import { DocumentVaultClient } from '@/components/wireframe/document-vault-client';
import { PageHeader } from '@/components/ui/page-header';

export default async function DocumentsPage() {
  const data = await getWorkspaceData();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Files"
        title={`Documents (${data.documents.length})`}
        subtitle="Store contracts, deliverables, and receipts securely and choose which files clients can see."
      />

      <DocumentVaultClient
        documents={data.documents}
        clients={data.clients}
        projects={data.projects}
      />
    </div>
  );
}
