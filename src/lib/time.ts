// ── App timezone frame ──────────────────────────────────────────────────────
//
// Every schedule time in this app is Kyiv wall-clock: slots store "YYYY-MM-DD"
// dates and "HH:MM" times as the teacher typed them (Kyiv local), and
// Lesson.scheduledAt is built from those strings, so it holds the wall-clock
// time expressed as UTC. The server runs in UTC, so plain `new Date()` /
// `Date.now()` are 2–3h off from Kyiv and must NOT be compared against slot
// strings or scheduledAt.
//
// These helpers return a "Kyiv wall-clock" frame: a Date whose UTC fields equal
// the current Kyiv local time. Differences between such a Date and scheduledAt
// (also wall-clock-in-UTC) equal the real elapsed time, and slicing date/time
// off it yields the Kyiv calendar day / clock. DST is handled by Intl.
//
// IMPORTANT: real instants — bank transaction times, OAuth token expiry,
// notification `sentAt`, payment `confirmedAt` — are NOT wall-clock; keep using
// real `new Date()` / `Date.now()` for those.

export const KYIV_TZ = "Europe/Kyiv";

interface TemporalZonedDateTimeLike {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  epochMilliseconds: number;
  withTimeZone(tz: string): TemporalZonedDateTimeLike;
  toInstant(): {
    add(duration: { minutes: number }): {
      toZonedDateTimeISO(tz: string): TemporalZonedDateTimeLike;
    };
  };
}

interface TemporalLike {
  ZonedDateTime: {
    from(
      item: string,
      options?: { disambiguation?: "compatible" | "earlier" | "later" | "reject" }
    ): TemporalZonedDateTimeLike;
  };
}

function getNativeTemporal(): TemporalLike | undefined {
  const g = globalThis as unknown as { Temporal?: TemporalLike };
  return g.Temporal?.ZonedDateTime ? g.Temporal : undefined;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function wallPartsInZone(timeZone: string, at: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const p: Record<string, string> = {};
  for (const part of parts) p[part.type] = part.value;
  const hour = p.hour === "24" ? 0 : +p.hour;
  return {
    year: +p.year,
    month: +p.month,
    day: +p.day,
    hour,
    minute: +p.minute,
    second: +p.second,
  };
}

function wallUtcMsInZone(timeZone: string, at: Date): number {
  const p = wallPartsInZone(timeZone, at);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** Current Kyiv wall-clock as a Date whose getTime()/toISOString fields are the Kyiv values. */
export function kyivNow(): Date {
  return new Date(wallUtcMsInZone(KYIV_TZ, new Date()));
}

/** Offset in minutes (east of UTC is positive) for an IANA time zone at the given instant. */
export function getTimeZoneOffsetMinutes(timeZone: string, at: Date = new Date()): number {
  return Math.round((wallUtcMsInZone(timeZone, at) - at.getTime()) / 60_000);
}

/** Format an offset in minutes as "UTC+2", "UTC-5", "UTC+5:30", or "UTC+0". */
export function formatUtcOffset(offsetMin: number): string {
  const sign = offsetMin >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMin);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${pad2(m)}`;
}

/** UTC offset label for an IANA time zone at the given instant, e.g. "UTC+2" or "UTC-5". */
export function formatTimeZoneUtcOffset(timeZone: string, at: Date = new Date()): string {
  return formatUtcOffset(getTimeZoneOffsetMinutes(timeZone, at));
}

/** Kyiv UTC offset label at the given instant, e.g. "UTC+2" (winter) or "UTC+3" (summer). */
export function kyivUtcOffset(at: Date = new Date()): string {
  return formatTimeZoneUtcOffset(KYIV_TZ, at);
}

/** Current 24-hour clock "HH:MM" in the given IANA time zone. */
export function formatClockInTimeZone(timeZone: string, at: Date = new Date()): string {
  const p = wallPartsInZone(timeZone, at);
  return `${pad2(p.hour)}:${pad2(p.minute)}`;
}

/**
 * Convert a Kyiv wall-clock date ("YYYY-MM-DD") + time ("HH:MM") into exact UTC epoch ms,
 * honoring Europe/Kyiv DST rules (compatible disambiguation).
 */
export function kyivWallToInstantMs(date: string, time: string): number {
  const temporal = getNativeTemporal();
  if (temporal) {
    return temporal.ZonedDateTime.from(`${date}T${time}[${KYIV_TZ}]`, {
      disambiguation: "compatible",
    }).epochMilliseconds;
  }

  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const wallMs = Date.UTC(year, month - 1, day, hour, minute, 0);

  const offset1 = wallUtcMsInZone(KYIV_TZ, new Date(wallMs)) - wallMs;
  const guess1 = wallMs - offset1;
  const offset2 = wallUtcMsInZone(KYIV_TZ, new Date(guess1)) - guess1;
  let result = wallMs - offset2;

  // Fall-back overlap: match Temporal "compatible" disambiguation (prefer earlier occurrence).
  if (wallUtcMsInZone(KYIV_TZ, new Date(result)) === wallMs) {
    const earlier = result - 3_600_000;
    if (wallUtcMsInZone(KYIV_TZ, new Date(earlier)) === wallMs) {
      result = earlier;
    }
  }
  return result;
}

export interface ConvertedSlotTime {
  date: string;
  startTime: string;
  endTime: string;
  startInstantMs: number;
}

/**
 * Convert a Kyiv availability slot into the given IANA target time zone,
 * accounting for per-date DST rules and midnight date rollover.
 */
export function convertKyivSlotToTimeZone(
  date: string,
  startTime: string,
  endTime: string,
  durationMin: number,
  targetTimeZone: string
): ConvertedSlotTime {
  const temporal = getNativeTemporal();
  if (temporal && durationMin > 0) {
    const kyivStart = temporal.ZonedDateTime.from(`${date}T${startTime}[${KYIV_TZ}]`, {
      disambiguation: "compatible",
    });
    const localStart = kyivStart.withTimeZone(targetTimeZone);
    const localEnd = kyivStart
      .toInstant()
      .add({ minutes: durationMin })
      .toZonedDateTimeISO(targetTimeZone);
    return {
      date: `${localStart.year}-${pad2(localStart.month)}-${pad2(localStart.day)}`,
      startTime: `${pad2(localStart.hour)}:${pad2(localStart.minute)}`,
      endTime: `${pad2(localEnd.hour)}:${pad2(localEnd.minute)}`,
      startInstantMs: kyivStart.epochMilliseconds,
    };
  }

  const startInstantMs = kyivWallToInstantMs(date, startTime);
  let endInstantMs: number;
  if (durationMin > 0) {
    endInstantMs = startInstantMs + durationMin * 60_000;
  } else {
    endInstantMs = kyivWallToInstantMs(date, endTime);
    if (endInstantMs <= startInstantMs) endInstantMs += 86_400_000;
  }

  const s = wallPartsInZone(targetTimeZone, new Date(startInstantMs));
  const e = wallPartsInZone(targetTimeZone, new Date(endInstantMs));
  return {
    date: `${s.year}-${pad2(s.month)}-${pad2(s.day)}`,
    startTime: `${pad2(s.hour)}:${pad2(s.minute)}`,
    endTime: `${pad2(e.hour)}:${pad2(e.minute)}`,
    startInstantMs,
  };
}

/** Kyiv "today" as "YYYY-MM-DD". */
export function kyivToday(): string {
  return kyivNow().toISOString().slice(0, 10);
}

/** Kyiv current time as "HH:MM". */
export function kyivCurrentTime(): string {
  return kyivNow().toISOString().slice(11, 16);
}

/** Kyiv date `days` away from today as "YYYY-MM-DD" (negative = past). */
export function kyivDateOffset(days: number): string {
  const d = kyivNow();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
