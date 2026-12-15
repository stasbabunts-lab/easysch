"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TimeInput } from "@/components/ui/TimeInput";
import { DateInput } from "@/components/ui/DateInput";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Trash2, User, Users, RefreshCw, Calendar, ChevronLeft, ChevronRight, ChevronDown, AlertTriangle, Eye } from "lucide-react";
import {
  DEFAULT_RECURRENCE_DAYS,
  MAX_RECURRENCE_DAYS,
  daysWord,
  formatRecurrenceBadge,
  formatRecurrencePhrase,
  parseRecurrenceDays,
} from "@/lib/recurrence-label";
import { useI18n } from "@/lib/i18n/context";
import { intlLocale, type Locale } from "@/lib/i18n/types";

function sanitizeDaysInput(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "").replace(/^0+/, "");
  if (!digits) return "";
  const parsed = parseInt(digits, 10);
  if (parsed > MAX_RECURRENCE_DAYS) return String(MAX_RECURRENCE_DAYS);
  return String(parsed);
}

function computeEndTime(startTime: string, durationMin: number): string {
  const [h, m] = startTime.split(":").map(Number);
  const total = h * 60 + m + durationMin;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Callback ref that attaches a non-passive wheel listener — handles StrictMode double-invoke */
function useWheelRef(handler: (e: WheelEvent) => void) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  const fnRef = useRef<((e: WheelEvent) => void) | null>(null);
  const elRef = useRef<HTMLInputElement | null>(null);
  return useCallback((el: HTMLInputElement | null) => {
    if (elRef.current && fnRef.current) {
      elRef.current.removeEventListener("wheel", fnRef.current);
      fnRef.current = null;
      elRef.current = null;
    }
    if (!el) return;
    const fn = (e: WheelEvent) => { e.preventDefault(); handlerRef.current(e); };
    el.addEventListener("wheel", fn, { passive: false });
    fnRef.current = fn;
    elRef.current = el;
  }, []);
}

interface StudentInfo { id: string; name: string; createdAt: string | Date }

interface SlotData {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMin: number;
  isRecurring: boolean;
  recurringGroupId: string | null;
  recurrenceIntervalDays: number | null;
  studentId: string | null;
  student: StudentInfo | null;
  isGroup: boolean;
  showAsFree: boolean;
  groupStudents: { studentId: string; student: StudentInfo }[];
}

interface EditState {
  slot: SlotData;
  date: string;
  startTime: string;
  endTime: string;
  durationMin: number;
  durationStr: string;
  studentId: string;
  groupStudentIds: string[];
  showAsFree: boolean;
  applyTo: "one" | "future";
  saving: boolean;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function countCreatedNoun(n: number, noun: NounForms, locale: Locale): string {
  if (locale === "en") {
    return `${n} ${Math.abs(n) === 1 ? noun.nom : noun.plural}`;
  }
  const mod100 = Math.abs(n) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${n} ${noun.genPl}`;
  if (mod10 === 1) return `${n} ${noun.acc}`;
  if (mod10 >= 2 && mod10 <= 4) return `${n} ${locale === "ru" ? noun.gen : noun.plural}`;
  return `${n} ${noun.genPl}`;
}

function timeToMin(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/** Declined forms of the teacher's word for a meeting (see lib/lesson-noun). */
export interface NounForms {
  nom: string;
  gen: string;
  acc: string;
  plural: string;
  genPl: string;
  weeklyNom: string;
  weeklyInstr: string;
  oneTimeNom: string;
  oneTimeInstr: string;
  thisAcc: string;
  thisGen: string;
}

const DEFAULT_NOUN: NounForms = {
  nom: "заняття", gen: "заняття", acc: "заняття", plural: "заняття", genPl: "занять",
  weeklyNom: "щотижневе", weeklyInstr: "щотижневим", oneTimeNom: "разове", oneTimeInstr: "разовим", thisAcc: "це заняття", thisGen: "цього заняття",
};

interface Props {
  students: StudentInfo[];
  weekStartsMonday: boolean;
  showStudentPhone: boolean;
  noun?: NounForms;
}

// Local calendar date "YYYY-MM-DD". Must NOT use toISOString() — that serializes in UTC.
function isoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Monday of the week containing `date` (week starts Mon). */
function startOfWeekMonday(date: Date) {
  const day = date.getDay(); // 0=Sun..6=Sat
  return addDays(date, day === 0 ? -6 : 1 - day);
}

function formatDayLabel(dateStr: string, locale: Locale) {
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString(intlLocale(locale), { weekday: "long", day: "numeric", month: "long" });
}

function groupByDate(slots: SlotData[]) {
  const map = new Map<string, SlotData[]>();
  for (const s of slots) {
    const arr = map.get(s.date) ?? [];
    arr.push(s);
    map.set(s.date, arr);
  }
  return map;
}

export function ScheduleManager({ students: initialStudents, weekStartsMonday, showStudentPhone, noun = DEFAULT_NOUN }: Props) {
  const { locale, dict } = useI18n();
  const t = dict.schedule;
  const c = dict.common;

  const [students, setStudents] = useState<StudentInfo[]>(initialStudents);
  useEffect(() => { setStudents(initialStudents); }, [initialStudents]);
  const [slots, setSlots] = useState<SlotData[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekOffset, setWeekOffset] = useState(0);

  // Add dialog
  const [addOpen, setAddOpen] = useState(false);
  const [newSlot, setNewSlot] = useState(() => {
    const startTime = "10:00";
    const durationMin = 60;
    return {
      date: isoDate(new Date()),
      startTime,
      endTime: computeEndTime(startTime, durationMin),
      durationMin,
      durationStr: "60",
      isRecurring: false,
      customDaysStr: "",
      isGroup: false,
      studentId: "",
      groupStudentIds: [] as string[],
      showAsFree: false,
    };
  });
  const [adding, setAdding] = useState(false);

  // Wheel refs for add dialog
  const dateRef = useWheelRef((e) => {
    setNewSlot((s) => {
      const d = new Date(s.date + "T12:00:00");
      d.setDate(d.getDate() + (e.deltaY < 0 ? 1 : -1));
      return { ...s, date: isoDate(d) };
    });
  });

  const startTimeRef = useWheelRef((e) => {
    setNewSlot((s) => {
      const [h, m] = s.startTime.split(":").map(Number);
      const newH = (h + (e.deltaY < 0 ? 1 : -1) + 24) % 24;
      const newStart = `${String(newH).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      return { ...s, startTime: newStart, endTime: computeEndTime(newStart, s.durationMin) };
    });
  });

  const durationRef = useWheelRef((e) => {
    setNewSlot((s) => {
      const newDur = Math.max(10, s.durationMin + (e.deltaY < 0 ? 10 : -10));
      return { ...s, durationMin: newDur, durationStr: String(newDur), endTime: computeEndTime(s.startTime, newDur) };
    });
  });

  // Unified edit dialog state
  const [editState, setEditState] = useState<EditState | null>(null);

  // Wheel refs for edit dialog
  const editDateRef = useWheelRef((e) => {
    setEditState((s) => {
      if (!s) return s;
      const d = new Date(s.date + "T12:00:00");
      d.setDate(d.getDate() + (e.deltaY < 0 ? 1 : -1));
      return { ...s, date: isoDate(d) };
    });
  });

  const editStartTimeRef = useWheelRef((e) => {
    setEditState((s) => {
      if (!s) return s;
      const [h, m] = s.startTime.split(":").map(Number);
      const newH = (h + (e.deltaY < 0 ? 1 : -1) + 24) % 24;
      const newStart = `${String(newH).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      return { ...s, startTime: newStart, endTime: computeEndTime(newStart, s.durationMin) };
    });
  });

  const editDurationRef = useWheelRef((e) => {
    setEditState((s) => {
      if (!s) return s;
      const newDur = Math.max(10, s.durationMin + (e.deltaY < 0 ? 10 : -10));
      return { ...s, durationMin: newDur, durationStr: String(newDur), endTime: computeEndTime(s.startTime, newDur) };
    });
  });

  // Delete confirm dialog
  const [deleteSlot, setDeleteSlot] = useState<SlotData | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Recurring toggle confirm
  const [toggleSlot, setToggleSlot] = useState<SlotData | null>(null);
  const [toggleCustomDaysStr, setToggleCustomDaysStr] = useState("");
  const [toggling, setToggling] = useState(false);

  // Past days collapse (only on current window)
  const [pastCollapsed, setPastCollapsed] = useState(true);

  const loadSlots = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/schedule");
      if (res.ok) setSlots(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadSlots(); }, [loadSlots]);

  const handleStudentCreated = useCallback((student: StudentInfo) => {
    setStudents((prev) => [...prev, student]);
  }, []);

  const windowBase = weekStartsMonday ? startOfWeekMonday(new Date()) : new Date();
  const windowStart = addDays(windowBase, weekOffset * 7);
  const windowEnd = addDays(windowStart, 6);
  const windowStartStr = isoDate(windowStart);
  const windowEndStr = isoDate(windowEnd);

  const visibleSlots = slots.filter(
    (s) => s.date >= windowStartStr && s.date <= windowEndStr
  );
  const grouped = groupByDate(visibleSlots);

  const allDates: string[] = [];
  for (let i = 0; i < 7; i++) {
    allDates.push(isoDate(addDays(windowStart, i)));
  }

  // ── Add slot ─────────────────────────────────────────────────────────
  const customDays = parseRecurrenceDays(newSlot.customDaysStr);
  const effectiveIsRecurring = newSlot.isRecurring || customDays !== null;
  const effectiveIntervalDays = customDays ?? DEFAULT_RECURRENCE_DAYS;

  async function handleAdd() {
    setAdding(true);
    try {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: newSlot.date,
          startTime: newSlot.startTime,
          endTime: newSlot.endTime,
          durationMin: newSlot.durationMin,
          isRecurring: effectiveIsRecurring,
          ...(effectiveIsRecurring ? { recurrenceIntervalDays: effectiveIntervalDays } : {}),
          isGroup: newSlot.isGroup,
          studentId: newSlot.isGroup ? null : (newSlot.studentId || null),
          studentIds: newSlot.isGroup ? newSlot.groupStudentIds : undefined,
          showAsFree: newSlot.isGroup ? newSlot.showAsFree : false,
        }),
      });
      if (!res.ok) throw new Error();
      const created: SlotData[] = await res.json();
      setSlots((prev) => [...prev, ...created]);
      setAddOpen(false);
      toast.success(
        effectiveIsRecurring
          ? effectiveIntervalDays === DEFAULT_RECURRENCE_DAYS
            ? `${t.createdPrefix} ${countCreatedNoun(created.length, noun, locale)} (${t.threeMonths})`
            : `${t.createdPrefix} ${countCreatedNoun(created.length, noun, locale)} (${formatRecurrencePhrase(effectiveIntervalDays, locale)})`
          : locale === "ru"
            ? cap(t.addedSuffix)
            : `${cap(noun.acc)} ${t.addedSuffix}`
      );
    } catch {
      toast.error(t.addError);
    } finally {
      setAdding(false);
    }
  }

  // ── Toggle recurring ─────────────────────────────────────────────────
  async function confirmToggle() {
    if (!toggleSlot) return;
    setToggling(true);
    const willBeRecurring = !toggleSlot.isRecurring;
    const toggleIntervalDays = parseRecurrenceDays(toggleCustomDaysStr) ?? DEFAULT_RECURRENCE_DAYS;
    try {
      const res = await fetch(`/api/schedule/${toggleSlot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          willBeRecurring
            ? { isRecurring: true, recurrenceIntervalDays: toggleIntervalDays }
            : { isRecurring: false }
        ),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (willBeRecurring) {
        setSlots((prev) => [
          ...prev.filter((s) => s.id !== toggleSlot.id),
          ...data.slots,
        ]);
        toast.success(
          toggleIntervalDays === DEFAULT_RECURRENCE_DAYS
            ? `${t.createdPrefix} ${data.slots.length} ${t.weeklyGenPl} ${noun.genPl}`
            : `${t.createdPrefix} ${countCreatedNoun(data.slots.length, noun, locale)} (${formatRecurrencePhrase(toggleIntervalDays, locale)})`
        );
      } else {
        setSlots((prev) =>
          prev.map((s) =>
            s.id === toggleSlot.id
              ? { ...s, isRecurring: false, recurringGroupId: null, recurrenceIntervalDays: null }
              : s
          )
        );
        toast.success(`${cap(noun.nom)} ${t.nowOneTimeMid} ${noun.oneTimeNom}`);
      }
      setToggleSlot(null);
      setToggleCustomDaysStr("");
    } catch {
      toast.error(t.changeError);
    } finally {
      setToggling(false);
    }
  }

  // ── Delete ───────────────────────────────────────────────────────────
  async function confirmDelete(mode: "one" | "future") {
    if (!deleteSlot) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/schedule/${deleteSlot.id}?mode=${mode}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (mode === "future" && data.groupId) {
        setSlots((prev) =>
          prev
            .filter((s) => !(s.recurringGroupId === data.groupId && s.date >= deleteSlot.date))
            .map((s) =>
              s.recurringGroupId === data.groupId
                ? { ...s, isRecurring: false, recurringGroupId: null, recurrenceIntervalDays: null }
                : s
            )
        );
        toast.success(
          locale === "ru"
            ? `Удалено: ${noun.thisAcc} и все будущие`
            : `${t.deletedFuturePrefix} ${noun.plural} ${t.deletedSuffix}`
        );
      } else {
        setSlots((prev) => prev.filter((s) => s.id !== data.id));
        toast.success(locale === "ru" ? "Удалено" : `${cap(noun.acc)} ${t.deletedSuffix}`);
      }
      setDeleteSlot(null);
    } catch {
      toast.error(c.deleteError);
    } finally {
      setDeleting(false);
    }
  }

  // ── Unified edit ─────────────────────────────────────────────────────
  function openEdit(slot: SlotData) {
    setEditState({
      slot,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      durationMin: slot.durationMin,
      durationStr: String(slot.durationMin),
      studentId: slot.studentId ?? "",
      groupStudentIds: slot.groupStudents.map((gs) => gs.studentId),
      showAsFree: slot.showAsFree,
      applyTo: slot.isRecurring ? "future" : "one",
      saving: false,
    });
  }

  async function confirmEdit() {
    if (!editState) return;
    setEditState((s) => s && { ...s, saving: true });
    try {
      const body: Record<string, unknown> = {
        applyTo: editState.applyTo,
        ...(editState.applyTo === "one" ? { date: editState.date } : {}),
        startTime: editState.startTime,
        endTime: editState.endTime,
        durationMin: editState.durationMin,
        showAsFree: editState.showAsFree,
      };
      if (!editState.slot.isGroup) {
        body.studentId = editState.studentId || null;
      } else {
        body.groupStudentIds = editState.groupStudentIds;
      }
      const res = await fetch(`/api/schedule/${editState.slot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setSlots((prev) => {
        let next = [...prev];
        for (const updated of data.slots) {
          next = next.map((s) => (s.id === updated.id ? updated : s));
        }
        return next;
      });
      toast.success(c.saved);
      setEditState(null);
    } catch {
      toast.error(c.saveError);
      setEditState((s) => s && { ...s, saving: false });
    }
  }

  // ── Sort students by last activity desc ──────────────────────────────
  const sortedStudents = [...students].sort((a, b) => {
    const lastSlot = (s: StudentInfo) =>
      slots
        .filter((sl) => sl.studentId === s.id || sl.groupStudents?.some((gs) => gs.studentId === s.id))
        .map((sl) => sl.date)
        .sort()
        .at(-1) ?? null;
    const keyA = lastSlot(a) ?? new Date(a.createdAt).toISOString().slice(0, 10);
    const keyB = lastSlot(b) ?? new Date(b.createdAt).toISOString().slice(0, 10);
    return keyB.localeCompare(keyA);
  });

  // ── Conflict detection ────────────────────────────────────────────────
  const conflictSlots = useMemo(() => {
    if (!newSlot.date || !newSlot.startTime || !newSlot.endTime) return [];
    const newStart = timeToMin(newSlot.startTime);
    const newEnd = timeToMin(newSlot.endTime);
    return slots.filter(
      (s) =>
        s.date === newSlot.date &&
        timeToMin(s.startTime) < newEnd &&
        timeToMin(s.endTime) > newStart
    );
  }, [slots, newSlot.date, newSlot.startTime, newSlot.endTime]);

  const dateLoc = intlLocale(locale);

  // ── Render ────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" onClick={() => setWeekOffset((o) => o - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium flex-1 text-center sm:min-w-[200px]">
            {new Date(windowStartStr + "T12:00:00").toLocaleDateString(dateLoc, { day: "numeric", month: "long" })}
            {" – "}
            {new Date(windowEndStr + "T12:00:00").toLocaleDateString(dateLoc, { day: "numeric", month: "long" })}
          </span>
          <Button size="icon" variant="outline" onClick={() => setWeekOffset((o) => o + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          {weekOffset !== 0 && (
            <Button variant="ghost" size="sm" onClick={() => setWeekOffset(0)} className="text-xs">
              {t.todayBtn}
            </Button>
          )}
        </div>
        <Button onClick={() => setAddOpen(true)} size="sm" className="w-full sm:w-auto">
          <Plus className="h-4 w-4 mr-1" /> {t.addBtnPrefix} {noun.acc}
        </Button>
      </div>

      {/* Days */}
      {loading ? (
        <div className="text-center py-12 text-muted-foreground text-sm">{c.loading}</div>
      ) : (
        <div className="space-y-2">
          {(() => {
            const todayStr = isoDate(new Date());
            const isCurrentWindow = weekOffset === 0;
            const pastDates = isCurrentWindow ? allDates.filter((d) => d < todayStr) : [];
            const activeDates = isCurrentWindow ? allDates.filter((d) => d >= todayStr) : allDates;

            const renderDayCard = (date: string, dimmed = false) => {
              const daySlots = (grouped.get(date) ?? []).sort((a, b) =>
                a.startTime.localeCompare(b.startTime)
              );
              const isToday = date === todayStr;
              return (
                <div key={date} className={`rounded-xl border border-border/40 bg-card ${dimmed ? "opacity-50" : ""}`}>
                  <div className="px-4 py-2.5 border-b border-border/30 flex items-center gap-2">
                    <span className="text-sm font-semibold capitalize text-muted-foreground">
                      {formatDayLabel(date, locale)}
                    </span>
                    {isToday && (
                      <span className="text-[10px] font-bold bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full">
                        {t.todayBadge}
                      </span>
                    )}
                  </div>
                  <div className="p-2 space-y-1.5">
                    {daySlots.length === 0 ? (
                      <p className="text-xs text-muted-foreground/50 px-2 py-1">{t.noSlotsPrefix} {noun.genPl}</p>
                    ) : (
                      daySlots.map((slot) => (
                        <SlotRow
                          key={slot.id}
                          slot={slot}
                          onClick={() => openEdit(slot)}
                          onDelete={() => setDeleteSlot(slot)}
                          onToggleRecurring={() => { setToggleCustomDaysStr(""); setToggleSlot(slot); }}
                          weeklyInstr={noun.weeklyInstr}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            };

            if (weekStartsMonday) {
              return <>{allDates.map((d) => renderDayCard(d, d < todayStr))}</>;
            }

            return (
              <>
                {pastDates.length > 0 && (
                  <div className="rounded-xl border border-border/30 bg-muted/20 overflow-hidden">
                    <button
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-left hover:bg-muted/40 transition-colors"
                      onClick={() => setPastCollapsed((v) => !v)}
                    >
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-muted-foreground/60 transition-transform duration-200 ${
                          pastCollapsed ? "-rotate-90" : ""
                        }`}
                      />
                      <span className="text-xs font-medium text-muted-foreground/70">
                        {t.pastDaysTitle}
                      </span>
                      <span className="ml-auto text-[10px] text-muted-foreground/50">
                        {pastDates.length} {daysWord(pastDates.length, locale)}
                      </span>
                    </button>
                    {!pastCollapsed && (
                      <div className="px-2 pb-2 space-y-1.5 border-t border-border/20">
                        {pastDates.map((d) => renderDayCard(d))}
                      </div>
                    )}
                  </div>
                )}

                {activeDates.map((d) => renderDayCard(d))}
              </>
            );
          })()}
        </div>
      )}

      {/* ── Add Dialog ── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>{t.addBtnPrefix} {noun.acc}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs">
                {t.dateLabel}{" "}
                <span className="text-muted-foreground font-normal">
                  ({new Date(newSlot.date + "T12:00:00").toLocaleDateString(dateLoc, { weekday: "long" })})
                </span>
              </Label>
              <DateInput
                ref={dateRef}
                value={newSlot.date}
                onChange={(e) => setNewSlot((s) => ({ ...s, date: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <div className="flex gap-2">
                <div className="flex-1 space-y-1.5">
                  <Label className="text-xs">{t.startLabel}</Label>
                  <TimeInput
                    ref={startTimeRef}
                    value={newSlot.startTime}
                    onChange={(e) => setNewSlot((s) => {
                      const newStart = e.target.value;
                      return { ...s, startTime: newStart, endTime: computeEndTime(newStart, s.durationMin) };
                    })}
                  />
                </div>
                <div className="w-24 space-y-1.5">
                  <Label className="text-xs">{c.minLabel}</Label>
                  <Input
                    ref={durationRef}
                    type="text"
                    inputMode="numeric"
                    value={newSlot.durationStr}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, "");
                      setNewSlot((s) => {
                        const parsed = parseInt(raw, 10);
                        if (!isNaN(parsed) && parsed >= 10) {
                          return { ...s, durationStr: raw, durationMin: parsed, endTime: computeEndTime(s.startTime, parsed) };
                        }
                        return { ...s, durationStr: raw };
                      });
                    }}
                    onBlur={() => setNewSlot((s) => {
                      const parsed = parseInt(s.durationStr, 10);
                      const clamped = isNaN(parsed) || parsed < 10 ? 60 : parsed;
                      return { ...s, durationMin: clamped, durationStr: String(clamped), endTime: computeEndTime(s.startTime, clamped) };
                    })}
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label className="text-xs text-muted-foreground">{t.endLabel}</Label>
                  <div className="h-9 flex items-center px-3 rounded-md border border-border/40 bg-muted/30 text-sm font-mono text-muted-foreground">
                    {newSlot.endTime}
                  </div>
                </div>
              </div>
              {conflictSlots.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-amber-600 pt-0.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {t.overlapsWith}{" "}
                    {conflictSlots.map((s) => {
                      const name = s.isGroup
                        ? `${t.groupWith} (${s.groupStudents.map((g) => g.student.name).join(", ")})`
                        : (s.student?.name ?? t.freeSlotGen);
                      return `${name} (${s.startTime}–${s.endTime})`;
                    }).join(", ")}
                  </span>
                </div>
              )}
            </div>
            {/* Group / single toggle */}
            <div className="flex rounded-lg border border-border/50 overflow-hidden">
              <button
                type="button"
                onClick={() => setNewSlot((s) => ({ ...s, isGroup: false }))}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium transition-colors ${
                  !newSlot.isGroup ? "bg-primary text-primary-foreground" : "hover:bg-muted/50 text-muted-foreground"
                }`}
              >
                <User className="h-3.5 w-3.5" /> {t.individual}
              </button>
              <button
                type="button"
                onClick={() => setNewSlot((s) => ({ ...s, isGroup: true, studentId: "" }))}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium transition-colors border-l border-border/50 ${
                  newSlot.isGroup ? "bg-primary text-primary-foreground" : "hover:bg-muted/50 text-muted-foreground"
                }`}
              >
                <Users className="h-3.5 w-3.5" /> {t.groupType}
              </button>
            </div>
            {newSlot.isGroup ? (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t.groupClientsLabel} ({c.optional})</Label>
                  <MultiStudentPicker
                    value={newSlot.groupStudentIds}
                    onChange={(ids) => setNewSlot((s) => ({ ...s, groupStudentIds: ids }))}
                    students={sortedStudents}
                  />
                </div>
                <label className="flex items-center gap-3 cursor-pointer rounded-lg border border-border/50 px-4 py-3 hover:bg-muted/50 transition-colors">
                  <input
                    type="checkbox"
                    checked={newSlot.showAsFree}
                    onChange={(e) => setNewSlot((s) => ({ ...s, showAsFree: e.target.checked }))}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <div>
                    <p className="text-sm font-medium">{t.showAsFreeTitle}</p>
                    <p className="text-xs text-muted-foreground">{t.showAsFreeDesc}</p>
                  </div>
                  <Eye className={`h-4 w-4 ml-auto ${newSlot.showAsFree ? "text-primary" : "text-muted-foreground/40"}`} />
                </label>
              </>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs">{t.clientLabel} ({c.optional})</Label>
                <StudentPicker
                  value={newSlot.studentId}
                  onChange={(id) => setNewSlot((s) => ({ ...s, studentId: id }))}
                  students={sortedStudents}
                  onCreate={handleStudentCreated}
                  showStudentPhone={showStudentPhone}
                  priceLabel={`${t.pricePrefix} ${noun.gen}`}
                />
              </div>
            )}
            {/* Recurrence: Weekly or Every N days */}
            <div className="rounded-lg border border-border/50 overflow-hidden">
              <label className="flex items-center gap-3 cursor-pointer px-4 py-3 hover:bg-muted/50 transition-colors">
                <input
                  type="checkbox"
                  checked={newSlot.isRecurring}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setNewSlot((s) => ({
                      ...s,
                      isRecurring: checked,
                      ...(checked ? { customDaysStr: "" } : {}),
                    }));
                  }}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <div>
                  <p className="text-sm font-medium">{t.weeklyTitle}</p>
                  <p className="text-xs text-muted-foreground">{t.weeklyDesc}</p>
                </div>
                <RefreshCw className={`h-4 w-4 ml-auto shrink-0 ${newSlot.isRecurring ? "text-emerald-500" : "text-muted-foreground/40"}`} />
              </label>
              <div className={`border-t border-border/50 px-4 py-2.5 transition-colors ${customDays !== null ? "bg-emerald-50/40" : ""}`}>
                <div className="flex items-center gap-2">
                  <Label htmlFor="custom-recurrence-days" className="text-sm font-medium shrink-0">
                    {t.everyLabel}
                  </Label>
                  <Input
                    id="custom-recurrence-days"
                    type="text"
                    inputMode="numeric"
                    placeholder="—"
                    value={newSlot.customDaysStr}
                    onChange={(e) => {
                      const clean = sanitizeDaysInput(e.target.value);
                      setNewSlot((s) => ({
                        ...s,
                        customDaysStr: clean,
                        ...(clean ? { isRecurring: false } : {}),
                      }));
                    }}
                    className="w-16 h-8 text-center text-sm"
                  />
                  <span className="text-sm text-muted-foreground">
                    {customDays !== null ? daysWord(customDays, locale) : daysWord(5, locale)}
                  </span>
                  <RefreshCw className={`h-4 w-4 ml-auto shrink-0 ${customDays !== null ? "text-emerald-500" : "text-muted-foreground/40"}`} />
                </div>
                {customDays !== null && (
                  <p className="text-xs text-muted-foreground mt-1.5">
                    {t.repeatsPrefix} {formatRecurrencePhrase(customDays, locale)} {t.autoExtendsSuffix}
                  </p>
                )}
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button onClick={handleAdd} disabled={adding} className="flex-1">
                {adding ? t.creating : effectiveIsRecurring ? t.createSeries : t.create}
              </Button>
              <Button variant="outline" onClick={() => setAddOpen(false)}>{c.cancel}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Toggle Recurring Confirm ── */}
      <Dialog open={!!toggleSlot} onOpenChange={(o) => { if (!o) { setToggleSlot(null); setToggleCustomDaysStr(""); } }}>
        <DialogContent className="sm:max-w-sm">
          {(() => {
            const toggleCustomDays = parseRecurrenceDays(toggleCustomDaysStr);
            const isCustomToggle = toggleCustomDays !== null && toggleCustomDays !== DEFAULT_RECURRENCE_DAYS;
            return (
              <>
                <DialogHeader>
                  <DialogTitle>
                    {toggleSlot?.isRecurring
                      ? `${t.makeQuestionPrefix} ${noun.oneTimeInstr}?`
                      : isCustomToggle
                        ? `${t.repeatQuestionPrefix} ${formatRecurrencePhrase(toggleCustomDays, locale)}?`
                        : `${t.makeQuestionPrefix} ${noun.weeklyInstr}?`}
                  </DialogTitle>
                </DialogHeader>
                {toggleSlot && (
                  <div className="space-y-4 pt-2">
                    <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm">
                      <p className="font-medium">{formatDayLabel(toggleSlot.date, locale)}</p>
                      <p className="text-muted-foreground">{toggleSlot.startTime} – {toggleSlot.endTime}</p>
                    </div>
                    {toggleSlot.isRecurring ? (
                      <p className="text-sm text-muted-foreground">
                        {locale === "ru"
                          ? `Отвязать ${noun.thisAcc} от серии и сделать ${noun.oneTimeInstr}.`
                          : locale === "en"
                            ? `Detach ${noun.thisAcc} from the series and make it ${noun.oneTimeInstr}.`
                            : `${cap(noun.acc)} ${t.detachConfirmMid} ${noun.oneTimeInstr}.`}
                      </p>
                    ) : (
                      <>
                        <p className="text-sm text-muted-foreground">
                          {isCustomToggle ? (
                            <>
                              {cap(noun.nom)} {t.willRepeatMid} <strong>{formatRecurrencePhrase(toggleCustomDays, locale)}</strong> {t.autoExtendsSuffix}.
                            </>
                          ) : (
                            <>
                              {cap(noun.nom)} {t.willBecomeMid} <strong>{noun.weeklyInstr}</strong> {t.willRepeatRegularly}
                            </>
                          )}
                        </p>
                        <div className="flex items-center gap-2 rounded-lg border border-border/50 px-3 py-2">
                          <Label htmlFor="toggle-recurrence-days" className="text-xs font-medium shrink-0">
                            {t.orEveryLabel}
                          </Label>
                          <Input
                            id="toggle-recurrence-days"
                            type="text"
                            inputMode="numeric"
                            placeholder="7"
                            value={toggleCustomDaysStr}
                            onChange={(e) => setToggleCustomDaysStr(sanitizeDaysInput(e.target.value))}
                            className="w-16 h-8 text-center text-sm"
                          />
                          <span className="text-xs text-muted-foreground">
                            {toggleCustomDays !== null ? daysWord(toggleCustomDays, locale) : daysWord(5, locale)}
                          </span>
                        </div>
                      </>
                    )}
                    <div className="flex gap-2">
                      <Button onClick={confirmToggle} disabled={toggling} className="flex-1">
                        {toggling ? "..." : t.confirm}
                      </Button>
                      <Button variant="outline" onClick={() => { setToggleSlot(null); setToggleCustomDaysStr(""); }}>{c.cancel}</Button>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirm Dialog ── */}
      <Dialog open={!!deleteSlot} onOpenChange={(o) => !o && setDeleteSlot(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>{t.deleteTitlePrefix} {noun.acc}</DialogTitle></DialogHeader>
          {deleteSlot && (
            <div className="space-y-4 pt-2">
              <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm">
                <p className="font-medium">{formatDayLabel(deleteSlot.date, locale)}</p>
                <p className="text-muted-foreground">{deleteSlot.startTime} – {deleteSlot.endTime}</p>
                {deleteSlot.student && (
                  <p className="text-muted-foreground">{t.clientLabel}: {deleteSlot.student.name}</p>
                )}
              </div>
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  disabled={deleting}
                  onClick={() => confirmDelete("one")}
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  {t.deleteOnlyPrefix} {noun.thisAcc}
                </Button>
                {deleteSlot.isRecurring && (
                  <Button
                    variant="destructive"
                    className="w-full justify-start"
                    disabled={deleting}
                    onClick={() => confirmDelete("future")}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    {t.deleteThisAndFuture}
                  </Button>
                )}
              </div>
              <Button variant="ghost" onClick={() => setDeleteSlot(null)} className="w-full">
                {c.cancel}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Unified Edit Dialog ── */}
      <Dialog open={!!editState} onOpenChange={(o) => !o && setEditState(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>{t.editTitlePrefix} {noun.acc}</DialogTitle></DialogHeader>
          {editState && (
            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className={`text-xs ${editState.applyTo === "future" ? "text-muted-foreground/50" : ""}`}>
                  {t.dateLabel}{" "}
                  {editState.applyTo === "one" ? (
                    <span className="text-muted-foreground font-normal">
                      ({new Date(editState.date + "T12:00:00").toLocaleDateString(dateLoc, { weekday: "long" })})
                    </span>
                  ) : (
                    <span className="text-muted-foreground/50 font-normal">{t.dateDisabledHint}</span>
                  )}
                </Label>
                <DateInput
                  ref={editDateRef}
                  value={editState.date}
                  disabled={editState.applyTo === "future"}
                  onChange={(e) => setEditState((s) => s && { ...s, date: e.target.value })}
                  className={editState.applyTo === "future" ? "opacity-40 cursor-not-allowed" : ""}
                />
              </div>
              {/* Time */}
              <div className="flex gap-2">
                <div className="flex-1 space-y-1.5">
                  <Label className="text-xs">{t.startLabel}</Label>
                  <TimeInput
                    ref={editStartTimeRef}
                    value={editState.startTime}
                    onChange={(e) => setEditState((s) => {
                      if (!s) return s;
                      const newStart = e.target.value;
                      return { ...s, startTime: newStart, endTime: computeEndTime(newStart, s.durationMin) };
                    })}
                  />
                </div>
                <div className="w-24 space-y-1.5">
                  <Label className="text-xs">{c.minLabel}</Label>
                  <Input
                    ref={editDurationRef}
                    type="text"
                    inputMode="numeric"
                    value={editState.durationStr}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, "");
                      setEditState((s) => {
                        if (!s) return s;
                        const parsed = parseInt(raw, 10);
                        if (!isNaN(parsed) && parsed >= 10) {
                          return { ...s, durationStr: raw, durationMin: parsed, endTime: computeEndTime(s.startTime, parsed) };
                        }
                        return { ...s, durationStr: raw };
                      });
                    }}
                    onBlur={() => setEditState((s) => {
                      if (!s) return s;
                      const parsed = parseInt(s.durationStr, 10);
                      const clamped = isNaN(parsed) || parsed < 10 ? 60 : parsed;
                      return { ...s, durationMin: clamped, durationStr: String(clamped), endTime: computeEndTime(s.startTime, clamped) };
                    })}
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label className="text-xs text-muted-foreground">{t.endLabel}</Label>
                  <div className="h-9 flex items-center px-3 rounded-md border border-border/40 bg-muted/30 text-sm font-mono text-muted-foreground">
                    {editState.endTime}
                  </div>
                </div>
              </div>
              {/* Students */}
              {editState.slot.isGroup ? (
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {t.attendeesLabel}{" "}
                    <span className="text-muted-foreground font-normal">
                      {t.onlyForPrefix} {noun.thisGen}
                    </span>
                  </Label>
                  <MultiStudentPicker
                    value={editState.groupStudentIds}
                    onChange={(ids) => setEditState((s) => s && { ...s, groupStudentIds: ids })}
                    students={sortedStudents}
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label className="text-xs">{t.clientLabel}</Label>
                  <StudentPicker
                    value={editState.studentId}
                    onChange={(id) => setEditState((s) => s && { ...s, studentId: id })}
                    students={sortedStudents}
                    onCreate={handleStudentCreated}
                    showStudentPhone={showStudentPhone}
                    priceLabel={`${t.pricePrefix} ${noun.gen}`}
                  />
                </div>
              )}
              {/* showAsFree — group only */}
              {editState.slot.isGroup && (
                <label className="flex items-center gap-3 cursor-pointer rounded-lg border border-border/50 px-4 py-3 hover:bg-muted/50 transition-colors">
                  <input
                    type="checkbox"
                    checked={editState.showAsFree}
                    onChange={(e) => setEditState((s) => s && { ...s, showAsFree: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <div>
                    <p className="text-sm font-medium">{t.showAsFreeTitle}</p>
                    <p className="text-xs text-muted-foreground">{t.showAsFreeDesc}</p>
                  </div>
                  <Eye className={`h-4 w-4 ml-auto ${editState.showAsFree ? "text-primary" : "text-muted-foreground/40"}`} />
                </label>
              )}
              {/* applyTo — recurring only */}
              {editState.slot.isRecurring && (
                <div className="space-y-2">
                  <Label className="text-xs">
                    {t.applyToLabel}{" "}
                    <span className="text-muted-foreground font-normal">
                      ({formatRecurrencePhrase(editState.slot.recurrenceIntervalDays, locale)})
                    </span>
                  </Label>
                  <div className="flex gap-2">
                    {(["one", "future"] as const).map((v) => (
                      <button
                        key={v}
                        onClick={() => setEditState((s) => s && { ...s, applyTo: v })}
                        className={`flex-1 text-sm py-2 rounded-lg border transition-colors ${
                          editState.applyTo === v
                            ? "border-primary bg-primary/10 text-primary font-medium"
                            : "border-border/50 text-muted-foreground hover:border-border"
                        }`}
                      >
                        {v === "one" ? t.applyOne : t.applyFuture}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <Button onClick={confirmEdit} disabled={editState.saving} className="flex-1">
                  {editState.saving ? c.saving : c.save}
                </Button>
                <Button variant="outline" onClick={() => setEditState(null)}>{c.cancel}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Student picker with search ────────────────────────────────────────────────

function StudentPicker({ value, onChange, students, onCreate, showStudentPhone, priceLabel }: {
  value: string;
  onChange: (id: string) => void;
  students: StudentInfo[];
  onCreate?: (student: StudentInfo) => void;
  showStudentPhone?: boolean;
  priceLabel?: string;
}) {
  const { locale, dict } = useI18n();
  const t = dict.schedule;
  const c = dict.common;

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const [creating, setCreating] = useState(false);
  const [cName, setCName] = useState("");
  const [cPrice, setCPrice] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cSaving, setCSaving] = useState(false);

  const resetCreate = useCallback(() => {
    setCreating(false);
    setCName("");
    setCPrice("");
    setCPhone("");
  }, []);

  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
        resetCreate();
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open, resetCreate]);

  const selected = students.find((s) => s.id === value);
  const sorted = [...students].sort((a, b) => a.name.localeCompare(b.name, intlLocale(locale)));
  const filtered = search
    ? sorted.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()))
    : sorted;

  async function submitCreate() {
    const name = cName.trim();
    const priceNum = Number(cPrice.replace(",", "."));
    if (!name) { toast.error(t.enterNameError); return; }
    if (isNaN(priceNum) || priceNum < 0) { toast.error(t.enterPriceError); return; }
    setCSaving(true);
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          lessonPrice: priceNum,
          phone: showStudentPhone ? (cPhone.trim() || undefined) : undefined,
        }),
      });
      if (!res.ok) throw new Error();
      const student = await res.json();
      onCreate?.({ id: student.id, name: student.name, createdAt: student.createdAt });
      onChange(student.id);
      toast.success(t.clientCreated);
      setOpen(false);
      setSearch("");
      resetCreate();
    } catch {
      toast.error(t.createError);
    } finally {
      setCSaving(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm text-left flex items-center justify-between gap-2 hover:bg-muted/30 transition-colors"
      >
        <span className={selected ? "text-foreground" : "text-muted-foreground"}>
          {selected ? selected.name : t.freeOption}
        </span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-50 w-full mt-1 rounded-md border border-border bg-popover shadow-md overflow-hidden">
          {creating ? (
            <div className="p-3 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">{t.newClientBtn}</p>
              <input
                autoFocus
                type="text"
                placeholder={t.namePlaceholder}
                className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") submitCreate(); if (e.key === "Escape") resetCreate(); }}
              />
              <input
                type="number"
                min="0"
                step="1"
                placeholder={priceLabel}
                className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                value={cPrice}
                onChange={(e) => setCPrice(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") submitCreate(); if (e.key === "Escape") resetCreate(); }}
              />
              {showStudentPhone && (
                <input
                  type="tel"
                  placeholder={t.phonePlaceholder}
                  className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") submitCreate(); if (e.key === "Escape") resetCreate(); }}
                />
              )}
              <div className="flex gap-2 pt-0.5">
                <Button type="button" size="sm" className="flex-1 h-8" disabled={cSaving} onClick={submitCreate}>
                  {cSaving ? t.creating : t.create}
                </Button>
                <Button type="button" size="sm" variant="outline" className="h-8" disabled={cSaving} onClick={resetCreate}>
                  {c.cancel}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                className={`w-full px-3 py-2 text-sm text-left transition-colors hover:bg-muted/50 ${!value ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground"}`}
                onClick={() => { onChange(""); setOpen(false); setSearch(""); }}
              >
                {t.freeOption}
              </button>
              <div className="border-t border-border/40 px-3 py-1.5">
                <input
                  autoFocus
                  type="text"
                  placeholder={t.searchPlaceholder}
                  className="w-full text-sm bg-transparent outline-none placeholder:text-muted-foreground/50 py-0.5"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="border-t border-border/40 max-h-44 overflow-y-auto">
                {filtered.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-muted-foreground">{t.notFound}</p>
                ) : (
                  filtered.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`w-full px-3 py-2 text-sm text-left transition-colors hover:bg-muted/50 ${value === s.id ? "bg-primary/10 text-primary font-medium" : ""}`}
                      onClick={() => { onChange(s.id); setOpen(false); setSearch(""); }}
                    >
                      {s.name}
                    </button>
                  ))
                )}
              </div>
              {onCreate && (
                <button
                  type="button"
                  className="w-full border-t border-border/40 px-3 py-2 text-sm text-left text-primary font-medium hover:bg-primary/5 transition-colors flex items-center gap-1.5"
                  onClick={() => { setCreating(true); setCName(search); }}
                >
                  <Plus className="h-3.5 w-3.5" /> {t.newClientBtn}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Multi-student picker (for group slots) ────────────────────────────────────

function MultiStudentPicker({ value, onChange, students }: {
  value: string[];
  onChange: (ids: string[]) => void;
  students: StudentInfo[];
}) {
  const { locale, dict } = useI18n();
  const t = dict.schedule;

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  const sorted = [...students].sort((a, b) => a.name.localeCompare(b.name, intlLocale(locale)));
  const filtered = search ? sorted.filter((s) => s.name.toLowerCase().includes(search.toLowerCase())) : sorted;

  function toggle(id: string) {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  }

  const selectedNames = students.filter((s) => value.includes(s.id)).map((s) => s.name);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full min-h-9 rounded-md border border-input bg-transparent px-3 py-1.5 text-sm text-left flex items-center justify-between gap-2 hover:bg-muted/30 transition-colors"
      >
        <span className={selectedNames.length > 0 ? "text-foreground" : "text-muted-foreground"}>
          {selectedNames.length > 0 ? selectedNames.join(", ") : t.selectClients}
        </span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-50 w-full mt-1 rounded-md border border-border bg-popover shadow-md overflow-hidden">
          <div className="border-b border-border/40 px-3 py-1.5">
            <input
              autoFocus
              type="text"
              placeholder={t.searchPlaceholder}
              className="w-full text-sm bg-transparent outline-none placeholder:text-muted-foreground/50 py-0.5"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="max-h-44 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-3 py-2 text-sm text-muted-foreground">{t.notFound}</p>
            ) : (
              filtered.map((s) => {
                const checked = value.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`w-full px-3 py-2 text-sm text-left flex items-center gap-2.5 transition-colors hover:bg-muted/50 ${checked ? "bg-primary/5" : ""}`}
                    onClick={() => toggle(s.id)}
                  >
                    <span className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-colors ${checked ? "bg-primary border-primary text-primary-foreground" : "border-border"}`}>
                      {checked && <svg className="h-2.5 w-2.5" viewBox="0 0 10 10" fill="none"><path d="M1.5 5L4 7.5L8.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </span>
                    {s.name}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Slot row component ────────────────────────────────────────────────────────

interface SlotRowProps {
  slot: SlotData;
  onClick: () => void;
  onDelete: () => void;
  onToggleRecurring: () => void;
  weeklyInstr: string;
}

function SlotRow({ slot, onClick, onDelete, onToggleRecurring, weeklyInstr }: SlotRowProps) {
  const { locale, dict } = useI18n();
  const t = dict.schedule;
  const c = dict.common;

  const isRecurring = slot.isRecurring;
  const isGroup = slot.isGroup;
  const hasStudent = isGroup ? slot.groupStudents.length > 0 : !!slot.student;

  const colors = isGroup
    ? { card: "border-purple-200 bg-purple-50/80", bar: "bg-purple-400", badge: "bg-purple-100 text-purple-700 hover:bg-purple-200", text: "text-purple-700", icon: "text-purple-600" }
    : hasStudent
      ? isRecurring
        ? { card: "border-emerald-200 bg-emerald-50/80", bar: "bg-emerald-400", badge: "bg-emerald-100 text-emerald-700 hover:bg-emerald-200", text: "text-emerald-700", icon: "text-emerald-600" }
        : { card: "border-blue-200 bg-blue-50/80", bar: "bg-blue-400", badge: "bg-blue-100 text-blue-700 hover:bg-blue-200", text: "text-blue-700", icon: "text-blue-600" }
      : { card: "border-border/40 bg-muted/30", bar: "bg-muted-foreground/25", badge: "bg-muted text-muted-foreground hover:bg-muted/80", text: "text-muted-foreground", icon: "text-muted-foreground/60" };

  const recurrenceLabel = formatRecurrenceBadge(slot.recurrenceIntervalDays, locale);

  return (
    <div
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 border transition-colors cursor-pointer hover:brightness-95 ${colors.card}`}
      onClick={onClick}
    >
      <div className={`w-1 h-8 rounded-full shrink-0 ${colors.bar}`} />

      <div className="shrink-0 text-center min-w-[90px]">
        <p className="text-sm font-mono font-semibold">
          {slot.startTime} – {slot.endTime}
        </p>
        <p className="text-[10px] text-muted-foreground">{slot.durationMin} {c.minShort}</p>
      </div>

      <div className="flex-1 min-w-0">
        {isGroup ? (
          slot.groupStudents.length > 0 ? (
            <div className="flex items-start gap-1.5">
              <Users className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${colors.icon}`} />
              <span className={`text-sm font-medium leading-snug ${colors.text}`}>
                {slot.groupStudents.map((gs) => gs.student.name).join(", ")}
              </span>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground/50">{t.groupNoClients}</span>
          )
        ) : slot.student ? (
          <div className="flex items-center gap-1.5">
            <User className={`h-3.5 w-3.5 shrink-0 ${colors.icon}`} />
            <span className={`text-sm font-medium truncate ${colors.text}`}>
              {slot.student.name}
            </span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground/50">{t.freeLabel}</span>
        )}
      </div>

      <button
        onClick={(e) => { e.stopPropagation(); onToggleRecurring(); }}
        title={isRecurring ? `${recurrenceLabel} ${t.clickToChangeSuffix}` : `${t.oneTimeTooltipPrefix} ${weeklyInstr}`}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors shrink-0 whitespace-nowrap ${colors.badge}`}
      >
        <RefreshCw className="h-3 w-3 shrink-0" />
        {isRecurring ? recurrenceLabel : t.oneTimeBadge}
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); onDelete(); }}
        className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-white/60 transition-colors shrink-0"
        title={c.delete}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
