import { z } from 'zod';
import { currencySchema } from './workspace';

export const clientCreateSchema = z.object({
  company_name: z.string().trim().min(2, 'Company name is required').max(160),
  contact_name: z.string().trim().min(2, 'Contact name is required').max(120),
  contact_email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().max(40).optional().nullable(),
  country: z.string().trim().min(2).max(60).default('US'),
  preferred_currency: currencySchema.default('USD'),
  tax_number: z.string().trim().max(60).optional().nullable(),
  status: z.enum(['lead', 'onboarding', 'active', 'paused', 'archived']).default('active'),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const clientUpdateSchema = clientCreateSchema.partial().extend({
  id: z.string().uuid(),
});

export type ClientCreateInput = z.infer<typeof clientCreateSchema>;
export type ClientUpdateInput = z.infer<typeof clientUpdateSchema>;

