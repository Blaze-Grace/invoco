'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  XCircle,
  Clock,
  MessageSquare,
  ChevronRight,
  FilePenLine,
} from 'lucide-react';
import { formatMoney } from '@/lib/money';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';

type FilterTab = 'all' | 'responded' | 'approved' | 'rejected' | 'submitted';

function formatRelative(iso?: string | null): string {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function ChangeRequestTracker({
  changeRequests,
  clients,
  projects,
}: {
  changeRequests: any[];
  clients: any[];
  projects: any[];
}) {
  const [filter, setFilter] = useState<FilterTab>('all');

  const enriched = useMemo(() => {
    return changeRequests.map((cr) => {
      const client = clients.find((c) => c.id === cr.client_id);
      const project = projects.find((p) => p.id === cr.project_id);
      const notes = Array.isArray(cr.client_notes) ? cr.client_notes : [];
      const clientNotes = notes.filter((n: any) => n.author_role === 'client');
      const latestClientNote =
        clientNotes.length > 0 ? clientNotes[clientNotes.length - 1] : null;
      const hasClientResponse =
        cr.status === 'approved' ||
        cr.status === 'rejected' ||
        Boolean(cr.client_decision_note) ||
        clientNotes.length > 0;

      return {
        ...cr,
        clientName: client?.company_name || 'Client',
        contactName: client?.contact_name || '',
        projectName: project?.name || 'Project',
        clientNotesCount: clientNotes.length,
        latestClientNote,
        hasClientResponse,
      };
    });
  }, [changeRequests, clients, projects]);

  const counts = useMemo(
    () => ({
      approved: enriched.filter((c) => c.status === 'approved').length,
      rejected: enriched.filter((c) => c.status === 'rejected').length,
      pending: enriched.filter((c) => c.status === 'submitted').length,
      withNotes: enriched.filter((c) => c.clientNotesCount > 0).length,
    }),
    [enriched]
  );

  const visible = useMemo(() => {
    if (filter === 'all') return enriched;
    if (filter === 'responded') return enriched.filter((c) => c.hasClientResponse);
    return enriched.filter((c) => c.status === filter);
  }, [enriched, filter]);

  return (
    <GlassCard className="p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#D8CEFF] text-[#111827] flex items-center justify-center shrink-0">
            <FilePenLine className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              Client Change Request Updates
            </h2>
            <p className="text-xs text-[#6B7280]">
              Track client approvals, declines, and notes in real time
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#047857] border border-[#D1FAE5]">
            <CheckCircle2 className="w-3 h-3" />
            {counts.approved} Approved
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FFF1F2] text-[#BE123C] border border-[#FFE4E6]">
            <XCircle className="w-3 h-3" />
            {counts.rejected} Declined
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#EEF2FF] text-[#4338CA] border border-[#E0E7FF]">
            <Clock className="w-3 h-3" />
            {counts.pending} Pending
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FFFBEB] text-[#B45309] border border-[#FEF3C7]">
            <MessageSquare className="w-3 h-3" />
            {counts.withNotes} Notes
          </span>
          <Link href="/change-requests">
            <Button size="sm" variant="primary">
              Manage All
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#EFEFED] pb-3">
        {(
          [
            { key: 'all', label: `All (${enriched.length})` },
            { key: 'responded', label: 'Client Responded' },
            { key: 'submitted', label: `Awaiting Client (${counts.pending})` },
            { key: 'approved', label: `Approved (${counts.approved})` },
            { key: 'rejected', label: `Declined (${counts.rejected})` },
          ] as { key: FilterTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              filter === tab.key
                ? 'bg-[#C4F468] text-[#111827] font-semibold'
                : 'bg-[#F7F8FA] text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <div className="py-6 text-center text-xs text-[#6B7280]">
          No change requests match this filter yet.
        </div>
      ) : (
        <div className="divide-y divide-[#EFEFED]">
          {visible.slice(0, 6).map((cr) => {
            const amt = Number(cr.impact_amount || 0);
            const notePreview =
              cr.status === 'rejected' && cr.client_decision_note
                ? cr.client_decision_note
                : cr.latestClientNote?.body || null;

            return (
              <Link
                key={cr.id}
                href={`/change-requests/${cr.id}`}
                className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#F9FAFB] -mx-2 px-2 rounded-xl transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#F3F4F6] text-[#111827]">
                      {cr.change_number || 'CR'}
                    </span>
                    <span className="font-semibold text-sm text-[#111827] truncate">
                      {cr.title}
                    </span>
                    <StatusBadge status={cr.status} />
                  </div>

                  <p className="text-xs text-[#6B7280]">
                    <span className="font-medium text-[#111827]">{cr.clientName}</span> ·{' '}
                    {cr.projectName}
                    {cr.status === 'approved' && cr.signed_by_name && (
                      <span className="text-[#047857] font-medium">
                        {' '}
                        · Signed by {cr.signed_by_name}
                      </span>
                    )}
                  </p>

                  {notePreview && (
                    <div className="inline-flex items-start gap-2 px-3 py-1.5 rounded-xl bg-[#EEF2FF]/70 border border-[#E0E7FF] text-xs text-[#374151] max-w-2xl">
                      <MessageSquare className="w-3.5 h-3.5 text-[#4338CA] shrink-0 mt-0.5" />
                      <span className="line-clamp-2">
                        <strong className="text-[#111827]">
                          {cr.latestClientNote?.author_name || cr.contactName || 'Client'}:
                        </strong>{' '}
                        {notePreview}
                        {cr.latestClientNote?.created_at && (
                          <span className="ml-1.5 font-mono text-[10px] text-[#6B7280]">
                            ({formatRelative(cr.latestClientNote.created_at)})
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                  <div className="text-left md:text-right">
                    <span className="font-mono text-sm font-bold tabular-nums text-[#111827] block">
                      {amt >= 0 ? '+' : ''}
                      {formatMoney(amt, cr.currency)}
                    </span>
                    {cr.clientNotesCount > 0 && (
                      <span className="text-[11px] font-mono text-[#4338CA]">
                        {cr.clientNotesCount} client note{cr.clientNotesCount === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}

