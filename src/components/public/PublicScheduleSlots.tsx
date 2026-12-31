"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  formatRecurrenceBadge,
  formatRecurrencePhrase,
  normalizeRecurrenceDays,
} from "@/lib/recurrence-label";
import { intlLocale, type Locale } from "@/lib/i18n/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  KYIV_TZ,
  convertKyivSlotToTimeZone,
  formatClockInTimeZone,
  formatTimeZoneUtcOffset,
  getTimeZoneOffsetMinutes,
  kyivUtcOffset,
  kyivWallToInstantMs,
} from "@/lib/time";

export interface PublicSlot {
  date: string;
  startTime: string;
  endTime: string;
  durationMin: number;
  isRecurring: boolean;
  recurrenceIntervalDays?: number | null;
  isGroup: boolean;
}

interface DisplaySlot extends PublicSlot {
  originalDate: string;
  originalStartTime: string;
  originalEndTime: string;
}

interface PublicScheduleSlotsProps {
  slots: PublicSlot[];
  locale: Locale;
  labels: Dictionary["publicSchedule"];
  initialKyivOffset: string;
}

function subscribeNothing() {
  return () => {};
}

function getBrowserTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

function getServerNull(): null {
  return null;
}

function subscribeClock(callback: () => void) {
  const id = window.setInterval(callback, 30_000);
  return () => window.clearInterval(id);
}

function getClockBucket(): number {
  return Math.floor(Date.now() / 30_000);
}

function formatDate(dateStr: string, locale: Locale) {
  const d = new Date(dateStr + "T12:00:00Z");
  return d.toLocaleDateString(intlLocale(locale), {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function formatShortDate(dateStr: string, locale: Locale) {
  const d = new Date(dateStr + "T12:00:00Z");
  return d.toLocaleDateString(intlLocale(locale), {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
}

function groupByDate(slots: DisplaySlot[]) {
  const map = new Map<string, DisplaySlot[]>();
  for (const slot of slots) {
    const existing = map.get(slot.date) ?? [];
    existing.push(slot);
    map.set(slot.date, existing);
  }
  return map;
}

export function PublicScheduleSlots({
  slots,
  locale,
  labels,
  initialKyivOffset,
}: PublicScheduleSlotsProps) {
  const [mode, setMode] = useState<"kyiv" | "local">("kyiv");
  const browserTz = useSyncExternalStore(subscribeNothing, getBrowserTimeZone, getServerNull);

  const showSwitcher = useMemo(() => {
    if (!browserTz || browserTz === KYIV_TZ || browserTz === "Europe/Kiev") {
      return false;
    }
    try {
      const now = new Date();
      if (getTimeZoneOffsetMinutes(browserTz, now) !== getTimeZoneOffsetMinutes(KYIV_TZ, now)) {
        return true;
      }
      return slots.some((slot) => {
        const at = new Date(kyivWallToInstantMs(slot.date, slot.startTime));
        return getTimeZoneOffsetMinutes(browserTz, at) !== getTimeZoneOffsetMinutes(KYIV_TZ, at);
      });
    } catch {
      return false;
    }
  }, [browserTz, slots]);

  const clockBucket = useSyncExternalStore(
    showSwitcher ? subscribeClock : subscribeNothing,
    getClockBucket,
    getServerNull
  );

  const nowDate = useMemo(
    () => (clockBucket !== null ? new Date(clockBucket * 30_000) : null),
    [clockBucket]
  );

  const kyivOffset = nowDate ? kyivUtcOffset(nowDate) : initialKyivOffset;
  const localOffset =
    showSwitcher && browserTz && nowDate
      ? formatTimeZoneUtcOffset(browserTz, nowDate)
      : null;
  const nowKyivClock = showSwitcher && nowDate ? formatClockInTimeZone(KYIV_TZ, nowDate) : null;
  const nowLocalClock =
    showSwitcher && browserTz && nowDate ? formatClockInTimeZone(browserTz, nowDate) : null;

  const activeMode = showSwitcher ? mode : "kyiv";

  const { grouped, dates } = useMemo(() => {
    let displaySlots: DisplaySlot[];
    if (activeMode === "local" && browserTz) {
      const converted = slots.map((slot) => {
        const c = convertKyivSlotToTimeZone(
          slot.date,
          slot.startTime,
          slot.endTime,
          slot.durationMin,
          browserTz
        );
        return {
          ...slot,
          date: c.date,
          startTime: c.startTime,
          endTime: c.endTime,
          originalDate: slot.date,
          originalStartTime: slot.startTime,
          originalEndTime: slot.endTime,
          _instant: c.startInstantMs,
        };
      });
      converted.sort((a, b) => a._instant - b._instant);
      displaySlots = converted;
    } else {
      displaySlots = slots.map((slot) => ({
        ...slot,
        originalDate: slot.date,
        originalStartTime: slot.startTime,
        originalEndTime: slot.endTime,
      }));
    }
    const map = groupByDate(displaySlots);
    return { grouped: map, dates: Array.from(map.keys()).sort() };
  }, [slots, activeMode, browserTz]);

  const showLocalOffsetTag = Boolean(localOffset && localOffset !== kyivOffset);

  return (
    <>
      {showSwitcher ? (
        <div className="flex flex-col items-center gap-1.5">
          <div
            className="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 p-0.5 text-xs"
            role="group"
            aria-label={labels.timeZoneLabel}
          >
            <button
              type="button"
              aria-pressed={activeMode === "kyiv"}
              onClick={() => setMode("kyiv")}
              className={`min-h-7 px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                activeMode === "kyiv"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {labels.kyivCity} ({kyivOffset})
            </button>
            <button
              type="button"
              aria-pressed={activeMode === "local"}
              onClick={() => setMode("local")}
              className={`min-h-7 px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                activeMode === "local"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title={browserTz ?? undefined}
            >
              {showLocalOffsetTag ? `${labels.myTimeBtn} (${localOffset})` : labels.myTimeBtn}
            </button>
          </div>

          {activeMode === "kyiv" &&
            nowKyivClock &&
            nowLocalClock &&
            nowKyivClock !== nowLocalClock && (
              <p className="text-center text-xs text-muted-foreground">
                {labels.nowInKyivPrefix} {nowKyivClock} · {labels.yourTimePrefix} {nowLocalClock}
              </p>
            )}

          {activeMode === "local" && (
            <p className="text-center text-xs text-muted-foreground">
              {labels.showingLocalNotePrefix}
              {showLocalOffsetTag ? ` (${localOffset})` : ""} · {labels.specialistTimeNotePrefix}{" "}
              {labels.kyivCity} ({kyivOffset})
            </p>
          )}
        </div>
      ) : (
        <p className="text-center text-xs text-muted-foreground">
          {labels.timeZoneLabel}: {labels.kyivCity} ({kyivOffset})
        </p>
      )}

      <div className="space-y-4">
        {dates.map((date) => (
          <Card key={date} className="border-border/50">
            <CardContent className="p-4">
              <h2 className="text-sm font-semibold text-muted-foreground mb-3 capitalize">
                {formatDate(date, locale)}
              </h2>
              <div className="flex flex-wrap gap-2">
                {grouped.get(date)!.map((slot, i) => {
                  const colors = slot.isGroup
                    ? {
                        card: "bg-purple-50 text-purple-700 border-purple-200",
                        badge: "bg-purple-100 text-purple-700",
                      }
                    : slot.isRecurring
                      ? {
                          card: "bg-emerald-50 text-emerald-700 border-emerald-200",
                          badge: "bg-emerald-100 text-emerald-700",
                        }
                      : {
                          card: "bg-blue-50 text-blue-700 border-blue-200",
                          badge: "bg-blue-100 text-blue-700",
                        };
                  const interval = slot.isRecurring
                    ? normalizeRecurrenceDays(slot.recurrenceIntervalDays)
                    : null;
                  const badgeLabel = slot.isGroup
                    ? "👥"
                    : interval === null
                      ? "1×"
                      : interval === 7
                        ? "🔁"
                        : `🔁 ${formatRecurrencePhrase(interval, locale)}`;
                  const badgeTitle = slot.isGroup
                    ? interval !== null
                      ? `${labels.groupLegend} · ${formatRecurrenceBadge(interval, locale)}`
                      : labels.groupLegend
                    : interval !== null
                      ? formatRecurrenceBadge(interval, locale)
                      : labels.oneTimeLegend;
                  const kyivHint =
                    activeMode === "local"
                      ? slot.originalDate !== slot.date
                        ? `${labels.kyivCity}: ${formatShortDate(slot.originalDate, locale)}, ${slot.originalStartTime} – ${slot.originalEndTime}`
                        : `${labels.kyivCity}: ${slot.originalStartTime} – ${slot.originalEndTime}`
                      : undefined;

                  return (
                    <div
                      key={`${slot.originalDate}-${slot.originalStartTime}-${i}`}
                      className={`px-3 py-2 rounded-lg text-sm font-mono font-medium flex items-center gap-1.5 border ${colors.card}`}
                      title={kyivHint}
                    >
                      <span>
                        {slot.startTime} – {slot.endTime}
                      </span>
                      <span
                        className={`text-[10px] font-sans font-semibold px-1 py-0.5 rounded-sm ${colors.badge}`}
                        title={badgeTitle}
                      >
                        {badgeLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
