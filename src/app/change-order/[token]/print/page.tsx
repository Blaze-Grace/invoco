import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getChangeOrderByToken } from '@/lib/app-data';
import { formatMoney } from '@/lib/money';
import { PrintTriggerButton } from '@/components/wireframe/print-button';

export const metadata = {
  title: 'Change Order Summary',
  robots: { index: false, follow: false },
};

export default async function ChangeOrderPrintPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const data = await getChangeOrderByToken(token);
  if (!data.valid) notFound();

  const { workspace, changeRequest, project, client, previousContract } = data;
  const currency = changeRequest.currency || project?.currency || 'USD';
  const baselineTotal = Number(
    changeRequest.baseline_total ?? previousContract?.total_value ?? project?.budget ?? 0
  );
  const impactAmount = Number(changeRequest.impact_amount || 0);
  const updatedTotal = Math.max(0, baselineTotal + impactAmount);
  const scopeItems: Array<{ type: string; title: string; cost_delta: number }> = Array.isArray(
    changeRequest.scope_items
  )
    ? changeRequest.scope_items
    : [];

  return (
    <div className="min-h-screen bg-[#FAF9F6] py-8 px-4 print:bg-white print:p-0">
      <div className="max-w-[820px] mx-auto mb-4 flex items-center justify-between print:hidden">
        <Link
          href={`/change-order/${token}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Review
        </Link>
        <PrintTriggerButton />
      </div>

      <article className="max-w-[820px] mx-auto bg-white text-neutral-900 border border-[#E5E7EB] rounded-2xl p-8 sm:p-10 shadow-sm print:shadow-none print:border-0 print:rounded-none print:p-0 space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              {workspace?.brand_name || 'ACROSS Studio'}
            </p>
            <h1 className="text-2xl font-bold text-neutral-900 mt-1">
              Change Order {changeRequest.change_number || ''}
            </h1>
            <p className="text-sm text-neutral-600 mt-0.5">{changeRequest.title}</p>
          </div>
          <div className="text-right text-xs text-neutral-600 space-y-1">
            <p className="font-semibold text-neutral-900">{client?.company_name}</p>
            <p>{project?.name}</p>
            <p className="font-mono uppercase">{changeRequest.status}</p>
          </div>
        </header>

        <section className="grid grid-cols-3 gap-4 p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-sm">
          <div>
            <span className="text-xs text-neutral-500 block">Previous Total</span>
            <span className="font-mono font-semibold">{formatMoney(baselineTotal, currency)}</span>
          </div>
          <div>
            <span className="text-xs text-neutral-500 block">Amount Added</span>
            <span className="font-mono font-bold">
              {impactAmount >= 0 ? '+' : ''}
              {formatMoney(impactAmount, currency)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-xs text-neutral-500 block">New Updated Total</span>
            <span className="font-mono font-bold text-base">
              {formatMoney(updatedTotal, currency)}
            </span>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
            Required Changes
          </h2>
          <p className="text-sm text-neutral-800 whitespace-pre-line leading-relaxed">
            {changeRequest.description}
          </p>
        </section>

        {scopeItems.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Itemized Scope
            </h2>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-neutral-500">
                  <th className="py-2">Type</th>
                  <th className="py-2">Item</th>
                  <th className="py-2 text-right">Impact</th>
                </tr>
              </thead>
              <tbody>
                {scopeItems.map((item, i) => (
                  <tr key={i} className="border-b border-neutral-100">
                    <td className="py-2 uppercase font-semibold">{item.type}</td>
                    <td className="py-2">{item.title}</td>
                    <td className="py-2 text-right font-mono">
                      {Number(item.cost_delta) >= 0 ? '+' : ''}
                      {formatMoney(Number(item.cost_delta || 0), currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {previousContract && (
          <section className="p-3.5 rounded-xl border border-neutral-200 text-xs text-neutral-600">
            <strong className="text-neutral-900">Baseline Agreement:</strong>{' '}
            {previousContract.title} (v{previousContract.version || 1}) · Original Value:{' '}
            <span className="font-mono">
              {formatMoney(Number(previousContract.total_value || 0), previousContract.currency || currency)}
            </span>
          </section>
        )}

        <footer className="pt-4 border-t border-neutral-200 text-xs text-neutral-600 space-y-1">
          <p>
            <strong>Signed By:</strong>{' '}
            {changeRequest.signed_by_name || changeRequest.approved_by || '—'}{' '}
            {changeRequest.signed_by_email ? `(${changeRequest.signed_by_email})` : ''}
          </p>
          {changeRequest.approved_at && (
            <p>
              <strong>Approved At:</strong>{' '}
              {new Date(changeRequest.approved_at).toLocaleString()}
            </p>
          )}
          {changeRequest.content_sha256 && (
            <p className="font-mono text-[11px] break-all">
              <strong>SHA-256:</strong> {changeRequest.content_sha256}
            </p>
          )}
        </footer>
      </article>
    </div>
  );
}

