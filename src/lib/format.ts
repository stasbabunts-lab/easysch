import { intlLocale, type Locale } from "@/lib/i18n/types";

/** Format kopecks as "1 500,00" (uk/ru) or "1,500.00" (en), no currency symbol. */
export function formatAmount(kopecks: number, locale: Locale = "uk"): string {
  return (kopecks / 100).toLocaleString(intlLocale(locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Format kopecks as whole number "1 500" (uk/ru) or "1,500" (en), no decimals. */
export function formatAmountWhole(kopecks: number, locale: Locale = "uk"): string {
  return Math.round(kopecks / 100).toLocaleString(intlLocale(locale));
}

/** Display format: "01", "02", ..., "99", "101", "102", ... */
export function formatOffset(offset: number): string {
  if (offset < 100) return offset.toString().padStart(2, "0");
  return offset.toString();
}
