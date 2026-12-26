import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatAmount } from "@/lib/payment-offset";
import { getStudentBalance, GROUP_BILLING_START, paymentCreditedAmount } from "@/lib/balance";
import { kyivToday, kyivCurrentTime } from "@/lib/time";
import { StudentActions } from "@/components/students/StudentActions";
import { PriceField, GroupPriceField, NotesField, PaymentDetailsField, PhoneField } from "@/components/students/StudentEditableFields";
import { PaymentReminderToggle } from "@/components/students/PaymentReminderToggle";
import { MessageCircle } from "lucide-react";
import { resolveLessonNoun, adj, cap } from "@/lib/lesson-noun";
import { intlLocale, normalizeLocale, type Locale } from "@/lib/i18n/types";
import { getDict } from "@/lib/i18n/dictionaries";

function fmtDate(d: string, locale: Locale) {
  return new Date(d + "T12:00:00").toLocaleDateString(intlLocale(locale), {
    day: "numeric", month: "short", year: "numeric",
  });
}

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return null;
  const { id } = await params;

  const today = kyivToday();
  const currentTime = kyivCurrentTime();

  const [student, teacher] = await Promise.all([
    prisma.student.findFirst({
      where: { id, teacherId: session.user.id },
      include: {
        slots: {
          where: {
            isActive: true,
            OR: [
              { date: { lt: today } },
              { date: today, endTime: { lte: currentTime } },
            ],
          },
          select: { id: true, date: true, startTime: true },
          orderBy: { date: "desc" },
        },
        payments: {
          orderBy: { confirmedAt: "desc" },
          select: {
            id: true,
            amountReceived: true,
            creditedAmount: true,
            source: true,
            confirmedAt: true,
            isIgnored: true,
          },
        },
        paymentRequests: {
          orderBy: { createdAt: "desc" },
          include: { fulfilledBy: { select: { id: true } } },
        },
      },
    }),
    prisma.teacher.findUnique({
      where: { id: session.user.id },
      select: { paymentDetails: true, showStudentPhone: true, lessonNoun: true, locale: true },
    }),
  ]);

  if (!student) notFound();

  const locale = normalizeLocale(teacher?.locale);
  const dict = getDict(locale);
  const t = dict.students;

  const bankConnected =
    (await prisma.bankAccount.count({ where: { teacherId: session.user.id, isActive: true } })) > 0;

  const groupSlots = await prisma.availabilitySlot.findMany({
    where: {
      isGroup: true,
      isActive: true,
      date: { gte: GROUP_BILLING_START },
      groupStudents: { some: { studentId: id } },
      OR: [
        { date: { lt: today } },
        { date: today, endTime: { lte: currentTime } },
      ],
    },
    select: { id: true, date: true },
    orderBy: { date: "desc" },
  });

  const bal = await getStudentBalance(student);
  const conductedCount = bal.conductedCount;
  const totalOwedKopecks = bal.totalOwed;
  const credit = bal.credit;
  const debt = bal.debt;

  const groupPrice = student.groupLessonPrice ?? student.lessonPrice;
  const conductedLessons = [
    ...student.slots.map((s) => ({ id: s.id, date: s.date, price: student.lessonPrice, isGroup: false })),
    ...groupSlots.map((s) => ({ id: s.id, date: s.date, price: groupPrice, isGroup: true })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const openRequestsTotal = student.paymentRequests
    .filter((r) => r.fulfilledBy === null)
    .reduce((s, r) => s + r.amountBase, 0);

  const noun = resolveLessonNoun(teacher?.lessonNoun, locale);

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-12 w-12 md:h-14 md:w-14 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-lg md:text-xl shrink-0">
            {student.name.charAt(0).toUpperCase()}
          </div>
          <div className="space-y-1 min-w-0">
            <h1 className="text-xl md:text-2xl font-bold truncate">{student.name}</h1>
            <div className="flex items-center gap-3 flex-wrap">
              <PriceField studentId={student.id} lessonPrice={student.lessonPrice} unitLabel={noun.nom} />
              <GroupPriceField
                studentId={student.id}
                groupLessonPrice={student.groupLessonPrice}
                groupUnitGen={`${adj("group", noun, "gen", locale)} ${noun.gen}`}
              />
              {student.telegramId && (
                <span className="flex items-center gap-1 text-xs text-primary">
                  <MessageCircle className="h-3 w-3" /> Telegram
                </span>
              )}
              <PaymentReminderToggle studentId={student.id} enabled={student.sendPaymentReminder} />
            </div>
          </div>
        </div>
        <StudentActions
          student={student}
          hasPaymentDetails={!!student.paymentDetails || !!teacher?.paymentDetails}
          bankConnected={bankConnected}
          noun={{
            nom: noun.nom,
            gen: noun.gen,
            plural: noun.plural,
            eachGen: `${adj("each", noun, "gen", locale)} ${noun.gen}`,
          }}
        />
      </div>

      {teacher?.showStudentPhone && (
        <PhoneField studentId={student.id} phone={student.phone} />
      )}

      <NotesField studentId={student.id} notes={student.notes} />

      <PaymentDetailsField studentId={student.id} paymentDetails={student.paymentDetails} />

      {/* Balance summary — 3 cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">{t.balanceLabel}</p>
            {credit > 0 ? (
              <p className="text-2xl font-bold text-emerald-600 mt-1">+{formatAmount(credit, locale)}</p>
            ) : debt > 0 ? (
              <p className="text-2xl font-bold text-destructive mt-1">−{formatAmount(debt, locale)}</p>
            ) : (
              <p className="text-2xl font-bold text-muted-foreground mt-1">{formatAmount(0, locale)}</p>
            )}
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">{t.conductedPrefix} {noun.genPl}</p>
            <p className="text-2xl font-bold mt-1">{conductedCount}</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">{t.paymentRequestsLabel}</p>
            <p className={`text-2xl font-bold mt-1 ${openRequestsTotal > 0 ? "text-amber-600" : "text-muted-foreground"}`}>
              {formatAmount(openRequestsTotal, locale)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charges — full-width */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.debtsCardPrefix} {noun.plural})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {conductedLessons.length === 0 ? (
            <p className="text-sm text-muted-foreground px-6 pb-5">
              {locale === "en" ? `No ${noun.plural} ${t.noConductedSuffix}` : `${cap(noun.genPl)} ${t.noConductedSuffix}`}
            </p>
          ) : (
            <div className="max-h-72 overflow-y-auto">
              {conductedLessons.map((lesson) => (
                <div key={lesson.id} className="flex items-center justify-between px-6 py-2.5 border-b border-border/30 last:border-0">
                  <p className="text-sm flex items-center gap-2">
                    {fmtDate(lesson.date, locale)}
                    {lesson.isGroup && (
                      <span className="text-[10px] font-medium bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full">
                        {dict.common.group}
                      </span>
                    )}
                  </p>
                  <p className="text-sm font-semibold tabular-nums">{formatAmount(lesson.price, locale)}</p>
                </div>
              ))}
              <div className="flex items-center justify-between px-6 py-2.5 bg-muted/30">
                <p className="text-xs font-semibold text-muted-foreground">{t.totalLabel}</p>
                <p className="text-sm font-bold tabular-nums">{formatAmount(totalOwedKopecks, locale)}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payments + Payment requests */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t.paymentsCardTitle}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {student.payments.length === 0 ? (
              <p className="text-sm text-muted-foreground px-6 pb-5">{t.noPayments}</p>
            ) : (
              <div className="max-h-72 overflow-y-auto">
                {student.payments.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between px-6 py-2.5 border-b border-border/30 last:border-0 ${p.isIgnored ? "opacity-50" : ""}`}
                  >
                    <p className={`text-sm text-muted-foreground tabular-nums ${p.isIgnored ? "line-through" : ""}`}>
                      {p.confirmedAt.toLocaleDateString(intlLocale(locale), {
                        day: "2-digit", month: "2-digit", year: "numeric",
                      })}
                    </p>
                    <p className={`text-sm font-semibold tabular-nums ${p.isIgnored ? "line-through text-muted-foreground" : "text-emerald-600"}`}>
                      +{formatAmount(paymentCreditedAmount(p, student.paymentOffset), locale)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t.paymentRequestsLabel}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {student.paymentRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.noRequests}</p>
            ) : (
              student.paymentRequests.map((r) => (
                <div key={r.id} className="py-2 border-b border-border/30 last:border-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-mono font-semibold">{formatAmount(r.amountTotal, locale)}</span>
                    <Badge variant={r.fulfilledBy !== null ? "secondary" : "outline"} className="text-xs">
                      {r.fulfilledBy !== null ? t.paidBadge : t.pendingBadge}
                    </Badge>
                  </div>
                  {r.description && <p className="text-xs text-muted-foreground mt-0.5">{r.description}</p>}
                  <p className="text-xs text-muted-foreground">{r.createdAt.toLocaleDateString(intlLocale(locale))}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
