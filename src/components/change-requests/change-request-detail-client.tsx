'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Link2,
  Send,
  FileText,
  CheckCircle2,
  XCircle,
  MessageSquare,
} from 'lucide-react';
import {
  sendChangeRequestLinkAction,
  replyChangeRequestNoteAction,
  decideChangeRequestAction,
  type ChangeRequestNote,
} from '@/actions/changeRequests';
import { formatMoney } from '@/lib/money';
import { sanitizeMarkdownToSafeLines } from '@/lib/sanitize';
import { PageHeader } from '@/components/ui/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { ShareChangeRequestModal } from './share-link-modal';

export function ChangeRequestDetailClient({
  changeRequest,
  project,
  client,
  previousContract,
  workspace,
}: {
  changeRequest: any;
  project: any;
  client: any;
  previousContract: any;
  workspace: any;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [generatingLink, setGeneratingLink] = useState(false);
  const [shareState, setShareState] = useState<{
    open: boolean;
    sharePath: string;
    changeNumber?: string | null;
  }>({ open: false, sharePath: '' });

  const [replyText, setReplyText] = useState('');
  const [postingReply, setPostingReply] = useState(false);
  const [notes, setNotes] = useState<ChangeRequestNote[]>(
    Array.isArray(changeRequest.client_notes) ? changeRequest.client_notes : []
  );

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
  const safeContractLines = sanitizeMarkdownToSafeLines(previousContract?.scope_markdown);

  async function handleGenerateLink() {
    setGeneratingLink(true);
    const res = await sendChangeRequestLinkAction(changeRequest.id);
    setGeneratingLink(false);
    if (!res.ok || !res.sharePath) {
      toast({ title: 'Could not generate link', description: res.error, tone: 'error' });
      return;
    }
    setShareState({
      open: true,
      sharePath: res.sharePath,
      changeNumber: res.changeNumber,
    });
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim()) return;
    setPostingReply(true);
    const res = await replyChangeRequestNoteAction({
      id: changeRequest.id,
      body: replyText.trim(),
    });
    setPostingReply(false);
    if (!res.ok || !res.note) {
      toast({ title: 'Reply failed', description: res.error, tone: 'error' });
      return;
    }
    setNotes((prev) => [...prev, res.note!]);
    setReplyText('');
    toast({ title: 'Reply added to thread', tone: 'success' });
  }

  async function handleOwnerDecision(status: 'approved' | 'rejected') {
    const res = await decideChangeRequestAction({ id: changeRequest.id, status });
    if (!res.ok) {
      toast({ title: 'Action failed', description: res.error, tone: 'error' });
      return;
    }
    toast({ title: `Change request ${status}`, tone: 'success' });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/change-requests">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Change Requests
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          {['draft', 'submitted', 'rejected'].includes(changeRequest.status) && (
            <Button
              size="sm"
              variant="primary"
              disabled={generatingLink}
              onClick={handleGenerateLink}
            >
              <Link2 className="w-3.5 h-3.5" />
              {generatingLink
                ? 'Generating...'
                : changeRequest.sent_at
                ? 'Regenerate Client Link'
                : 'Send to Client'}
            </Button>
          )}
          {changeRequest.status === 'submitted' && (
            <>
              <Button size="sm" variant="success" onClick={() => handleOwnerDecision('approved')}>
                Mark Approved
              </Button>
              <Button size="sm" variant="danger" onClick={() => handleOwnerDecision('rejected')}>
                Mark Declined
              </Button>
            </>
          )}
        </div>
      </div>

      <PageHeader
        eyebrow={`${changeRequest.change_number || 'Change Request'} · ${
          changeRequest.reason || 'Scope Addition'
        }`}
        title={changeRequest.title}
        subtitle={`${project?.name || 'Project'} · ${client?.company_name || 'Client'}`}
        actions={<StatusBadge status={changeRequest.status} />}
      />

      {/* Decision Banner if finalized */}
      {changeRequest.status === 'approved' && (
        <GlassCard className="p-4 !bg-[#ECFDF5] !border-[#D1FAE5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-[#047857]">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Approved by {changeRequest.signed_by_name || changeRequest.approved_by || 'Client'}
              </p>
              {changeRequest.content_sha256 && (
                <p className="text-xs font-mono opacity-80">
                  SHA-256: {changeRequest.content_sha256.slice(0, 24)}...
                </p>
              )}
            </div>
          </div>
        </GlassCard>
      )}

      {changeRequest.status === 'rejected' && (
        <GlassCard className="p-4 !bg-[#FFF1F2] !border-[#FFE4E6] flex items-start gap-2.5 text-sm text-[#BE123C]">
          <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Declined by Client</p>
            {changeRequest.client_decision_note && (
              <p className="text-xs mt-1">{changeRequest.client_decision_note}</p>
            )}
          </div>
        </GlassCard>
      )}

      {/* Commercial Impact Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Previous Total
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827] mt-1">
            {formatMoney(baselineTotal, currency)}
          </p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            {impactAmount >= 0 ? 'Amount Added' : 'Amount Reduced'}
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#047857] mt-1">
            {impactAmount >= 0 ? '+' : ''}
            {formatMoney(impactAmount, currency)}
          </p>
          {Number(changeRequest.impact_days || 0) !== 0 && (
            <p className="text-xs font-mono text-[#6B7280] mt-1">
              Timeline: {changeRequest.impact_days > 0 ? `+${changeRequest.impact_days}` : changeRequest.impact_days} days
            </p>
          )}
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            New Updated Total
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#111827] mt-1">
            {formatMoney(updatedTotal, currency)}
          </p>
        </GlassCard>
      </div>

      {/* Main 2-column Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Required Changes & Scope Breakdown */}
        <GlassCard className="p-6 space-y-4">
          <h2 className="text-base font-bold text-[#111827]">Required Changes</h2>
          <p className="text-sm text-[#4B5563] whitespace-pre-line leading-relaxed">
            {changeRequest.description}
          </p>

          {scopeItems.length > 0 && (
            <div className="pt-3 border-t border-[#EFEFED] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Itemized Scope Breakdown
              </p>
              <div className="divide-y divide-[#EFEFED]">
                {scopeItems.map((item, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase bg-[#F3F4F6] text-[#4B5563]">
                        {item.type}
                      </span>
                      <span className="text-[#111827] truncate">{item.title}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#111827] shrink-0">
                      {Number(item.cost_delta) >= 0 ? '+' : ''}
                      {formatMoney(Number(item.cost_delta || 0), currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </GlassCard>

        {/* Previous Contract Snapshot */}
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#4F46E5]" />
              <h2 className="text-base font-bold text-[#111827]">Previous Contract</h2>
            </div>
            {previousContract && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF2FF] text-[#4338CA]">
                v{previousContract.version || 1}
              </span>
            )}
          </div>

          {previousContract ? (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] text-xs space-y-1">
                <p className="font-semibold text-[#111827]">{previousContract.title}</p>
                <p className="text-[#6B7280]">
                  Original Value:{' '}
                  <span className="font-mono font-semibold text-[#111827]">
                    {formatMoney(Number(previousContract.total_value || 0), previousContract.currency || currency)}
                  </span>
                  {previousContract.signed_by_name && ` · Signed by ${previousContract.signed_by_name}`}
                </p>
              </div>
              <div className="max-h-60 overflow-y-auto text-xs text-[#4B5563] space-y-1.5 leading-relaxed pr-1">
                {safeContractLines.map((line, i) => (
                  <p key={i}>{line || '\u00A0'}</p>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#6B7280]">
              No formal agreement was attached; client sees the original project baseline ({formatMoney(baselineTotal, currency)}).
            </p>
          )}
        </GlassCard>
      </div>

      {/* Notes & Feedback Thread */}
      <GlassCard className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#4F46E5]" />
          <h2 className="text-base font-bold text-[#111827]">Notes & Feedback</h2>
        </div>

        {notes.length === 0 ? (
          <p className="text-xs text-[#6B7280]">
            No notes yet. Client notes and your replies will appear here chronologically.
          </p>
        ) : (
          <div className="space-y-3">
            {notes.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-xl border text-sm ${
                  n.author_role === 'client'
                    ? 'bg-[#EEF2FF]/60 border-[#E0E7FF]'
                    : 'bg-[#F9FAFB] border-[#E5E7EB]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1">
                  <span className="font-semibold text-[#111827]">
                    {n.author_name}{' '}
                    <span className="font-normal text-[#6B7280]">
                      ({n.author_role === 'client' ? 'Client' : workspace?.brand_name || 'Owner'})
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-[#6B7280]">
                    {new Date(n.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-[#374151] whitespace-pre-line text-xs leading-relaxed">
                  {n.body}
                </p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleReply} className="pt-3 border-t border-[#EFEFED] space-y-3">
          <Textarea
            rows={2}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a reply or clarification visible on the client review link..."
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" variant="primary" disabled={postingReply || !replyText.trim()}>
              <Send className="w-3.5 h-3.5" />
              {postingReply ? 'Sending...' : 'Reply to Thread'}
            </Button>
          </div>
        </form>
      </GlassCard>

      <ShareChangeRequestModal
        open={shareState.open}
        onClose={() => setShareState({ open: false, sharePath: '' })}
        sharePath={shareState.sharePath}
        changeNumber={shareState.changeNumber || changeRequest.change_number}
        title={changeRequest.title}
        clientName={client?.contact_name}
        clientEmail={client?.contact_email}
        clientPhone={client?.phone}
        impactAmount={impactAmount}
        currency={currency}
      />
    </div>
  );
}

