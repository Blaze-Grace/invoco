import { z } from 'zod';

export const currencySchema = z.string().trim().toUpperCase().length(3, 'Currency must be a 3-letter ISO code');

export const workspaceUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  brand_name: z.string().trim().min(2).max(120),
  default_currency: currencySchema,
  tax_label: z.string().trim().min(1).max(30),
  default_tax_rate: z.coerce.number().min(0).max(100),
  gst_number: z.string().trim().max(50).optional().nullable(),
  invoice_prefix: z.string().trim().min(1).max(15),
  next_invoice_number: z.coerce.number().int().min(1),
  discord_webhook_url: z
    .string()
    .trim()
    .url('Invalid Discord webhook URL')
    .or(z.literal(''))
    .optional()
    .nullable(),
  bank_details_json: z
    .object({
      bank_name: z.string().optional(),
      account_name: z.string().optional(),
      account_number: z.string().optional(),
      routing_number: z.string().optional(),
      ifsc_code: z.string().optional(),
      swift_code: z.string().optional(),
    })
    .optional(),
  payment_methods_json: z
    .object({
      upi: z.string().optional(),
      paypal: z.string().optional(),
      wise: z.string().optional(),
      stripe: z.string().optional(),
      bank_transfer: z.string().optional(),
    })
    .optional(),
  reminder_templates_json: z.record(z.string(), z.string()).optional(),
});

export type WorkspaceUpdateInput = z.infer<typeof workspaceUpdateSchema>;

