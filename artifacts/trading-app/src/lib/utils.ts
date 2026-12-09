import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatGbp } from "./currency";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a USD amount as GBP (£) using the live exchange rate */
export function formatCurrency(val: string | number) {
  const num = typeof val === "string" ? parseFloat(val) : val;
  if (isNaN(num)) return "£0.00";
  return formatGbp(num);
}

export function formatPercent(val: string | number, includeSign: boolean = true) {
  const num = typeof val === "string" ? parseFloat(val) : val;
  if (isNaN(num)) return "0.00%";
  const prefix = includeSign && num > 0 ? "+" : "";
  return `${prefix}${num.toFixed(2)}%`;
}

export function formatNumber(val: string | number) {
  const num = typeof val === "string" ? parseFloat(val) : val;
  if (isNaN(num)) return "0.00";
  return new Intl.NumberFormat("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function getColorClass(val: string | number) {
  const num = typeof val === "string" ? parseFloat(val) : val;
  if (isNaN(num) || num === 0) return "text-muted-foreground";
  return num > 0 ? "text-success" : "text-destructive";
}
