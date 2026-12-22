import { z } from 'zod';
import { currencySchema } from './workspace';

export const projectCreateSchema = z.object({
  client_id: z.string().uuid('Valid client is required'),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(3000).optional().nullable(),
  service_type: z.string().trim().min(1).max(80).default('discord_studio'),
  billing_model: z.enum(['fixed', 'milestone', 'retainer', 'hourly']).default('milestone'),
  budget: z.coerce.number().min(0).default(0),
  currency: currencySchema.default('USD'),
  status: z.enum(['planning', 'active', 'in_review', 'completed', 'on_hold', 'cancelled']).default('active'),
  start_date: z.string().optional().nullable(),
  target_end_date: z.string().optional().nullable(),
});

export const milestoneCreateSchema = z.object({
  project_id: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional().nullable(),
  amount: z.coerce.number().min(0),
  currency: currencySchema.default('USD'),
  due_date: z.string().optional().nullable(),
  sort_order: z.coerce.number().int().min(0).default(0),
});

export const milestoneStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['pending', 'in_progress', 'ready_for_review', 'approved', 'billed']),
});

export const agreementCreateSchema = z.object({
  project_id: z.string().uuid(),
  client_id: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  scope_markdown: z.string().trim().min(5),
  terms_markdown: z.string().trim().default(''),
  total_value: z.coerce.number().min(0),
  currency: currencySchema.default('USD'),
});

export const agreementSignSchema = z.object({
  id: z.string().uuid(),
  signed_by_name: z.string().trim().min(2).max(120),
  signed_by_email: z.string().trim().email(),
});

export const changeRequestScopeItemSchema = z.object({
  type: z.enum(['added', 'modified', 'removed']).default('added'),
  title: z.string().trim().min(1).max(200),
  cost_delta: z.coerce.number().default(0),
});

export const changeRequestCreateSchema = z.object({
  project_id: z.string().uuid(),
  client_id: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(3000),
  reason: z.string().trim().max(80).default('Scope Addition'),
  agreement_id: z.string().uuid().optional().nullable(),
  scope_items: z.array(changeRequestScopeItemSchema).default([]),
  impact_amount: z.coerce.number(),
  impact_days: z.coerce.number().int().default(0),
  currency: currencySchema.default('USD'),
  requested_by: z.string().trim().default('owner'),
});

export const changeRequestDecisionSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['submitted', 'approved', 'rejected', 'billed']),
  approved_by: z.string().trim().optional(),
});

export const changeRequestOwnerNoteSchema = z.object({
  id: z.string().uuid(),
  body: z.string().trim().min(1, 'Note cannot be empty').max(2000),
});

export const changeRequestClientNoteSchema = z.object({
  token: z.string().trim().min(8),
  author_name: z.string().trim().max(120).optional().default('Client'),
  author_email: z.string().trim().email().or(z.literal('')).optional().default(''),
  body: z.string().trim().min(1, 'Please enter a note').max(2000),
});

export const changeRequestClientDeclineSchema = z.object({
  token: z.string().trim().min(8),
  author_name: z.string().trim().max(120).optional().default('Client'),
  author_email: z.string().trim().email().or(z.literal('')).optional().default(''),
  note: z.string().trim().min(3, 'Please share a brief reason for declining').max(2000),
});

export const changeRequestClientApproveSchema = z.object({
  token: z.string().trim().min(8),
  signed_by_name: z.string().trim().min(2, 'Full name is required').max(120),
  signed_by_email: z.string().trim().email('Valid email is required'),
  signature_text: z.string().trim().max(120).optional().default(''),
  note: z.string().trim().max(2000).optional().default(''),
  consent: z.literal(true, {
    message: 'You must confirm approval of the scope and total update',
  }),
});

export const approvalCreateSchema = z.object({
  project_id: z.string().uuid(),
  client_id: z.string().uuid(),
  milestone_id: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(2).max(160),
  deliverable_url: z.string().trim().url().or(z.literal('')).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const approvalReviewSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['approved', 'changes_requested']),
  reviewed_by: z.string().trim().min(2),
  feedback: z.string().trim().max(2000).optional().nullable(),
});

