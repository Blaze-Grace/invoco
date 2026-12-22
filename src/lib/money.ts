/**
 * Safe decimal / minor-unit money math utilities.
 * Avoids raw IEEE-754 floating-point drift on currency totals.
 */

export const SUPPORTED_CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

const CURRENCY_DECIMALS: Record<string, number> = {
  USD: 2,
  INR: 2,
  EUR: 2,
  GBP: 2,
  CAD: 2,
  AUD: 2,
  JPY: 0,
};

export function getCurrencyDecimals(currency: string): number {
  return CURRENCY_DECIMALS[currency.toUpperCase()] ?? 2;
}

/**
 * Convert decimal number to integer minor units (e.g. cents / paise).
 */
export function toMinorUnits(amount: number, currency = 'USD'): number {
  const decimals = getCurrencyDecimals(currency);
  const factor = Math.pow(10, decimals);
  return Math.round((amount + Number.EPSILON) * factor);
}

/**
 * Convert integer minor units back to exact 2-decimal number.
 */
export function fromMinorUnits(minorUnits: number, currency = 'USD'): number {
  const decimals = getCurrencyDecimals(currency);
  const factor = Math.pow(10, decimals);
  return Number((minorUnits / factor).toFixed(decimals));
}

/**
 * Round a currency amount safely using minor units.
 */
export function roundMoney(amount: number, currency = 'USD'): number {
  return fromMinorUnits(toMinorUnits(amount, currency), currency);
}

export function addMoney(a: number, b: number, currency = 'USD'): number {
  return fromMinorUnits(toMinorUnits(a, currency) + toMinorUnits(b, currency), currency);
}

export function subtractMoney(a: number, b: number, currency = 'USD'): number {
  return fromMinorUnits(toMinorUnits(a, currency) - toMinorUnits(b, currency), currency);
}

export function multiplyMoney(amount: number, factor: number, currency = 'USD'): number {
  const minor = toMinorUnits(amount, currency);
  return fromMinorUnits(Math.round(minor * factor), currency);
}

export function convertCurrency(amount: number, fxRateToBase: number, targetCurrency = 'USD'): number {
  return multiplyMoney(amount, fxRateToBase, targetCurrency);
}

export interface LineItemInput {
  quantity: number;
  unit_price: number;
  tax_applicable: boolean;
}

export interface InvoiceMathResult {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
}

/**
 * Exact invoice calculation matching PostgreSQL `fn_recalc_invoice`.
 */
export function calculateInvoiceTotals(params: {
  lineItems: LineItemInput[];
  discountType?: 'percentage' | 'fixed' | null;
  discountValue?: number;
  taxRate?: number;
  currency?: string;
}): InvoiceMathResult {
  const currency = params.currency ?? 'USD';
  let subtotalMinor = 0;
  let taxableMinor = 0;

  for (const item of params.lineItems) {
    const lineMinor = Math.round(toMinorUnits(item.unit_price, currency) * item.quantity);
    subtotalMinor += lineMinor;
    if (item.tax_applicable) {
      taxableMinor += lineMinor;
    }
  }

  let discountMinor = 0;
  const discountVal = params.discountValue ?? 0;
  if (params.discountType === 'percentage' && discountVal > 0) {
    discountMinor = Math.round(subtotalMinor * (discountVal / 100));
  } else if (params.discountType === 'fixed' && discountVal > 0) {
    discountMinor = Math.min(toMinorUnits(discountVal, currency), subtotalMinor);
  }

  let proportionalTaxableMinor = taxableMinor;
  if (subtotalMinor > 0 && discountMinor > 0) {
    const discountOnTaxable = Math.round(discountMinor * (taxableMinor / subtotalMinor));
    proportionalTaxableMinor = Math.max(0, taxableMinor - discountOnTaxable);
  }

  const taxRate = params.taxRate ?? 0;
  const taxMinor = taxRate > 0 ? Math.round(proportionalTaxableMinor * (taxRate / 100)) : 0;
  const totalMinor = Math.max(0, subtotalMinor - discountMinor) + taxMinor;

  return {
    subtotal: fromMinorUnits(subtotalMinor, currency),
    discountAmount: fromMinorUnits(discountMinor, currency),
    taxableAmount: fromMinorUnits(proportionalTaxableMinor, currency),
    taxAmount: fromMinorUnits(taxMinor, currency),
    totalAmount: fromMinorUnits(totalMinor, currency),
  };
}

export function formatMoney(amount: number, currency = 'USD'): string {
  const code = currency.toUpperCase();
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: getCurrencyDecimals(code),
      maximumFractionDigits: getCurrencyDecimals(code),
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

