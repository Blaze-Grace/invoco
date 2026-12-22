import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getWorkspaceData } from '@/lib/app-data';
import { InvoiceBuilderClient } from '@/components/wireframe/invoice-builder-client';
import { PageHeader } from '@/components/ui/page-header';

export default async function NewInvoicePage() {
  const data = await getWorkspaceData();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/invoices"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Invoices
        </Link>
        <PageHeader
          eyebrow="Billing Studio"
          title="Create New Invoice"
          subtitle="Live minor-unit calculation with snapshotted FX rates."
        />
      </div>

      <InvoiceBuilderClient
        clients={data.clients}
        projects={data.projects}
        defaultCurrency={data.workspace.default_currency}
        defaultTaxLabel={data.workspace.tax_label}
        defaultTaxRate={Number(data.workspace.default_tax_rate || 0)}
        brandName={data.workspace.brand_name}
        paymentMethods={data.workspace.payment_methods_json}
      />
    </div>
  );
}
