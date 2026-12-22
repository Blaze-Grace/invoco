/**
 * Free FX rate fetcher using open.er-api.com with in-memory TTL cache
 * and static fallback rates so it works offline or on zero-cost tiers.
 */

interface FxCacheEntry {
  rates: Record<string, number>;
  fetchedAt: number;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const fxCache = new Map<string, FxCacheEntry>();

// Fallback rates relative to USD
const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  INR: 84.0,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.38,
  AUD: 1.52,
};

export async function getFxRate(fromCurrency: string, toCurrency: string): Promise<{
  rate: number;
  source: 'live' | 'cache' | 'fallback';
}> {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();

  if (from === to) {
    return { rate: 1, source: 'cache' };
  }

  const cached = fxCache.get(from);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS && cached.rates[to]) {
    return { rate: Number(cached.rates[to].toFixed(6)), source: 'cache' };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://open.er-api.com/v6/latest/${from}`, {
      signal: controller.signal,
      next: { revalidate: 21600 },
    });
    clearTimeout(timeout);

    if (res.ok) {
      const json = (await res.json()) as { result?: string; rates?: Record<string, number> };
      if (json.result === 'success' && json.rates && typeof json.rates[to] === 'number') {
        fxCache.set(from, { rates: json.rates, fetchedAt: Date.now() });
        return { rate: Number(json.rates[to].toFixed(6)), source: 'live' };
      }
    }
  } catch {
    // Fall back silently to static cross-rate
  }

  const fromUsd = FALLBACK_USD_RATES[from] ?? 1;
  const toUsd = FALLBACK_USD_RATES[to] ?? 1;
  const rate = Number((toUsd / fromUsd).toFixed(6));
  return { rate, source: 'fallback' };
}

