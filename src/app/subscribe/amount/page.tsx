"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { daysWord } from "@/lib/recurrence-label";

interface SubSettings {
  priceKopecks: number;
  periodDays: number;
  cardNumber: string;
}

export default function SubscribeAmountPage() {
  const { locale, dict } = useI18n();
  const t = dict.subscribe;
  const c = dict.common;

  const router = useRouter();
  const [settings, setSettings] = useState<SubSettings>({ priceKopecks: 15000, periodDays: 30, cardNumber: "" });
  const [amountStr, setAmountStr] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/subscription/settings")
      .then((r) => r.json())
      .then((data: SubSettings) => {
        setSettings(data);
      })
      .catch(() => {});
  }, []);

  const priceUah = Math.round(settings.priceKopecks / 100);
  const inputUah = parseFloat(amountStr) || 0;
  const addDays = inputUah > 0
    ? Math.floor(inputUah * 100 * settings.periodDays / settings.priceKopecks)
    : 0;

  async function handleProceed() {
    if (addDays < 1) {
      const minUah = Math.ceil(settings.priceKopecks / settings.periodDays) / 100;
      setError(`${t.minAmountPrefix} ${minUah.toFixed(0)} ${c.uah}`);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/subscription/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountKopecks: Math.round(inputUah * 100) }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      router.push(`/subscribe/pay?id=${data.id}`);
    } catch {
      setError(t.createPayError);
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto py-10 px-4 space-y-6">
      <div>
        <Link
          href="/subscribe"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" /> {c.back}
        </Link>
        <h1 className="text-2xl font-bold">{t.amountTitle}</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {priceUah} {c.uah} = {settings.periodDays} {daysWord(settings.periodDays, locale)} {t.amountRateSuffix}
        </p>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-border/60 bg-card px-5 py-5 space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">{t.amountLabel} ({c.uah})</label>
            <div className="relative">
              <input
                type="number"
                min={1}
                value={amountStr}
                onChange={(e) => { setAmountStr(e.target.value); setError(""); }}
                className="w-full text-4xl font-bold bg-transparent outline-none pr-16 py-1 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-xl placeholder:font-normal placeholder:text-muted-foreground/50"
                placeholder={t.amountPlaceholder}
              />
              <span className="absolute right-0 top-1/2 -translate-y-1/2 text-xl font-semibold text-muted-foreground">{c.uah}</span>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <div className={`rounded-lg px-4 py-3 flex items-center justify-between transition-colors ${
            addDays > 0 ? "bg-primary/8 border border-primary/20" : "bg-muted/50 border border-border/40"
          }`}>
            <span className="text-sm text-muted-foreground">{t.daysReceived}</span>
            <span className={`text-lg font-bold ${addDays > 0 ? "text-primary" : "text-muted-foreground"}`}>
              {addDays > 0 ? `+${addDays}` : "—"}
            </span>
          </div>
        </div>
      </div>

      <button
        onClick={handleProceed}
        disabled={loading || addDays < 1}
        className="w-full bg-primary text-primary-foreground font-semibold py-3 rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-base"
      >
        {loading ? t.preparing : t.payBtn}
      </button>
    </div>
  );
}
