import { getWorkspaceData } from '@/lib/app-data';
import { PaymentsLedgerClient } from '@/components/wireframe/payments-ledger-client';

export default async function PaymentsPage() {
  const data = await getWorkspaceData();

  return (
    <PaymentsLedgerClient
      payments={data.payments}
      invoices={data.invoices}
      clients={data.clients}
    />
  );
}
