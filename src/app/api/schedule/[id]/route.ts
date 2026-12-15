import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";
import { buildRecurringInstances, initialInstanceCount } from "@/lib/recurring";
import { DEFAULT_RECURRENCE_DAYS, parseRecurrenceDays } from "@/lib/recurrence-label";

type Params = { params: Promise<{ id: string }> };

// PATCH: update a slot
// body can include: studentId, isRecurring (toggle), recurrenceIntervalDays, applyTo: "one"|"future"
export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const slot = await prisma.availabilitySlot.findUnique({
    where: { id },
    include: {
      student: { select: { id: true, name: true } },
      groupStudents: { select: { studentId: true } },
    },
  });
  if (!slot || slot.teacherId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const {
    isRecurring,
    recurrenceIntervalDays,
    applyTo = "one",
    date,
    startTime,
    endTime,
    durationMin,
    studentId,
    groupStudentIds,
    showAsFree,
  } = body;

  const slotInclude = {
    student: { select: { id: true, name: true, createdAt: true } },
    groupStudents: { include: { student: { select: { id: true, name: true, createdAt: true } } } },
  } as const;

  // ── Toggle recurring (special: creates/destroys series) ─────────────
  if (isRecurring !== undefined && isRecurring !== slot.isRecurring) {
    if (isRecurring) {
      let intervalDays = DEFAULT_RECURRENCE_DAYS;
      if (recurrenceIntervalDays !== undefined && recurrenceIntervalDays !== null && recurrenceIntervalDays !== "") {
        const parsed = parseRecurrenceDays(recurrenceIntervalDays);
        if (parsed === null) {
          return NextResponse.json(
            { error: "recurrenceIntervalDays must be an integer between 1 and 365" },
            { status: 400 }
          );
        }
        intervalDays = parsed;
      }

      const groupId = randomUUID();
      const count = initialInstanceCount(intervalDays);
      const instances = buildRecurringInstances(
        slot.date,
        slot.startTime,
        slot.endTime,
        slot.durationMin,
        groupId,
        count,
        intervalDays
      );

      // Update the original slot in place so any linked Lesson / groupStudents stay intact,
      // then append the remaining future instances in the series.
      await prisma.availabilitySlot.update({
        where: { id },
        data: {
          isRecurring: true,
          recurringGroupId: groupId,
          recurrenceIntervalDays: intervalDays,
        },
      });

      const futureInstances = instances.slice(1);
      if (futureInstances.length > 0) {
        await prisma.availabilitySlot.createMany({
          data: futureInstances.map((inst) => ({
            teacherId: session.user.id,
            ...inst,
            isGroup: slot.isGroup,
            showAsFree: slot.showAsFree,
            studentId: slot.isGroup ? null : slot.studentId,
            isActive: true,
          })),
        });

        if (slot.isGroup && slot.groupStudents.length > 0) {
          const newSlots = await prisma.availabilitySlot.findMany({
            where: {
              teacherId: session.user.id,
              recurringGroupId: groupId,
              id: { not: id },
            },
            select: { id: true },
          });
          if (newSlots.length > 0) {
            await prisma.groupSlotStudent.createMany({
              data: newSlots.flatMap((ns) =>
                slot.groupStudents.map((gs) => ({ slotId: ns.id, studentId: gs.studentId }))
              ),
            });
          }
        }
      }

      const created = await prisma.availabilitySlot.findMany({
        where: { teacherId: session.user.id, recurringGroupId: groupId },
        include: slotInclude,
        orderBy: { date: "asc" },
      });
      return NextResponse.json({ action: "series_created", slots: created });
    } else {
      if (slot.recurringGroupId && applyTo === "future") {
        await prisma.availabilitySlot.updateMany({
          where: { recurringGroupId: slot.recurringGroupId, date: { gte: slot.date }, isActive: true },
          data: { isActive: false },
        });
      } else {
        await prisma.availabilitySlot.update({
          where: { id },
          data: { isRecurring: false, recurringGroupId: null, recurrenceIntervalDays: null },
        });
      }
      const updated = await prisma.availabilitySlot.findUnique({ where: { id }, include: slotInclude });
      return NextResponse.json({ action: "updated", slots: updated ? [updated] : [] });
    }
  }

  // ── Unified field update (date/time, student, group, showAsFree) ────
  // Build scalar fields to update
  const scalarData: Record<string, unknown> = {};
  if (date !== undefined) scalarData.date = date;
  if (startTime !== undefined) scalarData.startTime = startTime;
  if (endTime !== undefined) scalarData.endTime = endTime;
  if (durationMin !== undefined) scalarData.durationMin = durationMin;
  if (!slot.isGroup && studentId !== undefined) scalarData.studentId = studentId || null;
  if (showAsFree !== undefined) scalarData.showAsFree = showAsFree;

  if (applyTo === "future" && slot.recurringGroupId) {
    // Apply scalar changes to all future slots in the series.
    // Exclude `date` — setting every slot in a recurring series to the same fixed date
    // collapses them all to one day, which is never what the user wants.
    const { date: _excludedDate, ...bulkData } = scalarData as Record<string, unknown> & { date?: unknown };
    void _excludedDate;
    if (Object.keys(bulkData).length > 0) {
      await prisma.availabilitySlot.updateMany({
        where: { recurringGroupId: slot.recurringGroupId, date: { gte: slot.date }, isActive: true },
        data: bulkData,
      });
    }
    // Group students always apply to this single slot only — each occurrence can have its own attendees
    if (slot.isGroup && groupStudentIds !== undefined && Array.isArray(groupStudentIds)) {
      await prisma.groupSlotStudent.deleteMany({ where: { slotId: id } });
      if (groupStudentIds.length > 0) {
        await prisma.groupSlotStudent.createMany({
          data: groupStudentIds.map((sid: string) => ({ slotId: id, studentId: sid })),
        });
      }
    }
    const updated = await prisma.availabilitySlot.findMany({
      where: { recurringGroupId: slot.recurringGroupId, isActive: true },
      include: slotInclude,
      orderBy: { date: "asc" },
    });
    return NextResponse.json({ action: "updated", slots: updated });
  } else {
    // Single slot update. Editing just one occurrence of a recurring series
    // (individual or group) detaches it into a standalone one-time lesson —
    // e.g. a regular student is away, so this slot is freed/changed.
    // Otherwise the occurrence would stay recurring (shown green publicly) and
    // keep the series' student/attendees. Detaching a middle occurrence is safe:
    // extendExpiringSeries only extends forward from the series' max date.
    if (slot.isRecurring || slot.recurringGroupId) {
      scalarData.isRecurring = false;
      scalarData.recurringGroupId = null;
      scalarData.recurrenceIntervalDays = null;
    }
    if (Object.keys(scalarData).length > 0) {
      await prisma.availabilitySlot.update({ where: { id }, data: scalarData });
    }
    // Group students (only single-slot, not bulk)
    if (slot.isGroup && groupStudentIds !== undefined && Array.isArray(groupStudentIds)) {
      await prisma.groupSlotStudent.deleteMany({ where: { slotId: id } });
      if (groupStudentIds.length > 0) {
        await prisma.groupSlotStudent.createMany({
          data: groupStudentIds.map((sid: string) => ({ slotId: id, studentId: sid })),
        });
      }
    }
    const updated = await prisma.availabilitySlot.findUnique({ where: { id }, include: slotInclude });
    return NextResponse.json({ action: "updated", slots: updated ? [updated] : [] });
  }
}

// DELETE: remove slot(s)
// query: ?mode=one (default) | ?mode=future (this + all future in series)
export async function DELETE(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const mode = new URL(req.url).searchParams.get("mode") ?? "one";

  const slot = await prisma.availabilitySlot.findUnique({ where: { id } });
  if (!slot || slot.teacherId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (mode === "future" && slot.recurringGroupId) {
    // Delete this occurrence and every later one in the series.
    // Balance is derived from the remaining active slots + payments, so removing
    // conducted lessons simply lowers what the student owes — no manual adjustment.
    await prisma.availabilitySlot.deleteMany({
      where: {
        recurringGroupId: slot.recurringGroupId,
        date: { gte: slot.date },
      },
    });
    // End the recurrence here: detach the remaining (earlier) occurrences from the
    // series so extendExpiringSeries won't regenerate the slots we just deleted.
    // Without this, the remaining tail stays within the extension window and
    // the deleted future slots reappear on the next cron run.
    await prisma.availabilitySlot.updateMany({
      where: { recurringGroupId: slot.recurringGroupId, isActive: true },
      data: { isRecurring: false, recurringGroupId: null, recurrenceIntervalDays: null },
    });
    return NextResponse.json({ ok: true, mode: "future", groupId: slot.recurringGroupId });
  } else {
    // Single slot — balance recomputes from the remaining slots automatically.
    await prisma.availabilitySlot.delete({ where: { id } });
    return NextResponse.json({ ok: true, mode: "one", id });
  }
}
