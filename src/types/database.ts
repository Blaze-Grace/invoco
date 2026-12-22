// ============================================================================
// INVOCO — Complete Database Type Definitions
// Auto-maps to Supabase PostgreSQL schema (001_invoco_core_schema.sql)
// ============================================================================

// ---------------------------------------------------------------------------
// Enum Types
// ---------------------------------------------------------------------------

export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP' | 'AUD' | 'CAD';

export type ClientStatus = 'lead' | 'onboarding' | 'active' | 'paused' | 'churned';

export type ProposalStatus = 'draft' | 'sent' | 'viewed' | 'accepted' | 'declined';

export type ProjectServiceCategory =
  | 'b2b_growth'
  | 'landing_page_audit'
  | 'ugc_creative'
  | 'web_dev'
  | 'brand_strategy'
  | 'social_media'
  | 'seo'
  | 'custom_retainer';

export type BillingType = 'one_time' | 'retainer' | 'milestone';

export type ProjectStatus =
  | 'planning'
  | 'in_progress'
  | 'in_review'
  | 'completed'
  | 'on_hold'
  | 'cancelled';

export type DeliverableStatus =
  | 'todo'
  | 'in_progress'
  | 'client_review'
  | 'approved'
  | 'revision_requested';

export type BillingUnit = 'flat' | 'hourly' | 'per_asset' | 'monthly' | 'per_word' | 'per_session';

export type InvoiceStatus =
  | 'draft'
  | 'sent'
  | 'viewed'
  | 'partially_paid'
  | 'paid'
  | 'overdue'
  | 'void'
  | 'refunded';

export type RecurringInterval = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export type DiscountType = 'percentage' | 'fixed';

export type PaymentMethod =
  | 'wire_transfer'
  | 'stripe'
  | 'razorpay'
  | 'wise'
  | 'paypal'
  | 'upi'
  | 'crypto'
  | 'manual'
  | 'check';

export type ExpenseCategory =
  | 'software_saas'
  | 'contractors'
  | 'ad_spend'
  | 'hardware'
  | 'travel'
  | 'office'
  | 'professional_services'
  | 'misc';

export type AuditEntityType =
  | 'invoice'
  | 'client'
  | 'project'
  | 'proposal'
  | 'deliverable'
  | 'payment'
  | 'expense';

export type AuditAction =
  | 'created'
  | 'updated'
  | 'deleted'
  | 'sent'
  | 'viewed_by_client'
  | 'payment_recorded'
  | 'deliverable_approved'
  | 'deliverable_revision_requested'
  | 'status_changed'
  | 'converted_to_project'
  | 'invoice_generated';

// ---------------------------------------------------------------------------
// JSON Sub-types
// ---------------------------------------------------------------------------

export interface AddressJSON {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
}

export interface BankDetailsJSON {
  bank_name?: string;
  account_name?: string;
  account_number?: string;
  routing_number?: string;
  swift_code?: string;
  ifsc_code?: string;
  branch?: string;
}

export interface PaymentLinksJSON {
  stripe?: string;
  razorpay?: string;
  wise?: string;
  paypal?: string;
  upi?: string;
  crypto_wallet?: string;
  wire?: string;
  custom_label?: string;
  custom_url?: string;
}

export interface ProposalDeliverable {
  title: string;
  description: string;
  due_days?: number;
}

export interface ProposalPricingItem {
  item: string;
  description?: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface PaymentInstructionsJSON {
  primary_method?: PaymentMethod;
  bank_details?: BankDetailsJSON;
  payment_links?: PaymentLinksJSON;
  notes?: string;
}

// ---------------------------------------------------------------------------
// Table Row Types
// ---------------------------------------------------------------------------

export interface Workspace {
  id: string;
  owner_id: string;
  agency_name: string;
  brand_logo_url: string | null;
  default_currency: CurrencyCode;
  tax_id_label: string;
  tax_id_value: string | null;
  default_tax_rate: number;
  bank_details_json: BankDetailsJSON;
  payment_links_json: PaymentLinksJSON;
  invoice_prefix: string;
  next_invoice_number: number;
  fiscal_year_start: number;
  address_json: AddressJSON;
  website: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  workspace_id: string;
  company_name: string;
  contact_name: string | null;
  contact_email: string | null;
  phone: string | null;
  country: string;
  billing_address_json: AddressJSON;
  preferred_currency: CurrencyCode;
  tax_number: string | null;
  status: ClientStatus;
  portal_access_token: string;
  lifetime_value: number;
  notes: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ProposalAndContract {
  id: string;
  workspace_id: string;
  client_id: string;
  title: string;
  scope_of_work_markdown: string | null;
  deliverables_json: ProposalDeliverable[];
  pricing_breakdown_json: ProposalPricingItem[];
  total_amount: number;
  currency: CurrencyCode;
  status: ProposalStatus;
  valid_until: string | null;
  signed_by_name: string | null;
  signed_at: string | null;
  signature_ip: string | null;
  auto_convert_to_project: boolean;
  auto_generate_deposit_invoice: boolean;
  deposit_percentage: number;
  public_share_hash: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  workspace_id: string;
  client_id: string;
  proposal_id: string | null;
  name: string;
  description: string | null;
  service_category: ProjectServiceCategory;
  billing_type: BillingType;
  budget: number | null;
  currency: CurrencyCode;
  status: ProjectStatus;
  start_date: string | null;
  deadline: string | null;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectDeliverable {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: DeliverableStatus;
  proof_url: string | null;
  proof_type: string | null;
  revision_count: number;
  max_revisions: number;
  due_date: string | null;
  linked_invoice_id: string | null;
  sort_order: number;
  approved_at: string | null;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceCatalogItem {
  id: string;
  workspace_id: string;
  item_name: string;
  description: string | null;
  default_unit_price: number;
  currency: CurrencyCode;
  billing_unit: BillingUnit;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: string;
  workspace_id: string;
  client_id: string;
  project_id: string | null;
  invoice_number: string;
  issue_date: string;
  due_date: string;
  currency: CurrencyCode;
  exchange_rate_to_base: number;
  subtotal: number;
  discount_type: DiscountType | null;
  discount_value: number;
  discount_amount: number;
  tax_label: string;
  tax_rate_percentage: number;
  tax_amount: number;
  is_gst_split: boolean;
  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  status: InvoiceStatus;
  is_recurring: boolean;
  recurring_interval: RecurringInterval | null;
  next_recurrence_date: string | null;
  notes: string | null;
  terms_and_conditions: string | null;
  payment_instructions_json: PaymentInstructionsJSON;
  public_share_hash: string;
  viewed_at: string | null;
  sent_at: string | null;
  paid_at: string | null;
  voided_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceLineItem {
  id: string;
  invoice_id: string;
  service_id: string | null;
  title: string;
  description: string | null;
  quantity: number;
  unit_price: number;
  tax_applicable: boolean;
  line_total: number;
  sort_order: number;
  created_at: string;
}

export interface PaymentTransaction {
  id: string;
  workspace_id: string;
  invoice_id: string;
  amount: number;
  currency: CurrencyCode;
  payment_method: PaymentMethod;
  transaction_reference: string | null;
  payment_date: string;
  notes: string | null;
  created_at: string;
}

export interface Expense {
  id: string;
  workspace_id: string;
  project_id: string | null;
  client_id: string | null;
  title: string;
  category: ExpenseCategory;
  amount: number;
  currency: CurrencyCode;
  is_billable_to_client: boolean;
  receipt_url: string | null;
  vendor_name: string | null;
  incurred_date: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityAuditLog {
  id: string;
  workspace_id: string;
  entity_type: AuditEntityType;
  entity_id: string;
  action: AuditAction;
  actor_id: string | null;
  actor_label: string | null;
  metadata_json: Record<string, unknown>;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Insert / Update Types (Partials for mutations)
// ---------------------------------------------------------------------------

export type WorkspaceInsert = Omit<Workspace, 'id' | 'created_at' | 'updated_at' | 'next_invoice_number'> & {
  id?: string;
  next_invoice_number?: number;
};
export type WorkspaceUpdate = Partial<Omit<Workspace, 'id' | 'created_at' | 'updated_at'>>;

export type ClientInsert = Omit<Client, 'id' | 'created_at' | 'updated_at' | 'portal_access_token' | 'lifetime_value'> & {
  id?: string;
  portal_access_token?: string;
  lifetime_value?: number;
};
export type ClientUpdate = Partial<Omit<Client, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>>;

export type InvoiceInsert = Omit<Invoice, 'id' | 'created_at' | 'updated_at' | 'invoice_number' | 'subtotal' | 'discount_amount' | 'tax_amount' | 'total_amount' | 'amount_paid' | 'balance_due' | 'public_share_hash' | 'cgst_amount' | 'sgst_amount' | 'igst_amount'> & {
  id?: string;
  invoice_number?: string;
  public_share_hash?: string;
};
export type InvoiceUpdate = Partial<Omit<Invoice, 'id' | 'workspace_id' | 'created_at' | 'updated_at' | 'invoice_number'>>;

export type LineItemInsert = Omit<InvoiceLineItem, 'id' | 'created_at' | 'line_total'> & {
  id?: string;
};
export type LineItemUpdate = Partial<Omit<InvoiceLineItem, 'id' | 'invoice_id' | 'created_at'>>;

export type ProjectInsert = Omit<Project, 'id' | 'created_at' | 'updated_at'> & { id?: string };
export type ProjectUpdate = Partial<Omit<Project, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>>;

export type DeliverableInsert = Omit<ProjectDeliverable, 'id' | 'created_at' | 'updated_at'> & { id?: string };
export type DeliverableUpdate = Partial<Omit<ProjectDeliverable, 'id' | 'project_id' | 'created_at' | 'updated_at'>>;

export type ExpenseInsert = Omit<Expense, 'id' | 'created_at' | 'updated_at'> & { id?: string };
export type ExpenseUpdate = Partial<Omit<Expense, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>>;

export type PaymentInsert = Omit<PaymentTransaction, 'id' | 'created_at'> & { id?: string };

export type ProposalInsert = Omit<ProposalAndContract, 'id' | 'created_at' | 'updated_at' | 'public_share_hash'> & {
  id?: string;
  public_share_hash?: string;
};
export type ProposalUpdate = Partial<Omit<ProposalAndContract, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>>;

export type ServiceCatalogInsert = Omit<ServiceCatalogItem, 'id' | 'created_at' | 'updated_at'> & { id?: string };
export type ServiceCatalogUpdate = Partial<Omit<ServiceCatalogItem, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>>;

// ---------------------------------------------------------------------------
// Joined / View Types (for UI queries)
// ---------------------------------------------------------------------------

export interface InvoiceWithClient extends Invoice {
  client: Pick<Client, 'id' | 'company_name' | 'contact_name' | 'contact_email' | 'billing_address_json' | 'tax_number'>;
}

export interface InvoiceWithLineItems extends Invoice {
  line_items: InvoiceLineItem[];
}

export interface InvoiceFull extends Invoice {
  client: Client;
  line_items: InvoiceLineItem[];
  payments: PaymentTransaction[];
  project: Pick<Project, 'id' | 'name'> | null;
}

export interface ProjectWithDeliverables extends Project {
  deliverables: ProjectDeliverable[];
  client: Pick<Client, 'id' | 'company_name' | 'contact_name'>;
}

export interface ClientWithStats extends Client {
  active_projects_count: number;
  total_invoiced: number;
  total_outstanding: number;
}

export interface DashboardKPIs {
  net_collected_revenue: number;
  revenue_delta_pct: number;
  outstanding_receivables: number;
  overdue_receivables: number;
  due_soon_receivables: number;
  active_mrr: number;
  projected_90_day_revenue: number;
  total_expenses: number;
  profit_margin: number;
  active_clients: number;
  active_projects: number;
}

export interface CashflowDataPoint {
  month: string;
  invoiced: number;
  collected: number;
  expenses: number;
}

export interface RevenueByCategory {
  category: ProjectServiceCategory;
  amount: number;
  percentage: number;
}

export interface AttentionItem {
  type: 'overdue_invoice' | 'pending_approval' | 'unsigned_proposal' | 'approaching_deadline';
  entity_id: string;
  title: string;
  description: string;
  urgency: 'high' | 'medium' | 'low';
  created_at: string;
  action_url: string;
}

// ---------------------------------------------------------------------------
// Currency Helpers
// ---------------------------------------------------------------------------

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  INR: '₹',
  EUR: '€',
  GBP: '£',
  AUD: 'A$',
  CAD: 'C$',
};

export const CURRENCY_LOCALES: Record<CurrencyCode, string> = {
  USD: 'en-US',
  INR: 'en-IN',
  EUR: 'de-DE',
  GBP: 'en-GB',
  AUD: 'en-AU',
  CAD: 'en-CA',
};

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat(CURRENCY_LOCALES[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// ---------------------------------------------------------------------------
// Status Display Mappings
// ---------------------------------------------------------------------------

export const INVOICE_STATUS_CONFIG: Record<InvoiceStatus, { label: string; color: string; bgClass: string }> = {
  draft: { label: 'Draft', color: 'text-slate-600', bgClass: 'bg-slate-100 text-slate-700 border border-slate-200' },
  sent: { label: 'Sent', color: 'text-blue-600', bgClass: 'bg-blue-50 text-blue-700 border border-blue-200' },
  viewed: { label: 'Viewed', color: 'text-cyan-600', bgClass: 'bg-cyan-50 text-cyan-700 border border-cyan-200' },
  partially_paid: { label: 'Partial', color: 'text-amber-600', bgClass: 'bg-amber-50 text-amber-700 border border-amber-200' },
  paid: { label: 'Paid', color: 'text-emerald-600', bgClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  overdue: { label: 'Overdue', color: 'text-rose-600', bgClass: 'bg-rose-50 text-rose-700 border border-rose-200' },
  void: { label: 'Void', color: 'text-slate-500', bgClass: 'bg-slate-100 text-slate-500 border border-slate-200' },
  refunded: { label: 'Refunded', color: 'text-purple-600', bgClass: 'bg-purple-50 text-purple-700 border border-purple-200' },
};

export const CLIENT_STATUS_CONFIG: Record<ClientStatus, { label: string; color: string; bgClass: string }> = {
  lead: { label: 'Lead', color: 'text-slate-600', bgClass: 'bg-slate-100 text-slate-700 border border-slate-200' },
  onboarding: { label: 'Onboarding', color: 'text-blue-600', bgClass: 'bg-blue-50 text-blue-700 border border-blue-200' },
  active: { label: 'Active', color: 'text-emerald-600', bgClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  paused: { label: 'Paused', color: 'text-amber-600', bgClass: 'bg-amber-50 text-amber-700 border border-amber-200' },
  churned: { label: 'Churned', color: 'text-rose-600', bgClass: 'bg-rose-50 text-rose-700 border border-rose-200' },
};

export const PROJECT_STATUS_CONFIG: Record<ProjectStatus, { label: string; color: string; bgClass: string }> = {
  planning: { label: 'Planning', color: 'text-slate-600', bgClass: 'bg-slate-100 text-slate-700 border border-slate-200' },
  in_progress: { label: 'In Progress', color: 'text-blue-600', bgClass: 'bg-blue-50 text-blue-700 border border-blue-200' },
  in_review: { label: 'In Review', color: 'text-amber-600', bgClass: 'bg-amber-50 text-amber-700 border border-amber-200' },
  completed: { label: 'Completed', color: 'text-emerald-600', bgClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  on_hold: { label: 'On Hold', color: 'text-orange-600', bgClass: 'bg-orange-50 text-orange-700 border border-orange-200' },
  cancelled: { label: 'Cancelled', color: 'text-rose-600', bgClass: 'bg-rose-50 text-rose-700 border border-rose-200' },
};

export const DELIVERABLE_STATUS_CONFIG: Record<DeliverableStatus, { label: string; color: string; bgClass: string }> = {
  todo: { label: 'To Do', color: 'text-slate-600', bgClass: 'bg-slate-100 text-slate-700 border border-slate-200' },
  in_progress: { label: 'In Progress', color: 'text-blue-600', bgClass: 'bg-blue-50 text-blue-700 border border-blue-200' },
  client_review: { label: 'Client Review', color: 'text-amber-600', bgClass: 'bg-amber-50 text-amber-700 border border-amber-200' },
  approved: { label: 'Approved', color: 'text-emerald-600', bgClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  revision_requested: { label: 'Revision', color: 'text-rose-600', bgClass: 'bg-rose-50 text-rose-700 border border-rose-200' },
};

export const SERVICE_CATEGORY_LABELS: Record<ProjectServiceCategory, string> = {
  b2b_growth: 'B2B Growth',
  landing_page_audit: 'Landing Page Audit',
  ugc_creative: 'UGC Creative',
  web_dev: 'Web Development',
  brand_strategy: 'Brand Strategy',
  social_media: 'Social Media',
  seo: 'SEO',
  custom_retainer: 'Custom Retainer',
};

