import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatAmount } from "@/lib/payment-offset";
import { paymentCreditedAmount } from "@/lib/balance";
import { kyivNow } from "@/lib/time";
import { CalendarDays, Users, CreditCard, TrendingUp, Clock, Bell } from "lucide-react";
import { resolveLessonNoun, cap } from "@/lib/lesson-noun";
import { daysWord } from "@/lib/recurrence-label";
import { intlLocale, normalizeLocale, type Locale } from "@/lib/i18n/types";
import { getDict } from "@/lib/i18n/dictionaries";
import Link from "next/link";
import { NotificationLog } from "@/components/dashboard/NotificationLog";
import { ReminderWidget } from "@/components/dashboard/ReminderWidget";
import { GuideButton } from "@/components/layout/GuideButton";

// Lesson.scheduledAt stores the slot's wall-clock time as UTC (built from the
// "HH:MM" string on a UTC server), so format it back in UTC to echo that exact
// wall-clock time. Using a real timezone here would shift it by the offset (+3h).
function formatDateTime(date: Date, locale: Locale) {
  return date.toLocaleString(intlLocale(locale), {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  iconBg: string;
}

function StatCard({ label, value, icon: Icon, color, iconBg }: StatCardProps) {
  return (
    <Card className="border-border/60 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className={`text-2xl font-bold mt-1.5 ${color}`}>{value}</p>
          </div>
          <div className={`h-9 w-9 rounded-lg ${iconBg} flex items-center justify-center shrink-0`}>
            <Icon className={`h-4.5 w-4.5 ${color}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SubscriptionPill({ expiresAt, locale }: { expiresAt: Date | null; locale: Locale }) {
  if (!expiresAt) return null;

  const t = getDict(locale).dashboard;
  const now = new Date();
  const daysLeft = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const expired = daysLeft <= 0;

  const expiryStr = expiresAt.toLocaleDateString(intlLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  let cls = "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100";
  if (expired || daysLeft <= 3) {
    cls = "bg-red-50 border-red-200 text-red-700 hover:bg-red-100";
  } else if (daysLeft <= 7) {
    cls = "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100";
  }

  return (
    <Link
      href="/subscribe"
      title={expired ? t.subExpired : `${t.subActiveUntil} ${expiryStr}`}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${cls}`}
    >
      <Clock className="h-3.5 w-3.5 shrink-0" />
      {expired ? t.subExpired : `${daysLeft} ${daysWord(daysLeft, locale)}`}
    </Link>
  );
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session) return null;

  const teacherId = session.user.id;
  // Kyiv wall-clock frame (matches slot strings and scheduledAt). See lib/time.ts.
  const now = kyivNow();

  const today = now.toISOString().slice(0, 10);
  const currentTime = now.toISOString().slice(11, 16);

  const [teacher, upcomingLessons, studentCount, studentsForDebt, reminders, recentNotifs] = await Promise.all([
    prisma.teacher.findUnique({
      where: { id: teacherId },
      select: { subscriptionExpiresAt: true, telegramChatId: true, lessonNoun: true, locale: true },
    }),
    prisma.lesson.findMany({
      where: { teacherId, scheduledAt: { gte: now }, status: { not: "CANCELLED" } },
      include: { student: { select: { name: true } } },
      orderBy: { scheduledAt: "asc" },
      take: 5,
    }),
    prisma.student.count({ where: { teacherId, isArchived: false } }),
    prisma.student.findMany({
      where: { teacherId, isArchived: false },
      select: {
        lessonPrice: true,
        paymentOffset: true,
        balanceAdjustmentKopecks: true,
        slots: {
          where: {
            isActive: true,
            OR: [{ date: { lt: today } }, { date: today, startTime: { lte: currentTime } }],
          },
          select: { id: true },
        },
        payments: {
          where: { isIgnored: false },
          select: { amountReceived: true, creditedAmount: true, source: true },
        },
      },
    }),
    prisma.reminder.findMany({
      where: { teacherId, sent: false },
      orderBy: { remindAt: "asc" },
      select: { id: true, text: true, remindAt: true },
    }),
    prisma.notificationLog.findMany({
      where: { teacherId },
      orderBy: { sentAt: "desc" },
      take: 20,
    }),
  ]);

  const locale = normalizeLocale(teacher?.locale);
  const dict = getDict(locale);
  const t = dict.dashboard;

  const totalDebt = studentsForDebt.reduce((sum, s) => {
    const totalOwed = s.slots.length * s.lessonPrice;
    const totalPaid = s.payments.reduce((p, pay) => p + paymentCreditedAmount(pay, s.paymentOffset), 0);
    const effectiveBalance = totalPaid - totalOwed + s.balanceAdjustmentKopecks;
    return sum + (effectiveBalance < 0 ? -effectiveBalance : 0);
  }, 0);

  const todayLessons = upcomingLessons.filter(
    (l) => l.scheduledAt.toDateString() === now.toDateString()
  ).length;

  const noun = resolveLessonNoun(teacher?.lessonNoun, locale);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {t.greeting}, {session.user.name?.split(" ")[0]}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {t.clientCode}{" "}
            <span className="font-mono font-semibold text-primary bg-primary/8 px-1.5 py-0.5 rounded text-xs">
              {session.user.teacherCode}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <SubscriptionPill expiresAt={teacher?.subscriptionExpiresAt ?? null} locale={locale} />
          <GuideButton />
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard label={dict.nav.students} value={studentCount} icon={Users} color="text-violet-600" iconBg="bg-violet-50" />
        <StatCard label={`${cap(noun.genPl)} ${t.statTodaySuffix}`} value={todayLessons} icon={CalendarDays} color="text-blue-600" iconBg="bg-blue-50" />
        <StatCard label={t.statAwaitingPayments} value={formatAmount(totalDebt, locale)} icon={CreditCard} color="text-amber-600" iconBg="bg-amber-50" />
        <StatCard label={t.statNextClient} value={upcomingLessons[0]?.student.name.split(" ")[0] ?? "—"} icon={TrendingUp} color="text-emerald-600" iconBg="bg-emerald-50" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              {t.upcomingPrefix} {noun.plural}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {upcomingLessons.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                {t.noUpcomingPrefix} {noun.genPl}
              </p>
            ) : (
              <div className="space-y-1">
                {upcomingLessons.map((l) => (
                  <div key={l.id} className="flex items-center justify-between py-2.5 px-1 border-b border-border/40 last:border-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs shrink-0">
                        {l.student.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{l.student.name}</p>
                        <p className="text-xs text-muted-foreground">{formatDateTime(l.scheduledAt, locale)}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-xs shrink-0 ml-2">
                      {l.durationMin} {dict.common.minShort}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-3 border-b border-border/50">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {t.remindersTitle}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <ReminderWidget
              telegramLinked={!!teacher?.telegramChatId}
              initial={reminders.map((r) => ({ ...r, remindAt: r.remindAt.toISOString() }))}
            />
          </CardContent>
        </Card>
      </div>

      {/* Notification log */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader className="pb-3 border-b border-border/50">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              {t.notifsTitle}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <NotificationLog notifs={recentNotifs.map((n) => ({ ...n, sentAt: n.sentAt.toISOString() }))} />
        </CardContent>
      </Card>
    </div>
  );
}
