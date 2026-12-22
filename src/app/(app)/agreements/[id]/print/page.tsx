import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getWorkspaceData } from '@/lib/app-data';
import { formatMoney } from '@/lib/money';
import { PrintTriggerButton } from '@/components/wireframe/print-button';

export default async function AgreementPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getWorkspaceData();
  const agreement = data.agreements.find((a) => a.id === id);

  if (!agreement) notFound();

  const client = data.clients.find((c) => c.id === agreement.client_id);

  return (
    <div className="min-h-screen py-6 px-4 print:p-0 print:bg-white">
      <div className="print:hidden no-print max-w-[820px] mx-auto mb-5 flex items-center justify-between rounded-2xl bg-white border border-slate-200 shadow-sm px-4 py-3">
        <Link href={`/projects/${agreement.project_id}`} className="text-xs font-mono text-slate-600 hover:text-slate-900">
          ← Back to Project
        </Link>
        <PrintTriggerButton label="Print / Save Agreement PDF" />
      </div>

      <div className="max-w-[820px] mx-auto bg-white text-neutral-900 rounded-xl shadow-2xl print:shadow-none print:rounded-none p-8 sm:p-12 space-y-8">
        <header className="border-b border-neutral-300 pb-5 flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
              Statement of Work & Agreement
            </p>
            <h1 className="text-2xl font-bold text-neutral-950">{agreement.title}</h1>
            <p className="text-sm text-neutral-700">Provider: {data.workspace.brand_name}</p>
            {data.workspace.document_display?.show_email !== false && data.workspace.contact_email && (
              <p className="text-xs font-mono text-neutral-600">{data.workspace.contact_email}</p>
            )}
            {data.workspace.document_display?.show_website !== false && data.workspace.website_url && (
              <p className="text-xs font-mono text-neutral-600">{data.workspace.website_url}</p>
            )}
            <p className="text-sm text-neutral-700">
              Client: {client?.company_name} ({client?.contact_name})
            </p>
          </div>
          <div className="text-right font-mono text-sm">
            <p className="font-bold text-neutral-950">
              {formatMoney(Number(agreement.total_value), agreement.currency)}
            </p>
            <p className="text-xs uppercase mt-1 text-neutral-600">Status: {agreement.status}</p>
          </div>
        </header>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase font-mono text-neutral-500">Scope of Work</h2>
          <pre className="whitespace-pre-wrap font-sans text-sm border border-neutral-200 p-4 rounded bg-neutral-50/50 text-neutral-800 leading-relaxed">
            {agreement.scope_markdown}
          </pre>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase font-mono text-neutral-500">Commercial Terms</h2>
          <pre className="whitespace-pre-wrap font-sans text-sm border border-neutral-200 p-4 rounded bg-neutral-50/50 text-neutral-800 leading-relaxed">
            {agreement.terms_markdown || 'Standard Net-14 terms apply.'}
          </pre>
        </section>

        <footer className="border-t border-neutral-300 pt-5 text-xs font-mono text-neutral-600 space-y-1.5 break-inside-avoid">
          <p>
            <strong className="text-neutral-900">Signed By:</strong>{' '}
            {agreement.signed_by_name || 'Pending Signature'} ({agreement.signed_by_email || '—'})
          </p>
          <p>
            <strong className="text-neutral-900">Signed At:</strong> {agreement.signed_at || '—'}
          </p>
          <p className="break-all">
            <strong className="text-neutral-900">SHA-256 Snapshot:</strong>{' '}
            {agreement.snapshot_hash || 'Unsigned Draft'}
          </p>
        </footer>
      </div>
    </div>
  );
}
