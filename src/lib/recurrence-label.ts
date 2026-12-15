import type { Locale } from "@/lib/i18n/types";

export const DEFAULT_RECURRENCE_DAYS = 7;
export const MIN_RECURRENCE_DAYS = 1;
export const MAX_RECURRENCE_DAYS = 365;

/** Validate & normalize an interval in days (defaults to 7 when null/undefined/invalid). */
export function normalizeRecurrenceDays(value?: number | null): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_RECURRENCE_DAYS;
  const n = Math.trunc(value);
  if (n < MIN_RECURRENCE_DAYS) return DEFAULT_RECURRENCE_DAYS;
  if (n > MAX_RECURRENCE_DAYS) return MAX_RECURRENCE_DAYS;
  return n;
}

/** Strictly parse an explicit interval supplied by a client (returns null if empty or invalid). */
export function parseRecurrenceDays(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(n) || n < MIN_RECURRENCE_DAYS || n > MAX_RECURRENCE_DAYS) return null;
  return n;
}

/** Localized plural of "day" agreeing with `n`. */
export function daysWord(n: number, locale: Locale = "uk"): string {
  const abs = Math.abs(Math.trunc(n));
  if (locale === "en") return abs === 1 ? "day" : "days";
  const mod100 = abs % 100;
  const mod10 = mod100 % 10;
  if (locale === "ru") {
    if (mod100 >= 11 && mod100 <= 14) return "дней";
    if (mod10 === 1) return "день";
    if (mod10 >= 2 && mod10 <= 4) return "дня";
    return "дней";
  }
  if (mod100 >= 11 && mod100 <= 14) return "днів";
  if (mod10 === 1) return "день";
  if (mod10 >= 2 && mod10 <= 4) return "дні";
  return "днів";
}

/**
 * Human-readable badge / title label for a recurring interval:
 *   uk: "Щодня" | "Щотижнево" | "Кожні 2 дні" | "Кожні 14 днів" | "Кожен 21 день"
 *   ru: "Ежедневно" | "Еженедельно" | "Каждые 2 дня" | "Каждые 14 дней" | "Каждый 21 день"
 *   en: "Daily" | "Weekly" | "Every 2 days" | "Every 14 days"
 */
export function formatRecurrenceBadge(intervalDays?: number | null, locale: Locale = "uk"): string {
  const n = normalizeRecurrenceDays(intervalDays);
  if (locale === "en") {
    if (n === 7) return "Weekly";
    if (n === 1) return "Daily";
    return `Every ${n} days`;
  }
  if (locale === "ru") {
    if (n === 7) return "Еженедельно";
    if (n === 1) return "Ежедневно";
    const mod100 = n % 100;
    const mod10 = mod100 % 10;
    const prefix = mod10 === 1 && mod100 !== 11 ? "Каждый" : "Каждые";
    return `${prefix} ${n} ${daysWord(n, "ru")}`;
  }
  if (n === 7) return "Щотижнево";
  if (n === 1) return "Щодня";
  const mod100 = n % 100;
  const mod10 = mod100 % 10;
  const prefix = mod10 === 1 && mod100 !== 11 ? "Кожен" : "Кожні";
  return `${prefix} ${n} ${daysWord(n, "uk")}`;
}

/**
 * Lowercase phrase for inline sentences ("Повторюється ..." / "Повторяется ..." / "Repeats ..."):
 *   uk: "щодня" | "щотижня" | "кожні 2 дні" | "кожні 14 днів" | "кожен 21 день"
 *   ru: "ежедневно" | "еженедельно" | "каждые 2 дня" | "каждые 14 дней" | "каждый 21 день"
 *   en: "daily" | "weekly" | "every 2 days" | "every 14 days"
 */
export function formatRecurrencePhrase(intervalDays?: number | null, locale: Locale = "uk"): string {
  const n = normalizeRecurrenceDays(intervalDays);
  if (locale === "en") {
    if (n === 7) return "weekly";
    if (n === 1) return "daily";
    return `every ${n} days`;
  }
  if (locale === "ru") {
    if (n === 7) return "еженедельно";
    if (n === 1) return "ежедневно";
    const mod100 = n % 100;
    const mod10 = mod100 % 10;
    const prefix = mod10 === 1 && mod100 !== 11 ? "каждый" : "каждые";
    return `${prefix} ${n} ${daysWord(n, "ru")}`;
  }
  if (n === 7) return "щотижня";
  if (n === 1) return "щодня";
  const mod100 = n % 100;
  const mod10 = mod100 % 10;
  const prefix = mod10 === 1 && mod100 !== 11 ? "кожен" : "кожні";
  return `${prefix} ${n} ${daysWord(n, "uk")}`;
}
