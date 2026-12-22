import { z } from 'zod';

export const documentUploadMetaSchema = z.object({
  title: z.string().trim().min(2).max(160),
  project_id: z.string().uuid().optional().nullable(),
  client_id: z.string().uuid().optional().nullable(),
  invoice_id: z.string().uuid().optional().nullable(),
  category: z.enum(['contract', 'deliverable', 'payment_proof', 'receipt', 'brief', 'other']).default('other'),
  visible_in_portal: z.boolean().default(false),
});

export const portalApprovalActionSchema = z.object({
  token: z.string().trim().min(8),
  approval_id: z.string().uuid(),
  decision: z.enum(['approved', 'changes_requested']),
  reviewer_name: z.string().trim().min(2).max(120),
  feedback: z.string().trim().max(2000).optional().nullable(),
});

export const portalAgreementSignSchema = z.object({
  token: z.string().trim().min(8),
  agreement_id: z.string().uuid(),
  signed_by_name: z.string().trim().min(2).max(120),
  signed_by_email: z.string().trim().email(),
});

export const portalChangeRequestSchema = z.object({
  token: z.string().trim().min(8),
  project_id: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(3000),
});

export const portalPaymentProofSchema = z.object({
  token: z.string().trim().min(8),
  invoice_id: z.string().uuid(),
  amount: z.coerce.number().positive(),
  method: z.enum(['upi', 'bank_transfer', 'paypal', 'wise', 'stripe', 'crypto', 'cash', 'other']),
  reference_number: z.string().trim().min(2).max(120),
  notes: z.string().trim().max(1000).optional().nullable(),
});

