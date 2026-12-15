export type Locale = "uk" | "ru" | "en";

export const SUPPORTED_LOCALES: readonly Locale[] = ["uk", "ru", "en"] as const;
export const DEFAULT_LOCALE: Locale = "uk";
export const LOCALE_COOKIE = "esch_locale";

export const LOCALE_OPTIONS: { value: Locale; label: string; shortLabel: string }[] = [
  { value: "uk", label: "Українська", shortLabel: "UA" },
  { value: "ru", label: "Русский", shortLabel: "RU" },
  { value: "en", label: "English", shortLabel: "EN" },
];

export function isLocale(value: unknown): value is Locale {
  return value === "uk" || value === "ru" || value === "en";
}

export function normalizeLocale(value?: string | null): Locale {
  if (!value) return DEFAULT_LOCALE;
  const v = value.toLowerCase().trim();
  if (v === "uk" || v === "ua") return "uk";
  if (v === "ru") return "ru";
  if (v === "en") return "en";
  return DEFAULT_LOCALE;
}

/** BCP 47 locale tag for Intl / Date.toLocaleString. */
export function intlLocale(locale: Locale): string {
  if (locale === "ru") return "ru-RU";
  if (locale === "en") return "en-US";
  return "uk-UA";
}
