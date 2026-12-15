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

/** Ukrainian plural of "день" agreeing with `n`: 1 день, 2 дні, 5 днів, 21 день. */
export function daysWord(n: number): string {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) return "днів";
  if (mod10 === 1) return "день";
  if (mod10 >= 2 && mod10 <= 4) return "дні";
  return "днів";
}

/**
 * Human-readable badge / title label for a recurring interval:
 *   1  → "Щодня"
 *   7  → "Щотижнево"
 *   2  → "Кожні 2 дні"
 *   14 → "Кожні 14 днів"
 *   21 → "Кожен 21 день"
 */
export function formatRecurrenceBadge(intervalDays?: number | null): string {
  const n = normalizeRecurrenceDays(intervalDays);
  if (n === 7) return "Щотижнево";
  if (n === 1) return "Щодня";
  const mod100 = n % 100;
  const mod10 = mod100 % 10;
  const prefix = mod10 === 1 && mod100 !== 11 ? "Кожен" : "Кожні";
  return `${prefix} ${n} ${daysWord(n)}`;
}

/**
 * Lowercase phrase for inline sentences ("Повторюється ..."):
 *   1  → "щодня"
 *   7  → "щотижня"
 *   2  → "кожні 2 дні"
 *   14 → "кожні 14 днів"
 *   21 → "кожен 21 день"
 */
export function formatRecurrencePhrase(intervalDays?: number | null): string {
  const n = normalizeRecurrenceDays(intervalDays);
  if (n === 7) return "щотижня";
  if (n === 1) return "щодня";
  const mod100 = n % 100;
  const mod10 = mod100 % 10;
  const prefix = mod10 === 1 && mod100 !== 11 ? "кожен" : "кожні";
  return `${prefix} ${n} ${daysWord(n)}`;
}
