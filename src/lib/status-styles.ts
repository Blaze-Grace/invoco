export type StatusTone = 'neutral' | 'info' | 'active' | 'success' | 'warning' | 'danger';

export interface StatusStyle {
  label: string;
  tone: StatusTone;
  pillClass: string;
  dotClass: string;
}

const TONE_CLASSES: Record<StatusTone, { pillClass: string; dotClass: string }> = {
  neutral: {
    pillClass: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
    dotClass: 'bg-[#6B7280]',
  },
  info: {
    pillClass: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
    dotClass: 'bg-[#2563EB]',
  },
  active: {
    pillClass: 'bg-[#EEF2FF] text-[#4338CA] border-[#E0E7FF]',
    dotClass: 'bg-[#4F46E5]',
  },
  success: {
    pillClass: 'bg-[#ECFDF5] text-[#047857] border-[#D1FAE5]',
    dotClass: 'bg-[#10B981]',
  },
  warning: {
    pillClass: 'bg-[#FFFBEB] text-[#B45309] border-[#FEF3C7]',
    dotClass: 'bg-[#F59E0B]',
  },
  danger: {
    pillClass: 'bg-[#FFF1F2] text-[#BE123C] border-[#FFE4E6]',
    dotClass: 'bg-[#F43F5E]',
  },
};

const STATUS_TONE_MAP: Record<string, { tone: StatusTone; label?: string }> = {
  active: { tone: 'success', label: 'Active' },
  lead: { tone: 'info', label: 'Lead' },
  onboarding: { tone: 'info', label: 'Onboarding' },
  paused: { tone: 'warning', label: 'Paused' },
  archived: { tone: 'neutral', label: 'Archived' },

  planning: { tone: 'neutral', label: 'Planning' },
  draft: { tone: 'neutral', label: 'Draft' },
  in_review: { tone: 'active', label: 'In Review' },
  completed: { tone: 'success', label: 'Completed' },
  on_hold: { tone: 'warning', label: 'On Hold' },
  cancelled: { tone: 'danger', label: 'Cancelled' },

  pending: { tone: 'active', label: 'Pending' },
  in_progress: { tone: 'info', label: 'In Progress' },
  ready_for_review: { tone: 'active', label: 'Ready for Review' },
  submitted: { tone: 'info', label: 'Pending Approval' },
  revision_requested: { tone: 'warning', label: 'Revision Requested' },
  approved: { tone: 'success', label: 'Approved' },
  billed: { tone: 'success', label: 'Billed' },
  invoiced: { tone: 'success', label: 'Invoiced' },

  sent: { tone: 'info', label: 'Sent' },
  signed: { tone: 'success', label: 'Signed' },
  superseded: { tone: 'neutral', label: 'Superseded' },
  void: { tone: 'danger', label: 'Void' },

  pending_approval: { tone: 'active', label: 'Pending Approval' },
  rejected: { tone: 'danger', label: 'Rejected' },
  changes_requested: { tone: 'warning', label: 'Changes Requested' },

  viewed: { tone: 'active', label: 'Viewed' },
  partially_paid: { tone: 'warning', label: 'Partially Paid' },
  paid: { tone: 'success', label: 'Paid' },
  overdue: { tone: 'danger', label: 'Overdue' },

  pending_verification: { tone: 'warning', label: 'Pending Verification' },
  verified: { tone: 'success', label: 'Verified' },
  refunded: { tone: 'neutral', label: 'Refunded' },
};

export function getStatusStyle(status: string): StatusStyle {
  const key = status.toLowerCase();
  const entry = STATUS_TONE_MAP[key] ?? { tone: 'neutral' as StatusTone };
  const classes = TONE_CLASSES[entry.tone];
  const label =
    entry.label ??
    key
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

  return {
    label,
    tone: entry.tone,
    pillClass: classes.pillClass,
    dotClass: classes.dotClass,
  };
}
