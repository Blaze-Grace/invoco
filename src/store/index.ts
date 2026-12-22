import { create } from 'zustand';
import type {
  InvoiceLineItem,
  CurrencyCode,
  DiscountType,
  PaymentMethod,
  Client,
  ServiceCatalogItem,
} from '@/types/database';

// ---------------------------------------------------------------------------
// Invoice Studio Store — powers the split-screen live invoice builder
// ---------------------------------------------------------------------------

export interface DraftLineItem {
  id: string; // temp client-side ID
  service_id: string | null;
  title: string;
  description: string;
  quantity: number;
  unit_price: number;
  tax_applicable: boolean;
  sort_order: number;
}

interface InvoiceStudioState {
  // Client selection
  selectedClientId: string | null;
  selectedClient: Client | null;

  // Invoice metadata
  currency: CurrencyCode;
  issueDate: string;
  dueDate: string;
  invoiceNumber: string; // auto-generated preview
  projectId: string | null;

  // Line items
  lineItems: DraftLineItem[];

  // Discount
  discountType: DiscountType | null;
  discountValue: number;

  // Tax
  taxLabel: string;
  taxRatePercentage: number;
  isGstSplit: boolean;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;

  // Recurring
  isRecurring: boolean;
  recurringInterval: 'weekly' | 'monthly' | 'quarterly' | 'yearly' | null;

  // Notes & Terms
  notes: string;
  termsAndConditions: string;

  // Payment
  paymentInstructions: {
    primary_method?: PaymentMethod;
    bank_details?: Record<string, string>;
    payment_links?: Record<string, string>;
    notes?: string;
  };

  // Preview theme
  previewTheme: 'obsidian' | 'minimal';

  // Computed
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;

  // Actions
  setClient: (client: Client | null) => void;
  setCurrency: (currency: CurrencyCode) => void;
  setIssueDate: (date: string) => void;
  setDueDate: (date: string) => void;
  setProjectId: (id: string | null) => void;
  addLineItem: (item?: Partial<DraftLineItem>) => void;
  updateLineItem: (id: string, updates: Partial<DraftLineItem>) => void;
  removeLineItem: (id: string) => void;
  reorderLineItems: (fromIndex: number, toIndex: number) => void;
  insertFromCatalog: (service: ServiceCatalogItem) => void;
  setDiscount: (type: DiscountType | null, value: number) => void;
  setTax: (rate: number, label?: string) => void;
  setGstSplit: (enabled: boolean, cgst?: number, sgst?: number, igst?: number) => void;
  setRecurring: (enabled: boolean, interval?: 'weekly' | 'monthly' | 'quarterly' | 'yearly') => void;
  setNotes: (notes: string) => void;
  setTerms: (terms: string) => void;
  setPaymentInstructions: (instructions: InvoiceStudioState['paymentInstructions']) => void;
  setPreviewTheme: (theme: 'obsidian' | 'minimal') => void;
  recalculate: () => void;
  reset: () => void;
  loadFromExisting: (invoice: any, lineItems: InvoiceLineItem[], client: Client) => void;
}

function generateTempId(): string {
  return `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

const DEFAULT_LINE_ITEM: DraftLineItem = {
  id: '',
  service_id: null,
  title: '',
  description: '',
  quantity: 1,
  unit_price: 0,
  tax_applicable: true,
  sort_order: 0,
};

function computeTotals(state: Pick<InvoiceStudioState, 'lineItems' | 'discountType' | 'discountValue' | 'taxRatePercentage' | 'isGstSplit' | 'cgstRate' | 'sgstRate' | 'igstRate'>) {
  const subtotal = state.lineItems.reduce(
    (sum, item) => sum + item.quantity * item.unit_price,
    0
  );

  let discountAmount = 0;
  if (state.discountType === 'percentage') {
    discountAmount = Math.round(subtotal * state.discountValue / 100 * 100) / 100;
  } else if (state.discountType === 'fixed') {
    discountAmount = state.discountValue;
  }

  const taxableSubtotal = state.lineItems
    .filter((item) => item.tax_applicable)
    .reduce((sum, item) => sum + item.quantity * item.unit_price, 0);

  // Proportional discount on taxable portion
  const taxableAmount = subtotal > 0
    ? taxableSubtotal - (discountAmount * taxableSubtotal / subtotal)
    : 0;

  let taxAmount: number;
  if (state.isGstSplit) {
    taxAmount =
      Math.round(taxableAmount * state.cgstRate / 100 * 100) / 100 +
      Math.round(taxableAmount * state.sgstRate / 100 * 100) / 100 +
      Math.round(taxableAmount * state.igstRate / 100 * 100) / 100;
  } else {
    taxAmount = Math.round(taxableAmount * state.taxRatePercentage / 100 * 100) / 100;
  }

  const totalAmount = Math.round((subtotal - discountAmount + taxAmount) * 100) / 100;

  return { subtotal, discountAmount, taxableAmount, taxAmount, totalAmount };
}

export const useInvoiceStudioStore = create<InvoiceStudioState>((set, get) => ({
  // Initial state
  selectedClientId: null,
  selectedClient: null,
  currency: 'USD',
  issueDate: new Date().toISOString().split('T')[0],
  dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
  invoiceNumber: '',
  projectId: null,
  lineItems: [{ ...DEFAULT_LINE_ITEM, id: generateTempId(), sort_order: 0 }],
  discountType: null,
  discountValue: 0,
  taxLabel: 'Tax',
  taxRatePercentage: 0,
  isGstSplit: false,
  cgstRate: 0,
  sgstRate: 0,
  igstRate: 0,
  isRecurring: false,
  recurringInterval: null,
  notes: '',
  termsAndConditions: '',
  paymentInstructions: {},
  previewTheme: 'minimal',
  subtotal: 0,
  discountAmount: 0,
  taxableAmount: 0,
  taxAmount: 0,
  totalAmount: 0,

  // Actions
  setClient: (client) => {
    set({
      selectedClientId: client?.id ?? null,
      selectedClient: client,
      currency: client?.preferred_currency ?? get().currency,
    });
    get().recalculate();
  },

  setCurrency: (currency) => {
    set({ currency });
    get().recalculate();
  },

  setIssueDate: (date) => set({ issueDate: date }),
  setDueDate: (date) => set({ dueDate: date }),
  setProjectId: (id) => set({ projectId: id }),

  addLineItem: (item) => {
    const state = get();
    const newItem: DraftLineItem = {
      ...DEFAULT_LINE_ITEM,
      ...item,
      id: generateTempId(),
      sort_order: state.lineItems.length,
    };
    set({ lineItems: [...state.lineItems, newItem] });
    get().recalculate();
  },

  updateLineItem: (id, updates) => {
    set({
      lineItems: get().lineItems.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      ),
    });
    get().recalculate();
  },

  removeLineItem: (id) => {
    const items = get().lineItems.filter((item) => item.id !== id);
    if (items.length === 0) {
      items.push({ ...DEFAULT_LINE_ITEM, id: generateTempId(), sort_order: 0 });
    }
    set({ lineItems: items });
    get().recalculate();
  },

  reorderLineItems: (fromIndex, toIndex) => {
    const items = [...get().lineItems];
    const [moved] = items.splice(fromIndex, 1);
    items.splice(toIndex, 0, moved);
    set({ lineItems: items.map((item, i) => ({ ...item, sort_order: i })) });
  },

  insertFromCatalog: (service) => {
    get().addLineItem({
      service_id: service.id,
      title: service.item_name,
      description: service.description ?? '',
      unit_price: service.default_unit_price,
      quantity: 1,
      tax_applicable: true,
    });
  },

  setDiscount: (type, value) => {
    set({ discountType: type, discountValue: value });
    get().recalculate();
  },

  setTax: (rate, label) => {
    set({
      taxRatePercentage: rate,
      taxLabel: label ?? get().taxLabel,
      isGstSplit: false,
    });
    get().recalculate();
  },

  setGstSplit: (enabled, cgst = 0, sgst = 0, igst = 0) => {
    set({
      isGstSplit: enabled,
      cgstRate: cgst,
      sgstRate: sgst,
      igstRate: igst,
      taxRatePercentage: enabled ? 0 : get().taxRatePercentage,
    });
    get().recalculate();
  },

  setRecurring: (enabled, interval) => {
    set({ isRecurring: enabled, recurringInterval: interval ?? null });
  },

  setNotes: (notes) => set({ notes }),
  setTerms: (terms) => set({ termsAndConditions: terms }),
  setPaymentInstructions: (instructions) => set({ paymentInstructions: instructions }),
  setPreviewTheme: (theme) => set({ previewTheme: theme }),

  recalculate: () => {
    const state = get();
    const totals = computeTotals(state);
    set(totals);
  },

  reset: () => {
    set({
      selectedClientId: null,
      selectedClient: null,
      currency: 'USD',
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      invoiceNumber: '',
      projectId: null,
      lineItems: [{ ...DEFAULT_LINE_ITEM, id: generateTempId(), sort_order: 0 }],
      discountType: null,
      discountValue: 0,
      taxLabel: 'Tax',
      taxRatePercentage: 0,
      isGstSplit: false,
      cgstRate: 0,
      sgstRate: 0,
      igstRate: 0,
      isRecurring: false,
      recurringInterval: null,
      notes: '',
      termsAndConditions: '',
      paymentInstructions: {},
      subtotal: 0,
      discountAmount: 0,
      taxableAmount: 0,
      taxAmount: 0,
      totalAmount: 0,
    });
  },

  loadFromExisting: (invoice, items, client) => {
    set({
      selectedClientId: invoice.client_id,
      selectedClient: client,
      currency: invoice.currency,
      issueDate: invoice.issue_date,
      dueDate: invoice.due_date,
      invoiceNumber: invoice.invoice_number,
      projectId: invoice.project_id,
      lineItems: items.map((item: InvoiceLineItem) => ({
        id: item.id,
        service_id: item.service_id,
        title: item.title,
        description: item.description ?? '',
        quantity: item.quantity,
        unit_price: item.unit_price,
        tax_applicable: item.tax_applicable,
        sort_order: item.sort_order,
      })),
      discountType: invoice.discount_type,
      discountValue: invoice.discount_value,
      taxLabel: invoice.tax_label ?? 'Tax',
      taxRatePercentage: invoice.tax_rate_percentage,
      isGstSplit: invoice.is_gst_split,
      cgstRate: invoice.cgst_rate,
      sgstRate: invoice.sgst_rate,
      igstRate: invoice.igst_rate,
      isRecurring: invoice.is_recurring,
      recurringInterval: invoice.recurring_interval,
      notes: invoice.notes ?? '',
      termsAndConditions: invoice.terms_and_conditions ?? '',
      paymentInstructions: invoice.payment_instructions_json ?? {},
      previewTheme: 'minimal',
    });
    get().recalculate();
  },
}));

// ---------------------------------------------------------------------------
// Command Palette Store
// ---------------------------------------------------------------------------

export interface CommandPaletteItem {
  id: string;
  label: string;
  description?: string;
  icon?: string;
  category: 'navigation' | 'action' | 'client' | 'invoice' | 'project';
  action: () => void;
  keywords?: string[];
}

interface CommandPaletteState {
  isOpen: boolean;
  query: string;
  items: CommandPaletteItem[];
  filteredItems: CommandPaletteItem[];
  selectedIndex: number;
  open: () => void;
  close: () => void;
  toggle: () => void;
  setQuery: (query: string) => void;
  setItems: (items: CommandPaletteItem[]) => void;
  selectNext: () => void;
  selectPrevious: () => void;
  executeSelected: () => void;
}

export const useCommandPaletteStore = create<CommandPaletteState>((set, get) => ({
  isOpen: false,
  query: '',
  items: [],
  filteredItems: [],
  selectedIndex: 0,

  open: () => set({ isOpen: true, query: '', selectedIndex: 0 }),
  close: () => set({ isOpen: false, query: '', selectedIndex: 0 }),
  toggle: () => {
    const { isOpen } = get();
    if (isOpen) get().close();
    else get().open();
  },

  setQuery: (query) => {
    const { items } = get();
    const lower = query.toLowerCase();
    const filtered = query
      ? items.filter(
          (item) =>
            item.label.toLowerCase().includes(lower) ||
            item.description?.toLowerCase().includes(lower) ||
            item.keywords?.some((kw) => kw.toLowerCase().includes(lower))
        )
      : items;
    set({ query, filteredItems: filtered, selectedIndex: 0 });
  },

  setItems: (items) => {
    set({ items, filteredItems: items });
  },

  selectNext: () => {
    const { selectedIndex, filteredItems } = get();
    set({ selectedIndex: Math.min(selectedIndex + 1, filteredItems.length - 1) });
  },

  selectPrevious: () => {
    const { selectedIndex } = get();
    set({ selectedIndex: Math.max(selectedIndex - 1, 0) });
  },

  executeSelected: () => {
    const { filteredItems, selectedIndex } = get();
    const item = filteredItems[selectedIndex];
    if (item) {
      item.action();
      get().close();
    }
  },
}));

// ---------------------------------------------------------------------------
// Global App State
// ---------------------------------------------------------------------------

interface AppState {
  sidebarCollapsed: boolean;
  activeCurrency: CurrencyCode;
  workspaceId: string | null;
  userId: string | null;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setActiveCurrency: (currency: CurrencyCode) => void;
  setWorkspaceId: (id: string) => void;
  setUserId: (id: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  sidebarCollapsed: false,
  activeCurrency: 'USD',
  workspaceId: null,
  userId: null,
  toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setActiveCurrency: (currency) => set({ activeCurrency: currency }),
  setWorkspaceId: (id) => set({ workspaceId: id }),
  setUserId: (id) => set({ userId: id }),
}));

