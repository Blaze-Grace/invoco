'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, RotateCcw, Lock, ExternalLink, ShieldCheck } from 'lucide-react';
import {
  portalSignAgreementAction,
  portalReviewApprovalAction,
  portalSubmitChangeRequestAction,
  portalSubmitPaymentProofAction,
} from '@/actions/portal';
import { portalUploadSignaturePngAction } from '@/actions/polish';
import { formatMoney } from '@/lib/money';
import { SignaturePad } from '@/components/portal/signature-pad';
import { UpiQrCard } from '@/components/invoices/upi-qr-card';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { StatusBadge } from '@/components/ui/status-badge';
import { CopyButton } from '@/components/ui/copy-button';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';

export function PortalClientActions({
  token,
  clientName,
  clientEmail,
  workspace,
  projects,
  agreements,
  approvals,
  invoices,
}: {
  token: string;
  clientName: string;
  clientEmail: string;
  workspace: any;
  projects: any[];
  agreements: any[];
  approvals: any[];
  invoices: any[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [revisionApprovalId, setRevisionApprovalId] = useState<string | null>(null);
  const [revisionFeedback, setRevisionFeedback] = useState('');
  const [signerName, setSignerName] = useState(clientName);
  const [signerEmail, setSignerEmail] = useState(clientEmail);
  const [consentChecked, setConsentChecked] = useState(false);
  const [sigMode, setSigMode] = useState<'draw' | 'type'>('draw');
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);

  async function run(promise: Promise<{ ok: boolean; error?: string; snapshotHash?: string }>, successText: string) {
    const res = await promise;
    if (!res.ok) {
      toast({ title: 'Action failed', description: res.error, tone: 'error' });
    } else {
      toast({
        title: successText,
        description: res.snapshotHash ? `SHA-256: ${res.snapshotHash.slice(0, 16)}…` : undefined,
        tone: 'success',
      });
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      {/* Deliverables & Approvals */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Deliverable Reviews & Approvals ({approvals.length})
        </h2>
        <div className="space-y-3">
          {approvals.map((app) => (
            <GlassCard key={app.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-slate-900">{app.title}</span>
                  <StatusBadge status={app.status} />
                </div>
                {app.deliverable_url && (
                  <a
                    href={app.deliverable_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-mono text-slate-900 hover:underline"
                  >
                    Inspect Deliverable <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {app.status === 'pending' && (
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="secondary"
                    className="min-h-[44px]"
                    onClick={() => {
                      setRevisionApprovalId(app.id);
                      setRevisionFeedback('');
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Request Revision
                  </Button>
                  <Button
                    type="button"
                    variant="success"
                    className="min-h-[44px]"
                    onClick={() =>
                      run(
                        portalReviewApprovalAction({
                          token,
                          approval_id: app.id,
                          decision: 'approved',
                          reviewer_name: clientName,
                        }),
                        'Deliverable approved'
                      )
                    }
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </Button>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Agreements & E-Signature */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Agreements & Scope ({agreements.length})
        </h2>
        <div className="space-y-4">
          {agreements.map((agr) => (
            <GlassCard key={agr.id} className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{agr.title}</h3>
                  {agr.status === 'signed' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700">
                      <Lock className="w-3 h-3" /> Locked
                    </span>
                  )}
                </div>
                <StatusBadge status={agr.status} />
              </div>

              <div className="p-4 rounded-lg bg-[#F7F8FA] border border-slate-200/80 text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">
                {agr.scope_markdown}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-slate-400">Commercial Total</span>
                <span className="text-sm font-semibold text-slate-900">
                  {formatMoney(Number(agr.total_value), agr.currency)}
                </span>
              </div>

              {agr.snapshot_hash && (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-emerald-500/[0.06] border border-emerald-400/20 text-[11px] font-mono text-emerald-700">
                  <span className="truncate">SHA-256: {agr.snapshot_hash}</span>
                  <CopyButton value={agr.snapshot_hash} label="Copy" />
                </div>
              )}

              {agr.status === 'sent' && (
                <div className="pt-3 border-t border-slate-200/80 space-y-3">
                  <div className="flex gap-2 text-xs font-mono">
                    <button
                      type="button"
                      onClick={() => setSigMode('draw')}
                      className={`px-3 py-1 rounded-lg border cursor-pointer ${
                        sigMode === 'draw'
                          ? 'bg-[#C4F468] text-[#111827] border-[#C4F468] font-semibold'
                          : 'bg-[#F7F8FA] text-slate-600 border-slate-200'
                      }`}
                    >
                      Draw Signature
                    </button>
                    <button
                      type="button"
                      onClick={() => setSigMode('type')}
                      className={`px-3 py-1 rounded-lg border cursor-pointer ${
                        sigMode === 'type'
                          ? 'bg-[#C4F468] text-[#111827] border-[#C4F468] font-semibold'
                          : 'bg-[#F7F8FA] text-slate-600 border-slate-200'
                      }`}
                    >
                      Type Signature
                    </button>
                  </div>

                  {sigMode === 'draw' && (
                    <SignaturePad onChangeDataUrl={setSigDataUrl} />
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label>Full Legal Name *</Label>
                      <Input value={signerName} onChange={(e) => setSignerName(e.target.value)} required />
                    </div>
                    <div>
                      <Label>Signer Email *</Label>
                      <Input type="email" value={signerEmail} onChange={(e) => setSignerEmail(e.target.value)} required />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                    />
                    I agree to the scope and commercial terms above.
                  </label>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      SHA-256 tamper-evident hash recorded on signing
                    </span>
                    <Button
                      type="button"
                      disabled={!consentChecked}
                      className="min-h-[44px]"
                      onClick={async () => {
                        if (sigMode === 'draw' && sigDataUrl) {
                          await portalUploadSignaturePngAction({
                            token,
                            agreement_id: agr.id,
                            data_url: sigDataUrl,
                          });
                        }
                        await run(
                          portalSignAgreementAction({
                            token,
                            agreement_id: agr.id,
                            signed_by_name: signerName,
                            signed_by_email: signerEmail,
                          }),
                          'Agreement signed & hashed'
                        );
                      }}
                    >
                      Sign Agreement
                    </Button>
                  </div>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Change Requests */}
      {projects.length > 0 && (
        <GlassCard className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Request Scope Change</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              run(
                portalSubmitChangeRequestAction({
                  token,
                  project_id: String(fd.get('project_id')),
                  title: String(fd.get('title')),
                  description: String(fd.get('description')),
                }),
                'Change request submitted'
              );
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select name="project_id">
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
              <Input name="title" required placeholder="Change Request Title *" />
            </div>
            <Textarea name="description" required rows={2} placeholder="Describe requested scope addition *" />
            <Button type="submit" variant="secondary" className="min-h-[44px]">
              Submit Change Request
            </Button>
          </form>
        </GlassCard>
      )}

      {/* Payment Instructions & Proof Submission */}
      {invoices.some((i) => Number(i.balance_due) > 0) && (
        <GlassCard className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Payment Instructions & Proof Submission
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            {workspace?.payment_methods_json?.upi && (
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">UPI</span>
                  <span className="text-slate-900">{workspace.payment_methods_json.upi}</span>
                </div>
                <CopyButton value={workspace.payment_methods_json.upi} label="Copy" />
              </div>
            )}
            {workspace?.bank_details_json?.account_number && (
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-slate-200 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 block uppercase">Bank Transfer</span>
                  <span className="text-slate-900 truncate block">
                    {workspace.bank_details_json.bank_name} · {workspace.bank_details_json.account_number}
                  </span>
                </div>
                <CopyButton value={workspace.bank_details_json.account_number} label="Copy" />
              </div>
            )}
          </div>

          {workspace?.payment_methods_json?.upi &&
            invoices
              .filter((i) => i.currency === 'INR' && Number(i.balance_due) > 0)
              .map((inrInv) => (
                <UpiQrCard
                  key={inrInv.id}
                  upiId={workspace.payment_methods_json.upi}
                  brandName={workspace.brand_name || 'ACROSS'}
                  balanceDue={Number(inrInv.balance_due)}
                  invoiceNumber={inrInv.invoice_number}
                />
              ))}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              run(
                portalSubmitPaymentProofAction({
                  token,
                  invoice_id: String(fd.get('invoice_id')),
                  amount: Number(fd.get('amount')),
                  method: String(fd.get('method')) as any,
                  reference_number: String(fd.get('reference_number')),
                }),
                'Payment proof submitted for verification'
              );
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
          >
            <Select name="invoice_id" className="font-mono">
              {invoices
                .filter((i) => Number(i.balance_due) > 0)
                .map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.invoice_number} ({formatMoney(Number(i.balance_due), i.currency)})
                  </option>
                ))}
            </Select>
            <Input name="amount" type="number" step="0.01" required placeholder="Amount *" className="font-mono" />
            <Select name="method" defaultValue="bank_transfer">
              <option value="bank_transfer">Bank Transfer</option>
              <option value="upi">UPI</option>
              <option value="paypal">PayPal</option>
              <option value="wise">Wise</option>
            </Select>
            <Input name="reference_number" required placeholder="UTR / Tx Reference *" className="font-mono" />
            <Button type="submit" className="sm:col-span-4 min-h-[44px]">
              Submit Payment Proof
            </Button>
          </form>
        </GlassCard>
      )}

      {/* Revision Feedback Modal */}
      <Modal
        open={Boolean(revisionApprovalId)}
        onClose={() => setRevisionApprovalId(null)}
        title="Request Deliverable Revision"
        description="Share specific notes so the studio can address your feedback."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!revisionApprovalId) return;
            run(
              portalReviewApprovalAction({
                token,
                approval_id: revisionApprovalId,
                decision: 'changes_requested',
                reviewer_name: clientName,
                feedback: revisionFeedback,
              }),
              'Revision request submitted'
            );
            setRevisionApprovalId(null);
          }}
          className="space-y-3"
        >
          <Textarea
            required
            rows={3}
            value={revisionFeedback}
            onChange={(e) => setRevisionFeedback(e.target.value)}
            placeholder="Describe what should be updated..."
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setRevisionApprovalId(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger">
              Submit Revision Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
