'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  FileText,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Download,
  Printer,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import {
  addClientChangeRequestNoteAction,
  declineClientChangeRequestAction,
  approveClientChangeRequestAction,
  type ChangeRequestNote,
} from '@/actions/changeRequests';
import { formatMoney } from '@/lib/money';
import { sanitizeMarkdownToSafeLines } from '@/lib/sanitize';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { StatusBadge } from '@/components/ui/status-badge';
import { useToast } from '@/components/ui/toast';

function formatRelative(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function shiftDateLabel(dateStr: string | null | undefined, deltaDays: number): string | null {
  if (!dateStr) return null;
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function ClientChangeOrderView({
  token,
  workspace,
  changeRequest,
  project,
  client,
  previousContract,
  milestones,
  attachments,
}: {
  token: string;
  workspace: any;
  changeRequest: any;
  project: any;
  client: any;
  previousContract: any;
  milestones: any[];
  attachments: any[];
}) {
  const { toast } = useToast();

  const [mobileTab, setMobileTab] = useState<'changes' | 'contract'>('changes');
  const [status, setStatus] = useState<string>(changeRequest.status);
  const [decisionNote, setDecisionNote] = useState<string | null>(
    changeRequest.client_decision_note || null
  );
  const [approvedInfo, setApprovedInfo] = useState<{
    signerName?: string | null;
    approvedAt?: string | null;
    sha256?: string | null;
  }>({
    signerName: changeRequest.signed_by_name || changeRequest.approved_by,
    approvedAt: changeRequest.approved_at,
    sha256: changeRequest.content_sha256,
  });

  const [notes, setNotes] = useState<ChangeRequestNote[]>(
    Array.isArray(changeRequest.client_notes) ? changeRequest.client_notes : []
  );

  // Decision controls
  const [noteInput, setNoteInput] = useState('');
  const [noteAuthorName, setNoteAuthorName] = useState(client?.contact_name || '');
  const [showApproveDrawer, setShowApproveDrawer] = useState(false);
  const [signerName, setSignerName] = useState(client?.contact_name || '');
  const [signerEmail, setSignerEmail] = useState(client?.contact_email || '');
  const [signatureText, setSignatureText] = useState(client?.contact_name || '');
  const [consent, setConsent] = useState(false);
  const [busyAction, setBusyAction] = useState<'approve' | 'decline' | 'note' | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  function jumpToDecision(openApprove = false) {
    setMobileTab('changes');
    if (openApprove) setShowApproveDrawer(true);
    setTimeout(() => {
      document.getElementById('client-decision-card')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  }

  const brandName = workspace?.brand_name || workspace?.name || 'ACROSS Studio';
  const brandInitials = brandName
    .split(/\s+/)
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase();

  const currency = changeRequest.currency || project?.currency || 'USD';
  const baselineTotal = Number(
    changeRequest.baseline_total ?? previousContract?.total_value ?? project?.budget ?? 0
  );
  const impactAmount = Number(changeRequest.impact_amount || 0);
  const updatedTotal = Math.max(0, baselineTotal + impactAmount);
  const impactDays = Number(changeRequest.impact_days || 0);

  const baselineDue = changeRequest.baseline_due_date || project?.target_end_date;
  const oldDueFormatted = shiftDateLabel(baselineDue, 0);
  const newDueFormatted = shiftDateLabel(baselineDue, impactDays);

  const scopeItems: Array<{ type: string; title: string; cost_delta: number }> = Array.isArray(
    changeRequest.scope_items
  )
    ? changeRequest.scope_items
    : [];

  const contractLines = sanitizeMarkdownToSafeLines(previousContract?.scope_markdown);
  const contractTermsLines = sanitizeMarkdownToSafeLines(previousContract?.terms_markdown);

  async function handleAddNote() {
    setErrorBanner(null);
    if (!noteInput.trim()) {
      setErrorBanner('Please enter a note or question before clicking Add a Note.');
      return;
    }
    setBusyAction('note');
    const res = await addClientChangeRequestNoteAction({
      token,
      author_name: noteAuthorName || client?.contact_name || 'Client',
      author_email: client?.contact_email || '',
      body: noteInput.trim(),
    });
    setBusyAction(null);
    if (!res.ok || !res.note) {
      setErrorBanner(res.error || 'Could not save note.');
      return;
    }
    setNotes((prev) => [...prev, res.note!]);
    setNoteInput('');
    toast({ title: 'Note sent to studio', tone: 'success' });
  }

  async function handleDecline() {
    setErrorBanner(null);
    if (!noteInput.trim() || noteInput.trim().length < 3) {
      setErrorBanner('Please enter a brief note above explaining why you are declining.');
      return;
    }
    setBusyAction('decline');
    const res = await declineClientChangeRequestAction({
      token,
      author_name: noteAuthorName || client?.contact_name || 'Client',
      author_email: client?.contact_email || '',
      note: noteInput.trim(),
    });
    setBusyAction(null);
    if (!res.ok) {
      setErrorBanner(res.error || 'Could not decline change request.');
      return;
    }
    setStatus('rejected');
    setDecisionNote(noteInput.trim());
    setNotes((prev) => [
      ...prev,
      {
        id: `local-dec-${Date.now()}`,
        author_role: 'client',
        author_name: noteAuthorName || client?.contact_name || 'Client',
        author_email: client?.contact_email || '',
        body: `[Declined] ${noteInput.trim()}`,
        created_at: new Date().toISOString(),
      },
    ]);
    setNoteInput('');
    toast({ title: 'Change request declined', tone: 'info' });
  }

  async function handleApprove(e: React.FormEvent) {
    e.preventDefault();
    setErrorBanner(null);
    if (!signerName.trim() || !signerEmail.trim()) {
      setErrorBanner('Full name and email are required to approve.');
      return;
    }
    if (!consent) {
      setErrorBanner('Please check the confirmation box to approve this change.');
      return;
    }
    setBusyAction('approve');
    const res = await approveClientChangeRequestAction({
      token,
      signed_by_name: signerName.trim(),
      signed_by_email: signerEmail.trim(),
      signature_text: signatureText.trim(),
      note: noteInput.trim(),
      consent: true,
    });
    setBusyAction(null);
    if (!res.ok) {
      setErrorBanner(res.error || 'Could not approve change request.');
      return;
    }
    setStatus('approved');
    setShowApproveDrawer(false);
    setApprovedInfo({
      signerName: signerName.trim(),
      approvedAt: res.approvedAt,
      sha256: res.sha256,
    });
    if (noteInput.trim()) {
      setNotes((prev) => [
        ...prev,
        {
          id: `local-app-${Date.now()}`,
          author_role: 'client',
          author_name: signerName.trim(),
          author_email: signerEmail.trim(),
          body: `[Approved] ${noteInput.trim()}`,
          created_at: new Date().toISOString(),
        },
      ]);
      setNoteInput('');
    }
    toast({ title: 'Change request approved & signed', tone: 'success' });
  }

  const LeftContractColumn = (
    <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col">
      <div className="px-6 py-4 border-b border-[#EFEFED] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#EEF2FF] text-[#4338CA] flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              {previousContract ? 'Previous Contract' : 'Original Project Baseline'}
            </h2>
            <p className="text-xs text-[#6B7280]">
              {previousContract ? previousContract.title : project?.name || 'Active Project Scope'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {previousContract ? (
            <>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F3F4F6] text-[#4B5563]">
                v{previousContract.version || 1}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#047857]">
                {previousContract.signed_at
                  ? `Signed on ${new Date(previousContract.signed_at).toLocaleDateString()}`
                  : 'Current Active Agreement'}
              </span>
            </>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF2FF] text-[#4338CA]">
              Baseline Scope
            </span>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="px-6 py-3.5 bg-[#F9FAFB] border-b border-[#EFEFED] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <span className="text-[#6B7280] block">Original Contract Total</span>
          <span className="font-mono font-semibold text-[#111827] tabular-nums">
            {formatMoney(
              Number(previousContract?.total_value ?? baselineTotal),
              previousContract?.currency || currency
            )}
          </span>
        </div>
        <div>
          <span className="text-[#6B7280] block">Payment Terms</span>
          <span className="font-medium text-[#111827]">
            {previousContract?.payment_terms ||
              (project?.billing_model ? `${project.billing_model} billing` : 'Per agreed schedule')}
          </span>
        </div>
        <div>
          <span className="text-[#6B7280] block">Revision Policy</span>
          <span className="font-medium text-[#111827]">
            {previousContract?.revision_policy || 'Standard project revisions'}
          </span>
        </div>
      </div>

      {/* Scrollable Contract Body */}
      <div className="p-6 lg:max-h-[68vh] lg:overflow-y-auto space-y-4 text-sm text-[#374151] leading-relaxed">
        {previousContract ? (
          <>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Agreed Scope of Work
              </p>
              {contractLines.map((line, i) => (
                <p key={i} className="whitespace-pre-line">
                  {line || '\u00A0'}
                </p>
              ))}
            </div>
            {contractTermsLines.length > 0 && (
              <div className="pt-4 border-t border-[#EFEFED] space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Commercial Terms
                </p>
                {contractTermsLines.map((line, i) => (
                  <p key={i} className="text-xs text-[#4B5563] whitespace-pre-line">
                    {line || '\u00A0'}
                  </p>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="space-y-4">
            {project?.description && (
              <p className="text-sm text-[#374151] whitespace-pre-line">{project.description}</p>
            )}
            {milestones.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Existing Project Milestones
                </p>
                <div className="divide-y divide-[#EFEFED] border border-[#E5E7EB] rounded-xl">
                  {milestones.map((m) => (
                    <div key={m.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-[#111827]">{m.title}</span>
                      <span className="font-mono tabular-nums text-[#4B5563]">
                        {formatMoney(Number(m.amount || 0), m.currency || currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const RightChangesColumn = (
    <div className="space-y-5">
      {/* Card 1: Money & Timeline Impact */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">
          Commercial & Timeline Impact
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-2 sm:items-center">
          <div className="flex sm:block items-center justify-between">
            <span className="text-xs text-[#6B7280] block">Previous Total</span>
            <span className="text-base font-semibold font-mono tabular-nums text-[#4B5563]">
              {formatMoney(baselineTotal, currency)}
            </span>
          </div>

          <div className="flex sm:block items-center justify-between sm:text-center py-2 sm:py-0 border-y sm:border-y-0 border-[#EFEFED]">
            <span className="text-xs sm:text-[11px] font-medium text-[#6B7280] block sm:mb-1">
              {impactAmount >= 0 ? 'Amount Added' : 'Amount Reduced'}
            </span>
            <span
              className={`inline-block px-2.5 py-1 rounded-xl font-mono text-sm font-bold tabular-nums ${
                impactAmount >= 0
                  ? 'bg-[#ECFDF5] text-[#047857] border border-[#D1FAE5]'
                  : 'bg-[#EEF2FF] text-[#4338CA] border border-[#E0E7FF]'
              }`}
            >
              {impactAmount >= 0 ? '+' : ''}
              {formatMoney(impactAmount, currency)}
            </span>
          </div>

          <div className="flex sm:block items-center justify-between sm:text-right">
            <span className="text-xs text-[#6B7280] block">New Updated Total</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#111827]">
              {formatMoney(updatedTotal, currency)}
            </span>
          </div>
        </div>

        {(impactDays !== 0 || oldDueFormatted) && (
          <div className="pt-3 border-t border-[#EFEFED] flex items-center justify-between text-xs text-[#4B5563]">
            <span className="inline-flex items-center gap-1.5 text-[#6B7280]">
              <Calendar className="w-3.5 h-3.5" />
              Timeline Impact
            </span>
            <span className="font-mono font-medium text-[#111827]">
              {oldDueFormatted && newDueFormatted
                ? `${oldDueFormatted} → ${newDueFormatted}`
                : 'Schedule adjustment'}{' '}
              {impactDays !== 0 && (
                <span className="text-[#4338CA]">
                  ({impactDays > 0 ? `+${impactDays}` : impactDays} days)
                </span>
              )}
            </span>
          </div>
        )}
      </div>

      {/* Card 2: Required Changes */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-lg bg-[#EEF2FF] text-[#4338CA] font-mono text-xs font-semibold">
              {changeRequest.change_number || 'CR'}
            </span>
            {changeRequest.reason && (
              <span className="px-2 py-0.5 rounded-lg bg-[#F3F4F6] text-[#4B5563] text-xs font-medium">
                {changeRequest.reason}
              </span>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-lg font-bold text-[#111827]">{changeRequest.title}</h2>
          <p className="text-sm text-[#4B5563] mt-2 whitespace-pre-line leading-relaxed">
            {changeRequest.description}
          </p>
        </div>

        {scopeItems.length > 0 && (
          <div className="pt-3 border-t border-[#EFEFED] space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">
              Required Changes Breakdown
            </p>
            <div className="divide-y divide-[#EFEFED]">
              {scopeItems.map((item, idx) => (
                <div key={idx} className="py-2 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase ${
                        item.type === 'removed'
                          ? 'bg-[#FFF1F2] text-[#BE123C]'
                          : item.type === 'modified'
                          ? 'bg-[#FFFBEB] text-[#B45309]'
                          : 'bg-[#ECFDF5] text-[#047857]'
                      }`}
                    >
                      {item.type}
                    </span>
                    <span className="text-[#111827] font-medium">{item.title}</span>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-[#111827] shrink-0">
                    {Number(item.cost_delta) >= 0 ? '+' : ''}
                    {formatMoney(Number(item.cost_delta || 0), currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {attachments.length > 0 && (
          <div className="pt-3 border-t border-[#EFEFED] space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">
              Reference Attachments
            </p>
            <div className="flex flex-wrap gap-2">
              {attachments.map((doc) =>
                doc.signed_url ? (
                  <a
                    key={doc.id}
                    href={doc.signed_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] text-xs font-medium text-[#111827] hover:border-[#4F46E5]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#4F46E5]" />
                    {doc.title}
                  </a>
                ) : (
                  <span
                    key={doc.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] text-xs text-[#6B7280]"
                  >
                    {doc.title}
                  </span>
                )
              )}
            </div>
          </div>
        )}
      </div>

      {/* Card 3: Client Decision Card */}
      <div
        id="client-decision-card"
        className="bg-white border border-[#E5E7EB] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4 scroll-mt-4"
      >
        {status === 'submitted' ? (
          <>
            <div>
              <h3 className="text-base font-bold text-[#111827]">Your Decision</h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Approve this change, decline with feedback, or leave a note for clarification.
              </p>
            </div>

            {errorBanner && (
              <div className="p-3 rounded-xl bg-[#FFF1F2] border border-[#FFE4E6] text-xs text-[#BE123C] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorBanner}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label>Note / Comment</Label>
              <Textarea
                rows={3}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add a note, question, or adjustment request..."
                className="text-base sm:text-sm"
              />
            </div>

            {/* 3 Clear Client Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <Button
                type="button"
                variant="success"
                className="min-h-[44px] !bg-[#4F46E5] !text-white hover:!bg-[#4338CA]"
                disabled={busyAction !== null}
                onClick={() => {
                  setErrorBanner(null);
                  setShowApproveDrawer((v) => !v);
                }}
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve Change
              </Button>

              <Button
                type="button"
                variant="danger"
                className="min-h-[44px]"
                disabled={busyAction !== null}
                onClick={handleDecline}
              >
                <XCircle className="w-4 h-4" />
                {busyAction === 'decline' ? 'Declining...' : 'Decline'}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="min-h-[44px]"
                disabled={busyAction !== null}
                onClick={handleAddNote}
              >
                <MessageSquare className="w-4 h-4" />
                {busyAction === 'note' ? 'Saving...' : 'Add a Note'}
              </Button>
            </div>

            {/* Inline Approve Confirmation Drawer */}
            {showApproveDrawer && (
              <form
                onSubmit={handleApprove}
                className="mt-3 p-4 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] space-y-3"
              >
                <p className="text-xs font-semibold text-[#111827]">
                  Confirm Change Order Approval
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Full Name *</Label>
                    <Input
                      required
                      value={signerName}
                      onChange={(e) => {
                        setSignerName(e.target.value);
                        setNoteAuthorName(e.target.value);
                      }}
                      placeholder="Elena Vance"
                    />
                  </div>
                  <div>
                    <Label>Email Address *</Label>
                    <Input
                      type="email"
                      required
                      value={signerEmail}
                      onChange={(e) => setSignerEmail(e.target.value)}
                      placeholder="elena@company.com"
                    />
                  </div>
                </div>
                <div>
                  <Label>Typed Signature (optional)</Label>
                  <Input
                    value={signatureText}
                    onChange={(e) => setSignatureText(e.target.value)}
                    placeholder="Type your name as signature"
                    className="italic"
                  />
                </div>
                <label className="flex items-start gap-2.5 text-xs text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 accent-[#4F46E5]"
                  />
                  <span>
                    I approve adding this change and updating the project total by{' '}
                    <strong className="font-mono">
                      {impactAmount >= 0 ? '+' : ''}
                      {formatMoney(impactAmount, currency)}
                    </strong>{' '}
                    to <strong className="font-mono">{formatMoney(updatedTotal, currency)}</strong>.
                  </span>
                </label>
                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowApproveDrawer(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="!bg-[#047857] !text-white hover:!bg-[#065F46]"
                    disabled={busyAction !== null}
                  >
                    {busyAction === 'approve' ? 'Recording Approval...' : 'Confirm & Sign Approval'}
                  </Button>
                </div>
              </form>
            )}
          </>
        ) : status === 'approved' || status === 'billed' ? (
          <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#D1FAE5] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#047857] font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Approved & Signed</span>
              </div>
              <Link href={`/change-order/${token}/print`}>
                <Button size="sm" variant="outline">
                  <Printer className="w-3.5 h-3.5" />
                  Print / Save PDF
                </Button>
              </Link>
            </div>
            <p className="text-xs text-[#065F46]">
              Signed by <strong>{approvedInfo.signerName || 'Client'}</strong>
              {approvedInfo.approvedAt &&
                ` on ${new Date(approvedInfo.approvedAt).toLocaleString()}`}
            </p>
            {approvedInfo.sha256 && (
              <p className="text-[11px] font-mono text-[#047857]/80 break-all">
                SHA-256: {approvedInfo.sha256}
              </p>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#FFF1F2] border border-[#FFE4E6] space-y-1.5">
            <div className="flex items-center gap-2 text-[#BE123C] font-bold text-sm">
              <XCircle className="w-5 h-5" />
              <span>Declined</span>
            </div>
            {decisionNote && <p className="text-xs text-[#9F1239]">{decisionNote}</p>}
          </div>
        )}
      </div>

      {/* Notes Thread Strip */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#4F46E5]" />
          <h3 className="text-sm font-bold text-[#111827]">Notes & Discussion</h3>
        </div>
        {notes.length === 0 ? (
          <p className="text-xs text-[#6B7280]">
            No notes yet. Use &ldquo;Add a Note&rdquo; above if you have questions before deciding.
          </p>
        ) : (
          <div className="space-y-2.5">
            {notes.map((n) => (
              <div
                key={n.id}
                className={`p-3 rounded-xl border text-xs ${
                  n.author_role === 'client'
                    ? 'bg-[#EEF2FF]/60 border-[#E0E7FF]'
                    : 'bg-[#F9FAFB] border-[#E5E7EB]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-[#111827]">
                    {n.author_role === 'client' ? n.author_name || 'Client' : brandName}
                  </span>
                  <span className="font-mono text-[11px] text-[#6B7280]">
                    {formatRelative(n.created_at)}
                  </span>
                </div>
                <p className="text-[#374151] whitespace-pre-line leading-relaxed">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111827] py-5 pb-28 lg:py-8 lg:pb-10 px-3.5 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Minimal Branded Top Header */}
        <header className="bg-white border border-[#E5E7EB] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4338CA] font-bold text-sm flex items-center justify-center shrink-0">
              {brandInitials}
            </div>
            <div>
              <p className="text-sm font-bold text-[#111827]">{brandName}</p>
              <p className="text-xs text-[#6B7280]">
                {client?.company_name || 'Client'} · {project?.name || 'Project'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#D1FAE5] text-[#047857] text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified Client Review Link
            </span>
            <StatusBadge status={status} />
          </div>
        </header>

        {/* Mobile < lg Tab Toggle */}
        <div className="lg:hidden sticky top-2 z-30 flex items-center gap-1.5 bg-white/95 backdrop-blur-md border border-[#E5E7EB] p-1 rounded-xl shadow-xs">
          <button
            type="button"
            onClick={() => setMobileTab('changes')}
            className={`flex-1 min-h-[44px] py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mobileTab === 'changes'
                ? 'bg-[#4F46E5] text-white'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            Changes & Action
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('contract')}
            className={`flex-1 min-h-[44px] py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mobileTab === 'contract'
                ? 'bg-[#4F46E5] text-white'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            Previous Contract
          </button>
        </div>

        {/* Desktop 2-Column Split / Mobile Tabbed */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
          <div className={mobileTab === 'contract' ? 'block' : 'hidden lg:block'}>
            {LeftContractColumn}
          </div>
          <div className={mobileTab === 'changes' ? 'block' : 'hidden lg:block'}>
            {RightChangesColumn}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Quick-Action Bar */}
      {status === 'submitted' && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] px-3.5 py-2.5 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
          <div className="max-w-lg mx-auto grid grid-cols-3 gap-2">
            <Button
              type="button"
              size="sm"
              className="min-h-[44px] !bg-[#4F46E5] !text-white"
              onClick={() => jumpToDecision(true)}
            >
              <CheckCircle2 className="w-4 h-4" />
              Approve
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              className="min-h-[44px]"
              onClick={() => jumpToDecision(false)}
            >
              <XCircle className="w-4 h-4" />
              Decline
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-[44px]"
              onClick={() => jumpToDecision(false)}
            >
              <MessageSquare className="w-4 h-4" />
              Note
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

