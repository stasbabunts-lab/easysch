import { prisma } from "./prisma";
import { kyivDateOffset } from "./time";
import { DEFAULT_RECURRENCE_DAYS, normalizeRecurrenceDays } from "./recurrence-label";

/** Span (~3 months) populated when a recurring series is created. Matches GET /api/schedule (+90d). */
export const INITIAL_HORIZON_DAYS = 90;
/** Extend whenever the tail is within 30 days so public schedule (+28d) and /lessons (+30d) never have a gap. */
export const EXTEND_THRESHOLD_DAYS = 30;
/** Span (~2 months) added per auto-extension pass; for 7-day intervals this yields 8 instances (exact legacy count). */
export const EXTEND_HORIZON_DAYS = 56;

/** Add `days` calendar days to a "YYYY-MM-DD" string using UTC noon so DST never shifts the day. */
export function addDaysToIsoDate(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Number of slots to create initially for a given day interval (13 for weekly). */
export function initialInstanceCount(intervalDays: number): number {
  const step = normalizeRecurrenceDays(intervalDays);
  return Math.max(2, Math.floor(INITIAL_HORIZON_DAYS / step) + 1);
}

/** Number of slots to append when auto-extending an expiring series (8 for weekly). */
export function extendInstanceCount(intervalDays: number): number {
  const step = normalizeRecurrenceDays(intervalDays);
  return Math.max(1, Math.ceil(EXTEND_HORIZON_DAYS / step));
}

export function buildRecurringInstances(
  startDate: string,
  startTime: string,
  endTime: string,
  durationMin: number,
  groupId: string,
  count: number,
  intervalDays: number = DEFAULT_RECURRENCE_DAYS
) {
  const step = normalizeRecurrenceDays(intervalDays);
  const instances = [];
  for (let i = 0; i < count; i++) {
    instances.push({
      date: addDaysToIsoDate(startDate, i * step),
      startTime,
      endTime,
      durationMin,
      isRecurring: true,
      recurringGroupId: groupId,
      recurrenceIntervalDays: step,
    });
  }
  return instances;
}

/** Legacy alias for 7-day weekly series. */
export function buildWeeklyInstances(
  startDate: string,
  startTime: string,
  endTime: string,
  durationMin: number,
  groupId: string,
  count: number
) {
  return buildRecurringInstances(startDate, startTime, endTime, durationMin, groupId, count, DEFAULT_RECURRENCE_DAYS);
}

export async function extendExpiringSeries(teacherId: string) {
  const thresholdStr = kyivDateOffset(EXTEND_THRESHOLD_DAYS);

  const groups = await prisma.availabilitySlot.groupBy({
    by: ["recurringGroupId"],
    where: { teacherId, isRecurring: true, isActive: true, recurringGroupId: { not: null } },
    _max: { date: true },
  });

  for (const g of groups) {
    if (!g.recurringGroupId || !g._max.date) continue;
    if (g._max.date > thresholdStr) continue; // still plenty of future instances

    const last = await prisma.availabilitySlot.findFirst({
      where: {
        teacherId,
        recurringGroupId: g.recurringGroupId,
        date: g._max.date,
        isActive: true,
      },
      include: { groupStudents: { select: { studentId: true } }, student: { select: { isArchived: true } } },
    });
    if (!last) continue;
    // Don't keep extending an individual series whose student was archived.
    if (last.student?.isArchived) continue;

    const intervalDays = normalizeRecurrenceDays(last.recurrenceIntervalDays);
    const nextDateStr = addDaysToIsoDate(last.date, intervalDays);
    const count = extendInstanceCount(intervalDays);

    const instances = buildRecurringInstances(
      nextDateStr,
      last.startTime,
      last.endTime,
      last.durationMin,
      last.recurringGroupId!,
      count,
      intervalDays
    );
    await prisma.availabilitySlot.createMany({
      data: instances.map((inst) => ({
        teacherId,
        ...inst,
        isGroup: last.isGroup,
        showAsFree: last.showAsFree,
        studentId: last.studentId,
        isActive: true,
      })),
    });

    if (last.isGroup && last.groupStudents.length > 0) {
      const newSlots = await prisma.availabilitySlot.findMany({
        where: {
          teacherId,
          recurringGroupId: last.recurringGroupId!,
          date: { gte: nextDateStr },
          isActive: true,
        },
        select: { id: true },
      });
      if (newSlots.length > 0) {
        await prisma.groupSlotStudent.createMany({
          data: newSlots.flatMap((slot) =>
            last.groupStudents.map((gs) => ({ slotId: slot.id, studentId: gs.studentId }))
          ),
        });
      }
    }
  }
}
