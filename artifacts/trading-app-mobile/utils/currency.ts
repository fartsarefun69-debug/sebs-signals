/**
 * GBP currency utilities — fetches live USD→GBP rate on startup.
 * Falls back to 0.79 if the network is unavailable.
 */

let _rate = 0.79;

export async function initExchangeRate(): Promise<void> {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    if (!res.ok) return;
    const data = (await res.json()) as { rates?: Record<string, number> };
    const gbp = data.rates?.GBP;
    if (gbp && gbp > 0) _rate = gbp;
  } catch {
    // keep fallback
  }
}

export function getRate(): number {
  return _rate;
}

/** Convert USD to GBP and format with £ symbol */
export function formatGbp(usdAmount: number | string): string {
  const num = typeof usdAmount === 'string' ? parseFloat(usdAmount) : usdAmount;
  if (isNaN(num)) return '£0.00';
  const gbp = num * _rate;
  const abs = Math.abs(gbp);
  const str = abs.toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${gbp < 0 ? '-' : ''}£${str}`;
}

/** Convert USD number to GBP number */
export function toGbp(usdAmount: number): number {
  return usdAmount * _rate;
}

/** Format a percentage with optional + prefix */
export function formatPercent(val: string | number, includeSign = true): string {
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num)) return '0.00%';
  const prefix = includeSign && num > 0 ? '+' : '';
  return `${prefix}${num.toFixed(2)}%`;
}

/** Return color string based on positive/negative value */
export function pnlColor(
  val: string | number,
  colors: { success: string; destructive: string; mutedForeground: string },
): string {
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num) || num === 0) return colors.mutedForeground;
  return num > 0 ? colors.success : colors.destructive;
}
