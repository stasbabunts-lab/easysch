"use client";

import { useRouter } from "next/navigation";
import { LOCALE_OPTIONS, type Locale } from "@/lib/i18n/types";
import { useI18n } from "@/lib/i18n/context";

/** Compact UA | RU | EN switcher for public, auth, and legal pages. */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { locale, setLocale } = useI18n();
  const router = useRouter();

  function pick(next: Locale) {
    if (next === locale) return;
    setLocale(next);
    router.refresh();
  }

  return (
    <div
      className={`inline-flex items-center rounded-lg border border-border/60 bg-muted/40 p-0.5 text-xs ${className}`}
      role="group"
      aria-label="Language"
    >
      {LOCALE_OPTIONS.map((opt) => {
        const active = opt.value === locale;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => pick(opt.value)}
            className={`px-2 py-1 rounded-md font-medium transition-colors ${
              active
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
            title={opt.label}
          >
            {opt.shortLabel}
          </button>
        );
      })}
    </div>
  );
}
