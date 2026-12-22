/**
 * Finite State Machine (FSM) transition guards for InvoCo entities.
 * Prevents invalid status jumps in Server Actions and Portal endpoints.
 */

export type InvoiceStatus = 'draft' | 'sent' | 'viewed' | 'partially_paid' | 'paid' | 'overdue' | 'void';
export type MilestoneStatus = 'pending' | 'in_progress' | 'ready_for_review' | 'approved' | 'billed';
export type AgreementStatus = 'draft' | 'sent' | 'signed' | 'superseded' | 'void';
export type ChangeRequestStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'billed';
export type ApprovalStatus = 'pending' | 'approved' | 'changes_requested';
export type PaymentStatus = 'pending_verification' | 'verified' | 'rejected';

const INVOICE_TRANSITIONS: Record<InvoiceStatus, InvoiceStatus[]> = {
  draft: ['sent', 'void'],
  sent: ['viewed', 'partially_paid', 'paid', 'overdue', 'void'],
  viewed: ['partially_paid', 'paid', 'overdue', 'void'],
  partially_paid: ['paid', 'overdue', 'void'],
  overdue: ['partially_paid', 'paid', 'void'],
  paid: [], // Terminal state
  void: [], // Terminal state
};

const MILESTONE_TRANSITIONS: Record<MilestoneStatus, MilestoneStatus[]> = {
  pending: ['in_progress', 'ready_for_review'],
  in_progress: ['ready_for_review', 'pending'],
  ready_for_review: ['approved', 'in_progress'],
  approved: ['billed'],
  billed: [],
};

const AGREEMENT_TRANSITIONS: Record<AgreementStatus, AgreementStatus[]> = {
  draft: ['sent', 'void'],
  sent: ['signed', 'superseded', 'void'],
  signed: ['superseded'],
  superseded: [],
  void: [],
};

const CHANGE_REQUEST_TRANSITIONS: Record<ChangeRequestStatus, ChangeRequestStatus[]> = {
  draft: ['submitted'],
  submitted: ['approved', 'rejected'],
  approved: ['billed'],
  rejected: ['draft'],
  billed: [],
};

const APPROVAL_TRANSITIONS: Record<ApprovalStatus, ApprovalStatus[]> = {
  pending: ['approved', 'changes_requested'],
  changes_requested: ['pending', 'approved'],
  approved: [],
};

const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  pending_verification: ['verified', 'rejected'],
  verified: [],
  rejected: ['pending_verification'],
};

export function canTransition<T extends string>(
  table: Record<T, T[]>,
  from: T,
  to: T
): boolean {
  if (from === to) return true;
  return table[from]?.includes(to) ?? false;
}

export function assertTransition<T extends string>(
  entityName: string,
  table: Record<T, T[]>,
  from: T,
  to: T
): void {
  if (!canTransition(table, from, to)) {
    throw new Error(`Invalid ${entityName} status transition: "${from}" -> "${to}"`);
  }
}

export const FSM = {
  invoice: INVOICE_TRANSITIONS,
  milestone: MILESTONE_TRANSITIONS,
  agreement: AGREEMENT_TRANSITIONS,
  changeRequest: CHANGE_REQUEST_TRANSITIONS,
  approval: APPROVAL_TRANSITIONS,
  payment: PAYMENT_TRANSITIONS,
};

