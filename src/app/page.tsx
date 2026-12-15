import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { APP_NAME } from "@/lib/labels";
import { Logo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { getCookieLocale } from "@/lib/i18n/server";
import { getDict } from "@/lib/i18n/dictionaries";
import {
  CalendarDays, Bell, CreditCard, Users, MessageCircle,
  ArrowRight, Check, Smartphone, Clock, BarChart3,
} from "lucide-react";

export default async function Home() {
  const session = await auth();
  if (session) redirect("/dashboard");

  const [locale, priceRow, periodRow] = await Promise.all([
    getCookieLocale(),
    prisma.appSettings.findUnique({ where: { key: "subscription_price_kopecks" } }),
    prisma.appSettings.findUnique({ where: { key: "subscription_period_days" } }),
  ]);
  const dict = getDict(locale);
  const t = dict.landing;

  const priceUah = Math.round(parseInt(priceRow?.value ?? "15000", 10) / 100) || 150;
  const periodDays = parseInt(periodRow?.value ?? "30", 10) || 30;
  const periodLabel = periodDays === 30 ? t.pricingMonth : `${periodDays} ${t.pricingDaysShort}`;

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* ── Nav ── */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <Logo size={28} />
            <span className="font-bold text-[15px] tracking-tight">{APP_NAME}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <Link
              href="/login"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors hidden sm:inline"
            >
              {t.login}
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium bg-primary text-primary-foreground px-3 sm:px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors whitespace-nowrap"
            >
              {t.startFree}
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="max-w-5xl mx-auto px-5 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-primary bg-primary/10 ring-1 ring-primary/20 px-4 py-2 rounded-full mb-6">
          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
          {t.heroBadge}
        </div>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.1] mb-6">
          {t.heroTitle1}<br className="hidden sm:block" />
          <span className="text-primary">{t.heroTitle2}</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
          {t.heroDesc}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-medium px-6 py-3 rounded-xl text-base hover:bg-primary/90 transition-colors w-full sm:w-auto justify-center"
          >
            {t.tryFree}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 border border-border text-foreground font-medium px-6 py-3 rounded-xl text-base hover:bg-muted/50 transition-colors w-full sm:w-auto justify-center"
          >
            {t.haveAccount}
          </Link>
        </div>
        <p className="text-xs text-muted-foreground mt-4">
          {t.heroFoot}
        </p>
      </section>

      {/* ── Features grid ── */}
      <section className="max-w-5xl mx-auto px-5 py-16">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
            {t.featuresTitle}
          </h2>
          <p className="text-muted-foreground">
            {t.featuresSub}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: CalendarDays, color: "text-blue-600", bg: "bg-blue-50", title: t.f1Title, desc: t.f1Desc },
            { icon: MessageCircle, color: "text-[#2AABEE]", bg: "bg-sky-50", title: t.f2Title, desc: t.f2Desc },
            { icon: CreditCard, color: "text-emerald-600", bg: "bg-emerald-50", title: t.f3Title, desc: t.f3Desc },
            { icon: Smartphone, color: "text-violet-600", bg: "bg-violet-50", title: t.f4Title, desc: t.f4Desc },
            { icon: Bell, color: "text-amber-600", bg: "bg-amber-50", title: t.f5Title, desc: t.f5Desc },
            { icon: BarChart3, color: "text-rose-600", bg: "bg-rose-50", title: t.f6Title, desc: t.f6Desc },
          ].map(({ icon: Icon, color, bg, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-border/50 bg-card p-6 space-y-3 hover:shadow-sm transition-shadow"
            >
              <div className={`h-10 w-10 rounded-xl ${bg} flex items-center justify-center`}>
                <Icon className={`h-5 w-5 ${color}`} />
              </div>
              <h3 className="font-semibold text-[15px]">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Who it's for ── */}
      <section className="bg-muted/30 border-y border-border/50 py-16">
        <div className="max-w-5xl mx-auto px-5">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
              {t.whoTitlePrefix} {APP_NAME}
            </h2>
            <p className="text-muted-foreground">{t.whoSub}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {[t.who1, t.who2, t.who3, t.who4, t.who5, t.who6, t.who7, t.who8].map((item) => (
              <div
                key={item}
                className="flex items-center gap-2 bg-background rounded-xl border border-border/50 px-4 py-3 text-sm font-medium"
              >
                <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="max-w-5xl mx-auto px-5 py-16">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
            {t.howTitle}
          </h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            { step: "1", icon: Users, title: t.step1Title, desc: t.step1Desc },
            { step: "2", icon: CalendarDays, title: t.step2Title, desc: t.step2Desc },
            { step: "3", icon: CreditCard, title: t.step3Title, desc: t.step3Desc },
          ].map(({ step, icon: Icon, title, desc }) => (
            <div key={step} className="relative text-center space-y-4">
              <div className="flex flex-col items-center gap-3">
                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center relative">
                  <Icon className="h-6 w-6 text-primary" />
                  <span className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center">
                    {step}
                  </span>
                </div>
                <h3 className="font-semibold">{title}</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Payment matching highlight ── */}
      <section className="max-w-5xl mx-auto px-5 pb-8">
        <div className="rounded-2xl bg-gradient-to-br from-emerald-500/10 to-primary/5 border border-emerald-500/20 p-8 sm:p-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="h-14 w-14 rounded-2xl bg-emerald-600 flex items-center justify-center shrink-0">
              <CreditCard className="h-7 w-7 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold mb-2">{t.payCardTitle}</h3>
              <p className="text-muted-foreground leading-relaxed">{t.payCardDesc}</p>
            </div>
          </div>
          <div className="mt-6 grid sm:grid-cols-3 gap-3">
            {[
              { icon: Check, text: t.payPill1 },
              { icon: CreditCard, text: t.payPill2 },
              { icon: Bell, text: t.payPill3 },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2.5 bg-white/60 rounded-xl px-4 py-3 text-sm font-medium border border-emerald-500/10">
                <Icon className="h-4 w-4 text-emerald-600 shrink-0" />
                {text}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Telegram highlight ── */}
      <section className="max-w-5xl mx-auto px-5 pb-16">
        <div className="rounded-2xl bg-gradient-to-br from-[#2AABEE]/10 to-primary/5 border border-[#2AABEE]/20 p-8 sm:p-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="h-14 w-14 rounded-2xl bg-[#2AABEE] flex items-center justify-center shrink-0">
              <MessageCircle className="h-7 w-7 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold mb-2">{t.tgCardTitle}</h3>
              <p className="text-muted-foreground leading-relaxed">{t.tgCardDesc}</p>
            </div>
          </div>
          <div className="mt-6 grid sm:grid-cols-3 gap-3">
            {[
              { icon: Clock, text: t.tgPill1 },
              { icon: CreditCard, text: t.tgPill2 },
              { icon: Check, text: t.tgPill3 },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2.5 bg-white/60 rounded-xl px-4 py-3 text-sm font-medium border border-[#2AABEE]/10">
                <Icon className="h-4 w-4 text-[#2AABEE] shrink-0" />
                {text}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section className="max-w-2xl mx-auto px-5 py-16">
        <div className="max-w-sm mx-auto rounded-2xl border border-primary/30 bg-card p-8 shadow-sm text-center">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-primary mb-4">
            {t.pricingBadge}
          </span>
          <div className="text-4xl sm:text-[2.75rem] font-bold tracking-tight leading-[1.1]">
            {t.pricingDays} <span className="text-primary">{t.pricingFreeWord}</span>
          </div>
          <p className="text-sm text-muted-foreground mt-4 leading-relaxed">
            {t.pricingThenPrefix}{" "}
            <span className="font-semibold text-foreground">{priceUah} {dict.common.uah} / {periodLabel}</span>.{" "}
            {t.pricingThenSuffix}
          </p>
          <Link
            href="/register"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 bg-primary text-primary-foreground font-medium px-6 py-3 rounded-xl hover:bg-primary/90 transition-colors"
          >
            {t.tryFree}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="bg-sidebar py-20">
        <div className="max-w-2xl mx-auto px-5 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
            {t.ctaTitle}
          </h2>
          <p className="text-white/60 mb-8 leading-relaxed">
            {t.ctaDesc1}<br />
            {t.ctaDesc2}
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 bg-primary text-white font-semibold px-8 py-3.5 rounded-xl text-base hover:bg-primary/90 transition-colors"
          >
            {t.ctaBtn}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <p className="text-white/30 text-xs mt-4">{t.ctaFoot}</p>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border/50 py-6">
        <div className="max-w-5xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Logo size={20} />
            <span className="font-medium">{APP_NAME}</span>
          </div>
          <p>© 2025 {APP_NAME}. {t.footerTagline}</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-foreground transition-colors">{t.privacy}</Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">{t.terms}</Link>
            <Link href="/login" className="hover:text-foreground transition-colors">{t.login}</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
