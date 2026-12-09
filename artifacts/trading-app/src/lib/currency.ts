/**
 * GBP currency module
 * Fetches the live USD→GBP rate once on startup and caches it.
 * All formatCurrency calls convert from USD to GBP.
 */

let _rate: number = 0.79; // sensible fallback
let _initialized = false;

export async function initExchangeRate(): Promise<void> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!res.ok) return;
    const data = await res.json() as { rates?: Record<string, number> };
    const gbp = data.rates?.GBP;
    if (gbp && gbp > 0) {
      _rate = gbp;
      _initialized = true;
    }
  } catch {
    // keep fallback
  }
}

export function getRate(): number {
  return _rate;
}

export function isRateInitialized(): boolean {
  return _initialized;
}

/** Convert a USD amount to GBP and format as £ */
export function formatGbp(usdAmount: number | string): string {
  const num = typeof usdAmount === "string" ? parseFloat(usdAmount) : usdAmount;
  if (isNaN(num)) return "£0.00";
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(num * _rate);
}

/** Convert raw USD number to GBP number */
export function toGbp(usdAmount: number): number {
  return usdAmount * _rate;
}
