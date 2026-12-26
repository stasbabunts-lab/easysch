import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatOffset } from "@/lib/payment-offset";
import { getStudentBalance, paymentCreditedAmount } from "@/lib/balance";
import { kyivDateOffset } from "@/lib/time";

// GET /api/payments
// Returns { clients: ActiveClient[], transactions: TxItem[] }
export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const teacherId = session.user.id;

  // Whether the teacher has a bank API connected. When not, the offset "tail" is
  // pointless (nothing to auto-match), so amounts are shown round everywhere.
  const bankConnected =
    (await prisma.bankAccount.count({ where: { teacherId, isActive: true } })) > 0;

  // "Active" = student has an individual OR group slot in the last 60 days / future,
  // OR has at least one payment.
  const sixtyDaysAgoStr = kyivDateOffset(-60);

  const students = await prisma.student.findMany({
    where: {
      teacherId,
      isArchived: false,
      OR: [
        { slots: { some: { isActive: true, date: { gte: sixtyDaysAgoStr } } } },
        { groupSlots: { some: { slot: { isActive: true, date: { gte: sixtyDaysAgoStr } } } } },
        { payments: { some: {} } },
      ],
    },
    include: {
      paymentRequests: {
        where: { fulfilledBy: null },
        select: { amountBase: true },
      },
    },
    orderBy: { createdAt: "asc" }, // stable fallback
  });

  const clients = await Promise.all(
    students.map(async (s) => {
      const bal = await getStudentBalance(s);
      return {
        id: s.id,
        name: s.name,
        offset: s.paymentOffset,
        offsetFormatted: formatOffset(s.paymentOffset),
        lessonPrice: s.lessonPrice,
        conductedCount: bal.conductedCount,
        totalOwed: bal.totalOwed,
        totalPaid: bal.totalPaid,
        computedBalance: bal.computedBalance,
        balanceAdjustmentKopecks: s.balanceAdjustmentKopecks,
        credit: bal.credit,
        debt: bal.debt,
        lastSlotDate: bal.lastConductedDate,
        openRequestCount: s.paymentRequests.length,
        openRequestTotal: s.paymentRequests.reduce((sum, r) => sum + r.amountBase, 0),
      };
    })
  );

  // Sort by most recent conducted lesson descending; clients with no lessons go last
  clients.sort((a, b) => {
    if (!a.lastSlotDate && !b.lastSlotDate) return 0;
    if (!a.lastSlotDate) return 1;
    if (!b.lastSlotDate) return -1;
    return b.lastSlotDate.localeCompare(a.lastSlotDate);
  });

  // Transaction history — all payments including ignored ones, plus full list
  // of non-archived students for manual assignment on ignored transactions.
  const [payments, allStudentsRaw] = await Promise.all([
    prisma.payment.findMany({
      where: { teacherId },
      include: { student: { select: { name: true, paymentOffset: true } } },
      orderBy: { confirmedAt: "desc" },
      take: 100,
    }),
    prisma.student.findMany({
      where: { teacherId, isArchived: false },
      select: { id: true, name: true, paymentOffset: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const allStudents = allStudentsRaw.map((s) => ({
    id: s.id,
    name: s.name,
    offsetFormatted: formatOffset(s.paymentOffset),
  }));

  const transactions = payments.map((p) => ({
    id: p.id,
    studentId: p.studentId,
    studentName: p.student?.name ?? "—",
    amountReceived: p.amountReceived,
    amountReal: paymentCreditedAmount(p, p.student?.paymentOffset),
    confirmedAt: p.confirmedAt,
    source: p.source,
    isIgnored: p.isIgnored,
    notes: p.notes,
  }));

  return NextResponse.json({ clients, allStudents, transactions, bankConnected });
}
