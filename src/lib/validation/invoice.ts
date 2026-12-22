import { z } from 'zod';
import { currencySchema } from './workspace';

export const lineItemSchema = z.object({
  title: z.string().trim().min(1, 'Item title is required').max(200),
  description: z.string().trim().max(1000).optional().nullable(),
  quantity: z.coerce.number().min(0),
  unit_price: z.coerce.number().min(0),
  tax_applicable: z.boolean().default(true),
  sort_order: z.coerce.number().int().min(0).default(0),
});

export const invoiceCreateSchema = z.object({
  client_id: z.string().uuid('Client is required'),
  project_id: z.string().uuid().optional().nullable(),
  milestone_id: z.string().uuid().optional().nullable(),
  invoice_number: z.string().trim().min(1).max(40).optional(),
  currency: currencySchema.default('USD'),
  fx_rate_to_base: z.coerce.number().positive().optional(),
  issue_date: z.string().min(1),
  due_date: z.string().min(1),
  discount_type: z.enum(['percentage', 'fixed']).optional().nullable(),
  discount_value: z.coerce.number().min(0).default(0),
  tax_label: z.string().trim().min(1).max(30).default('Tax'),
  tax_rate: z.coerce.number().min(0).max(100).default(0),
  notes: z.string().trim().max(2000).optional().nullable(),
  terms: z.string().trim().max(2000).optional().nullable(),
  line_items: z.array(lineItemSchema).min(1, 'At least one line item is required'),
});

export const invoiceStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['draft', 'sent', 'viewed', 'partially_paid', 'paid', 'overdue', 'void']),
});

export const paymentRecordSchema = z.object({
  invoice_id: z.string().uuid(),
  amount: z.coerce.number().positive('Payment amount must be greater than 0'),
  currency: currencySchema.default('USD'),
  method: z.enum(['upi', 'bank_transfer', 'paypal', 'wise', 'stripe', 'crypto', 'cash', 'other']),
  reference_number: z.string().trim().max(120).optional().nullable(),
  proof_document_id: z.string().uuid().optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  auto_verify: z.boolean().default(false),
});

export const paymentVerifySchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['verified', 'rejected']),
  notes: z.string().trim().max(1000).optional().nullable(),
});

