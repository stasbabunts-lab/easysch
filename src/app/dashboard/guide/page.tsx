import Link from "next/link";
import { ArrowLeft, Bot, Landmark, CreditCard, CalendarPlus, MessageCircle, Check } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SupportForm } from "./SupportForm";
import { resolveLessonNoun, adj, type LessonNoun } from "@/lib/lesson-noun";
import { normalizeLocale, type Locale } from "@/lib/i18n/types";
import { getDict, type Dictionary } from "@/lib/i18n/dictionaries";

interface Step {
  icon: React.ElementType;
  href: string;
  title: React.ReactNode;
  body: React.ReactNode;
}

function telegramStepBody(connected: boolean, code: string, noun: LessonNoun, t: Dictionary["guide"]): React.ReactNode {
  if (connected) {
    return (
      <>
        {t.step1ConnectedPrefix}{" "}
        <span className="font-medium text-emerald-700 inline-flex items-center gap-0.5">
          (<Check className="h-3.5 w-3.5" /> {t.step1ConnectedBadge})
        </span>
        {t.step1ConnectedMid} {noun.plural}.{" "}
        {t.step1ConnectedEnd}
      </>
    );
  }
  return (
    <>
      {t.step1DisconnectedPrefix} {noun.plural}.
      <a
        href={`https://t.me/EasySchBot?start=${code}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors no-underline"
      >
        <MessageCircle className="h-4 w-4" />
        {t.step1Btn}
      </a>
      <span className="mt-2 block">
        {t.step1ConnectedEnd}
      </span>
    </>
  );
}

function buildSteps(connected: boolean, code: string, noun: LessonNoun, locale: Locale, dict: Dictionary): Step[] {
  const t = dict.guide;
  return [
    {
      icon: Bot,
      href: "/dashboard/settings",
      title: t.step1Title,
      body: telegramStepBody(connected, code, noun, t),
    },
    {
      icon: CreditCard,
      href: "/dashboard/payments",
      title: t.step2Title,
      body: (
        <>
          {t.step2Body1} {adj("each", noun, "gen", locale)} {noun.gen} {t.step2Body2}
        </>
      ),
    },
    {
      icon: CalendarPlus,
      href: "/dashboard/students",
      title: `${t.step3TitlePrefix} ${noun.plural}`,
      body: (
        <>
          {t.step3Body1} {noun.gen}{t.step3Body2}{" "}
          <span className="font-medium text-foreground">{t.step3FreeHighlight}</span>{" "}
          {t.step3Body3}
        </>
      ),
    },
    {
      icon: Landmark,
      href: "/dashboard/settings",
      title: (
        <>
          {t.step4Title}{" "}
          <span className="ml-1 inline-block align-middle rounded-full bg-amber-100 text-amber-700 text-[11px] font-medium px-2 py-0.5">
            {dict.common.optional}
          </span>
        </>
      ),
      body: (
        <>
          {t.step4Body1}{" "}
          <span className="font-medium text-foreground">{t.step4Highlight1}</span>
          {t.step4Body2}{" "}
          <Link href="https://api.monobank.ua/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">api.monobank.ua</Link>{" "}
          {t.step4Body3}{" "}
          <span className="font-medium text-emerald-700">🔒 {t.step4ReadOnlyTitle}</span>{" "}
          {t.step4ReadOnlyBody1}{" "}
          <span className="font-medium text-foreground">{t.step4ReadOnlyHighlight1}</span>{" "}
          {t.step4ReadOnlyBody2}{" "}
          <span className="font-medium text-foreground">{t.step4ReadOnlyHighlight2}</span>{" "}
          {t.step4ReadOnlyBody3}{" "}
          <span className="font-medium text-foreground">{t.step4MatchTitle}</span>{" "}
          {t.step4MatchBody1}{" "}
          <span className="font-medium text-foreground">{t.step4MatchHighlight1}</span>{" "}
          {t.step4MatchBody2}{" "}
          <span className="font-medium text-foreground">{t.step4MatchHighlight2}</span>
          {t.step4MatchBody3} {noun.genPl} {t.step4MatchBody4}
        </>
      ),
    },
  ];
}

export default async function GuidePage() {
  const session = await auth();
  const teacher = session
    ? await prisma.teacher.findUnique({
        where: { id: session.user.id },
        select: { telegramChatId: true, code: true, lessonNoun: true, locale: true },
      })
    : null;

  const locale = normalizeLocale(teacher?.locale);
  const dict = getDict(locale);
  const t = dict.guide;

  const connected = !!teacher?.telegramChatId;
  const code = teacher?.code ?? "";
  const steps = buildSteps(connected, code, resolveLessonNoun(teacher?.lessonNoun, locale), locale, dict);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {dict.nav.backHome}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight mt-3 flex items-center gap-2">
          <span>🚀</span> {t.title}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {t.subtitle}
        </p>
      </div>

      <ol className="space-y-3">
        {steps.map(({ icon: Icon, href, title, body }, i) => (
          <li
            key={i}
            className="rounded-xl border border-border/60 bg-card shadow-sm p-5 flex gap-4"
          >
            <div className="relative shrink-0">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <span className="absolute -top-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                {i + 1}
              </span>
            </div>
            <div className="min-w-0">
              <Link href={href} className="font-medium text-foreground hover:text-primary transition-colors">
                {title}
              </Link>
              <p className="text-muted-foreground mt-1 leading-relaxed text-sm">{body}</p>
            </div>
          </li>
        ))}
      </ol>

      <SupportForm />
    </div>
  );
}
