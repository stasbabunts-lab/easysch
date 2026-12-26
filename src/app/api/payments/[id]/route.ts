import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paymentCreditedAmount } from "@/lib/balance";

type Params = { params: Promise<{ id: string }> };

// PATCH /api/payments/:id — toggle isIgnored, assign/reassign to a student, or update notes
export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const payment = await prisma.payment.findFirst({
    where: { id, teacherId: session.user.id },
    include: { student: { select: { id: true, paymentOffset: true } } },
  });
  if (!payment) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();

  const data: {
    studentId?: string;
    creditedAmount?: number;
    isIgnored?: boolean;
    notes?: string | null;
    paymentRequestId?: null;
    lessonId?: null;
  } = {};

  if (typeof body.studentId === "string" && body.studentId.trim()) {
    const targetStudent = await prisma.student.findFirst({
      where: { id: body.studentId, teacherId: session.user.id },
      select: { id: true },
    });
    if (!targetStudent) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    // Freeze the displayed real amount before changing studentId so a different
    // student's paymentOffset does not alter the sum credited to their balance.
    data.creditedAmount = paymentCreditedAmount(payment, payment.student?.paymentOffset);
    data.studentId = targetStudent.id;
    data.isIgnored = body.isIgnored !== undefined ? Boolean(body.isIgnored) : false;

    if (targetStudent.id !== payment.studentId) {
      data.paymentRequestId = null;
      data.lessonId = null;
    }
    if (!data.isIgnored && body.notes === undefined) {
      data.notes = null;
    }
  } else if (body.isIgnored !== undefined) {
    data.isIgnored = Boolean(body.isIgnored);
    if (!data.isIgnored && body.notes === undefined) {
      data.notes = null;
    }
  }

  if (body.notes !== undefined) {
    data.notes = body.notes || null;
  }

  const updated = await prisma.payment.update({
    where: { id },
    data,
    include: { student: { select: { id: true, name: true, paymentOffset: true } } },
  });

  return NextResponse.json({
    ...updated,
    amountReal: paymentCreditedAmount(updated, updated.student?.paymentOffset),
  });
}
