import { getWorkspaceData } from '@/lib/app-data';
import { InvoicesListClient } from '@/components/wireframe/invoices-list-client';

export default async function InvoicesPage() {
  const data = await getWorkspaceData();

  return <InvoicesListClient invoices={data.invoices} clients={data.clients} />;
}
