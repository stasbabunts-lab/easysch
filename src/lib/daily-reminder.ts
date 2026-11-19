// Parsing for the one-line daily / recurring reminder syntax used on /board/rem:
//
//   Спорт; 14:00; 18:00; 21:00
//   Спорт; пн14; ср18:00; 21:00
//
// Deliberately forgiving — on a phone the separators and the leading zero are
// the first things to get lost, so ";", "," and plain spaces all work, and
// "14", "1400", "14.30", "пн14", "вт 15:00" all mean what they look like.

export type ParsedDailyLine = { text: string; times: string[] };

export const DOW_CANONICAL = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"] as const;

export function parseSingleDay(s: string): number | null {
  const norm = s.trim().toLowerCase().replace(/['’]/g, "");
  if (/^(пн|пон|понедельник|понеділок|mon|monday)$/.test(norm)) return 1;
  if (/^(вт|вто|вторник|вівторок|tue|tues|tuesday)$/.test(norm)) return 2;
  if (/^(ср|сре|среда|середа|wed|wednesday)$/.test(norm)) return 3;
  if (/^(чт|чет|четверг|четвер|thu|thur|thurs|thursday)$/.test(norm)) return 4;
  if (/^(пт|пят|пятница|пятниця|fri|friday)$/.test(norm)) return 5;
  if (/^(сб|суб|суббота|субота|sat|saturday)$/.test(norm)) return 6;
  if (/^(вс|вос|воскресенье|нд|нед|неділя|недиля|sun|sunday)$/.test(norm)) return 0;
  return null;
}

export function parseSingleMonthDay(s: string, allowBare = false): number | null {
  const norm = s.trim().toLowerCase().replace(/['’]/g, "");
  const m = allowBare
    ? norm.match(/^(\d{1,2})(?:\s*(?:-?\s*(?:е|го|ое)|числ[оа]?|ч\.?|th|st|nd|rd))?$/)
    : norm.match(/^(\d{1,2})\s*(?:-?\s*(?:е|го|ое)|числ[оа]?|ч\.?|th|st|nd|rd)$/);
  if (!m) return null;
  const n = +m[1];
  return n >= 1 && n <= 31 ? n : null;
}

export function parseMonthDaysSpec(s: string, allowBare = false): number[] | null {
  const clean = s.trim().toLowerCase().replace(/^(?:в|во|на)\s+/i, "");
  if (!clean) return null;

  const hasSuffix = /(?:-?\s*(?:е|го|ое)|числ[оа]?|ч\.?|th|st|nd|rd)/i.test(clean);
  const bare = allowBare || hasSuffix;

  const rangeMatch = clean.match(/^(\d{1,2})\s*[-–—]\s*(\d{1,2})(?:\s*(?:-?\s*(?:е|го|ое)|числ[оа]?|ч\.?|th|st|nd|rd))?$/);
  if (rangeMatch && bare) {
    const d1 = +rangeMatch[1];
    const d2 = +rangeMatch[2];
    if (d1 >= 1 && d2 >= d1 && d2 <= 31) {
      const res: number[] = [];
      for (let d = d1; d <= d2; d++) res.push(d);
      return res;
    }
    return null;
  }

  const parts = clean.split(/[,/]+|\s+(?=\d)/).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const res: number[] = [];
  for (const part of parts) {
    const d = parseSingleMonthDay(part, bare);
    if (d === null) return null;
    if (!res.includes(d)) res.push(d);
  }
  return res.length > 0 ? res : null;
}

export function parseDaysSpec(s: string): number[] | null {
  const clean = s.trim().toLowerCase().replace(/^(в|во)\s+/i, "");
  if (!clean) return null;

  // Day range: "пн-пт", "пн - пт", "пн–пт", "сб-вс"
  const rangeMatch = clean.match(/^([a-zа-яё]+)\s*[-–—]\s*([a-zа-яё]+)$/i);
  if (rangeMatch) {
    const d1 = parseSingleDay(rangeMatch[1]);
    const d2 = parseSingleDay(rangeMatch[2]);
    if (d1 !== null && d2 !== null) {
      const res: number[] = [];
      let cur = d1;
      while (true) {
        res.push(cur);
        if (cur === d2) break;
        cur = (cur + 1) % 7;
      }
      return res;
    }
    return null;
  }

  // Comma / slash / space separated: "пн, ср", "пн/ср"
  const parts = clean.split(/[,/ ]+/).filter(Boolean);
  if (parts.length === 0) return null;
  const res: number[] = [];
  for (const part of parts) {
    const d = parseSingleDay(part);
    if (d === null) return null;
    if (!res.includes(d)) res.push(d);
  }
  return res.length > 0 ? res : null;
}

function toTime(h: number, m: number): string | null {
  if (!Number.isInteger(h) || !Number.isInteger(m)) return null;
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const TIME_TOKEN = /^(\d{1,2})[:.\-]?(\d{2})?$/;

// "14" → 14:00, "1400" → 14:00, "14.30" → 14:30, "9:05" → 09:05
export function parseTimeToken(token: string): string | null {
  const t = token.trim();
  if (/^\d{3,4}$/.test(t)) {
    const h = +t.slice(0, t.length - 2);
    const m = +t.slice(-2);
    return toTime(h, m);
  }
  const m = TIME_TOKEN.exec(t);
  if (!m) return null;
  return toTime(+m[1], m[2] === undefined ? 0 : +m[2]);
}

/**
 * Parses a single token that may be a plain time ("14:00", "14"),
 * weekday(s) + time ("пн14", "пн 14", "пн, ср 14:00", "пн-пт 10:00"), or
 * month day(s) + time ("5 14:00", "5-е 14:00", "1, 15 10:00", "1-5 10:00").
 * Returns an array of canonical slot strings or null.
 */
export function parseSlotToken(token: string): string[] | null {
  const t = token.trim();
  const plainTime = parseTimeToken(t);
  if (plainTime) return [plainTime];

  const m = t.match(/^(.*?)(?:[:.\-\s]*|\s+)(\d{3,4}|\d{1,2}(?:[:.\-]\d{2})?|\d{1,2})$/i);
  if (m) {
    const dayStr = m[1];
    const timeStr = m[2];
    const time = parseTimeToken(timeStr);
    if (time) {
      const days = parseDaysSpec(dayStr);
      if (days && days.length > 0) {
        return days.map((d) => `${DOW_CANONICAL[d]} ${time}`);
      }
      const doms = parseMonthDaysSpec(dayStr, true);
      if (doms && doms.length > 0) {
        return doms.map((d) => `${d}-е ${time}`);
      }
    }
  }
  return null;
}

function slotRank(slot: string): { kind: number; day: number; time: string } {
  const parts = slot.trim().split(/\s+/);
  if (parts.length === 1) {
    return { kind: 0, day: 0, time: parts[0] };
  }
  const dIdx = DOW_CANONICAL.indexOf(parts[0] as (typeof DOW_CANONICAL)[number]);
  if (dIdx >= 0) {
    return { kind: 1, day: dIdx === 0 ? 7 : dIdx, time: parts[1] };
  }
  const dom = parseSingleMonthDay(parts[0], true);
  if (dom !== null) {
    return { kind: 2, day: dom, time: parts[1] };
  }
  return { kind: 3, day: 0, time: parts[1] ?? "" };
}

function sortSlots(slots: string[]): string[] {
  return [...new Set(slots)].sort((a, b) => {
    const ra = slotRank(a);
    const rb = slotRank(b);
    if (ra.kind !== rb.kind) return ra.kind - rb.kind;
    if (ra.day !== rb.day) return ra.day - rb.day;
    return ra.time.localeCompare(rb.time);
  });
}

/**
 * Split a rule definition line into its text and its times.
 * Supports:
 *   "Спорт; 14:00; 18:00"
 *   "Спорт; пн14; ср18:00; 21:00"
 *   "Спорт; пн, ср 14:00"
 *   "Спорт пн14"
 * Returns an error string instead when the line has no text or no valid time.
 */
export function parseDailyLine(line: string): ParsedDailyLine | { error: string } {
  const tokens = String(line || "")
    .split(/[;\n]/)
    .map((t) => t.trim())
    .filter(Boolean);

  const times: string[] = [];
  const textParts: string[] = [];

  for (const token of tokens) {
    const slots = parseSlotToken(token);
    if (slots) {
      times.push(...slots);
    } else {
      textParts.push(token);
    }
  }

  let text = textParts.join("; ");

  // Inline attached day+time, e.g. "пн14", "вт15:30", "пн1430"
  text = text.replace(/(?:^|\s+)([a-zа-яё]+)(\d{1,2}(?:[:.]\d{2})?|\d{3,4})(?=[^\wа-яё]|$)/gi, (whole, dayPart, timePart) => {
    const time = parseTimeToken(timePart);
    if (!time) return whole;
    const days = parseDaysSpec(dayPart);
    if (!days) return whole;
    days.forEach((d) => times.push(`${DOW_CANONICAL[d]} ${time}`));
    return " ";
  });

  // Inline day with space + time, e.g. "пн 14:00", "в пн 14:00", "пн, ср 14:00"
  text = text.replace(/(?:^|\s+)(?:(?:в|во)\s+)?([a-zа-яё]+(?:(?:\s*,\s*|\s*[-–—]\s*)[a-zа-яё]+)*)\s+(\d{1,2}[:.]\d{2}|\b\d{1,2}\b)(?=[^\wа-яё]|$)/gi, (whole, dayPart, timePart) => {
    const time = parseTimeToken(timePart);
    if (!time) return whole;
    const days = parseDaysSpec(dayPart);
    if (!days) return whole;
    days.forEach((d) => times.push(`${DOW_CANONICAL[d]} ${time}`));
    return " ";
  });

  // Inline month day(s) with explicit suffix + time, e.g. "5-е 10:00", "5 числа 10:00", "5ч10", "1-го, 15-го 09:00"
  text = text.replace(
    /(?:^|\s+)(?:(?:в|во|на)\s+)?(\d{1,2}\s*(?:-?\s*(?:е|го|ое)|числ[оа]?|ч\.?|th|st|nd|rd)(?:(?:\s*,\s*|\s*[-–—]\s*)\d{1,2}(?:\s*(?:-?\s*(?:е|го|ое)|числ[оа]?|ч\.?|th|st|nd|rd))?)*)\s*(\d{1,2}[:.]\d{2}|\b\d{1,2}\b|\d{3,4})(?=[^\wа-яё]|$)/gi,
    (whole, dayPart, timePart) => {
      const time = parseTimeToken(timePart);
      if (!time) return whole;
      const doms = parseMonthDaysSpec(dayPart, false);
      if (!doms) return whole;
      doms.forEach((d) => times.push(`${d}-е ${time}`));
      return " ";
    }
  );

  // Inline plain time: "14:00", "18.30"
  text = text.replace(/(?:^|\s+)(\d{1,2})[:.](\d{2})(?=[^\wа-яё]|$)/g, (whole, h, m) => {
    const t = toTime(+h, +m);
    if (!t) return whole;
    times.push(t);
    return " ";
  });

  text = text.replace(/\s+/g, " ").replace(/^[\s.,;–-]+|[\s.,;–-]+$/g, "").trim();

  if (!text) return { error: "Добавьте текст: Спорт; 14:00; 18:00" };
  if (!times.length) return { error: "Укажите время: Спорт; 14:00; 18:00" };

  const sorted = sortSlots(times);
  if (sorted.length > 35) return { error: "Не больше 35 напоминаний" };

  return { text: text.slice(0, 300), times: sorted };
}

/** Times as stored in the DB column ("14:00,пн 18:00,21:00") → array. */
export function splitTimes(times: string): string[] {
  return times.split(",").map((t) => t.trim()).filter(Boolean);
}

/**
 * Returns the "HH:MM" string if this slot applies to the given day of week (0..6)
 * and day of month (1..31), or null if this slot is scheduled for another day.
 * slot can be "14:00" (daily), "пн 14:00" (weekly), or "5-е 14:00" (monthly).
 */
export function getSlotTimeForDay(slot: string, dow: number, dom?: number): string | null {
  const parts = slot.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0];
  }
  const slotDom = parseSingleMonthDay(parts[0], true);
  if (slotDom !== null) {
    return dom !== undefined && slotDom === dom ? parts[1] : null;
  }
  const slotDow = parseSingleDay(parts[0]);
  if (slotDow !== null) {
    return slotDow === dow ? parts[1] : null;
  }
  return null;
}
