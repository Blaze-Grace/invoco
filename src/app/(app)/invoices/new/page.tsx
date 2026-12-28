import Link from 'next/link';
import { ArrowLeft, Users } from 'lucide-react';
import { getWorkspaceData } from '@/lib/app-data';
import { InvoiceBuilderClient } from '@/components/wireframe/invoice-builder-client';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'New Invoice',
};

export default async function NewInvoicePage() {
  const data = await getWorkspaceData();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/invoices"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#6B7280] hover:text-[#111827] mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Invoices
        </Link>
        <PageHeader
          eyebrow="Billing"
          title="Create New Invoice"
          subtitle="Build a professional invoice with automatic totals, tax, and exchange rates."
        />
      </div>

      {data.clients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Add a client first"
          description="You need at least one client in your workspace before creating an invoice."
          action={
            <Link href="/clients">
              <Button size="sm">+ Go to Clients</Button>
            </Link>
          }
        />
      ) : (
        <InvoiceBuilderClient
          clients={data.clients}
          projects={data.projects}
          defaultCurrency={data.workspace.default_currency}
          defaultTaxLabel={data.workspace.tax_label}
          defaultTaxRate={Number(data.workspace.default_tax_rate || 0)}
          brandName={data.workspace.brand_name}
          paymentMethods={data.workspace.payment_methods_json}
        />
      )}
    </div>
  );
}
