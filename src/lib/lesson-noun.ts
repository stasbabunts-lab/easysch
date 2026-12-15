import type { Locale } from "@/lib/i18n/types";

/**
 * The word a specialist uses for their meetings — "заняття", "консультація",
 * "тренування" / "занятие", "консультация" / "lesson", "consultation", etc.
 * Stored as a language-independent preset key in `Teacher.lessonNoun`.
 */

export type Gender = "m" | "f" | "n";

export interface LessonNoun {
  /** Value stored in Teacher.lessonNoun. */
  key: string;
  gender: Gender;
  /** Nominative singular ("консультація" / "консультация" / "consultation"). */
  nom: string;
  /** Genitive singular ("консультації" / "консультации" / "consultation"). */
  gen: string;
  /** Accusative singular ("консультацію" / "консультацию" / "consultation"). */
  acc: string;
  /** Nominative plural ("консультації" / "консультации" / "consultations"). */
  plural: string;
  /** Genitive plural ("консультацій" / "консультаций" / "consultations"). */
  genPl: string;
}

export const DEFAULT_LESSON_NOUN_KEY = "lesson";

/** Presets per locale, in display order. */
export const LESSON_NOUNS_BY_LOCALE: Record<Locale, LessonNoun[]> = {
  uk: [
    { key: "lesson",       gender: "n", nom: "заняття",      gen: "заняття",      acc: "заняття",      plural: "заняття",      genPl: "занять" },
    { key: "class",        gender: "m", nom: "урок",         gen: "уроку",        acc: "урок",         plural: "уроки",        genPl: "уроків" },
    { key: "consultation", gender: "f", nom: "консультація", gen: "консультації", acc: "консультацію", plural: "консультації", genPl: "консультацій" },
    { key: "session",      gender: "f", nom: "сесія",        gen: "сесії",        acc: "сесію",        plural: "сесії",        genPl: "сесій" },
    { key: "meeting",      gender: "f", nom: "зустріч",      gen: "зустрічі",     acc: "зустріч",      plural: "зустрічі",     genPl: "зустрічей" },
    { key: "training",     gender: "n", nom: "тренування",   gen: "тренування",   acc: "тренування",   plural: "тренування",   genPl: "тренувань" },
    { key: "visit",        gender: "m", nom: "візит",        gen: "візиту",       acc: "візит",        plural: "візити",       genPl: "візитів" },
    { key: "appointment",  gender: "m", nom: "прийом",       gen: "прийому",      acc: "прийом",       plural: "прийоми",      genPl: "прийомів" },
    { key: "procedure",    gender: "f", nom: "процедура",    gen: "процедури",    acc: "процедуру",    plural: "процедури",    genPl: "процедур" },
    { key: "rehearsal",    gender: "f", nom: "репетиція",    gen: "репетиції",    acc: "репетицію",    plural: "репетиції",    genPl: "репетицій" },
  ],
  ru: [
    { key: "lesson",       gender: "n", nom: "занятие",      gen: "занятия",      acc: "занятие",      plural: "занятия",      genPl: "занятий" },
    { key: "class",        gender: "m", nom: "урок",         gen: "урока",        acc: "урок",         plural: "уроки",        genPl: "уроков" },
    { key: "consultation", gender: "f", nom: "консультация", gen: "консультации", acc: "консультацию", plural: "консультации", genPl: "консультаций" },
    { key: "session",      gender: "f", nom: "сессия",       gen: "сессии",       acc: "сессию",       plural: "сессии",       genPl: "сессий" },
    { key: "meeting",      gender: "f", nom: "встреча",      gen: "встречи",      acc: "встречу",      plural: "встречи",      genPl: "встреч" },
    { key: "training",     gender: "f", nom: "тренировка",   gen: "тренировки",   acc: "тренировку",   plural: "тренировки",   genPl: "тренировок" },
    { key: "visit",        gender: "m", nom: "визит",        gen: "визита",       acc: "визит",        plural: "визиты",       genPl: "визитов" },
    { key: "appointment",  gender: "m", nom: "приём",        gen: "приёма",       acc: "приём",        plural: "приёмы",       genPl: "приёмов" },
    { key: "procedure",    gender: "f", nom: "процедура",    gen: "процедуры",    acc: "процедуру",    plural: "процедуры",    genPl: "процедур" },
    { key: "rehearsal",    gender: "f", nom: "репетиция",    gen: "репетиции",    acc: "репетицию",    plural: "репетиции",    genPl: "репетиций" },
  ],
  en: [
    { key: "lesson",       gender: "n", nom: "lesson",       gen: "lesson",       acc: "lesson",       plural: "lessons",       genPl: "lessons" },
    { key: "class",        gender: "n", nom: "class",        gen: "class",        acc: "class",        plural: "classes",       genPl: "classes" },
    { key: "consultation", gender: "n", nom: "consultation", gen: "consultation", acc: "consultation", plural: "consultations", genPl: "consultations" },
    { key: "session",      gender: "n", nom: "session",      gen: "session",      acc: "session",      plural: "sessions",      genPl: "sessions" },
    { key: "meeting",      gender: "n", nom: "meeting",      gen: "meeting",      acc: "meeting",      plural: "meetings",      genPl: "meetings" },
    { key: "training",     gender: "n", nom: "training",     gen: "training",     acc: "training",     plural: "trainings",     genPl: "trainings" },
    { key: "visit",        gender: "n", nom: "visit",        gen: "visit",        acc: "visit",        plural: "visits",        genPl: "visits" },
    { key: "appointment",  gender: "n", nom: "appointment",  gen: "appointment",  acc: "appointment",  plural: "appointments",  genPl: "appointments" },
    { key: "procedure",    gender: "n", nom: "procedure",    gen: "procedure",    acc: "procedure",    plural: "procedures",    genPl: "procedures" },
    { key: "rehearsal",    gender: "n", nom: "rehearsal",    gen: "rehearsal",    acc: "rehearsal",    plural: "rehearsals",    genPl: "rehearsals" },
  ],
};

/** Legacy UK export for backward compatibility. */
export const LESSON_NOUNS: LessonNoun[] = LESSON_NOUNS_BY_LOCALE.uk;

export function getLessonNouns(locale: Locale = "uk"): LessonNoun[] {
  return LESSON_NOUNS_BY_LOCALE[locale] ?? LESSON_NOUNS_BY_LOCALE.uk;
}

const BY_KEY_BY_LOCALE: Record<Locale, Map<string, LessonNoun>> = {
  uk: new Map(LESSON_NOUNS_BY_LOCALE.uk.map((n) => [n.key, n])),
  ru: new Map(LESSON_NOUNS_BY_LOCALE.ru.map((n) => [n.key, n])),
  en: new Map(LESSON_NOUNS_BY_LOCALE.en.map((n) => [n.key, n])),
};

/** Any inflected form across all locales → canonical preset key. */
const KEY_BY_ANY_FORM = new Map<string, string>();
for (const loc of ["uk", "ru", "en"] as const) {
  for (const noun of LESSON_NOUNS_BY_LOCALE[loc]) {
    for (const form of [noun.nom, noun.gen, noun.acc, noun.plural, noun.genPl]) {
      const lower = form.toLowerCase();
      if (!KEY_BY_ANY_FORM.has(lower)) KEY_BY_ANY_FORM.set(lower, noun.key);
    }
  }
}

export const FALLBACK_LESSON_NOUN = BY_KEY_BY_LOCALE.uk.get(DEFAULT_LESSON_NOUN_KEY)!;

/**
 * Resolve whatever sits in `Teacher.lessonNoun` into a full form set in the
 * requested locale: a preset key, a legacy inflected word, or a custom word.
 */
export function resolveLessonNoun(stored?: string | null, locale: Locale = "uk"): LessonNoun {
  const map = BY_KEY_BY_LOCALE[locale] ?? BY_KEY_BY_LOCALE.uk;
  const fallback = map.get(DEFAULT_LESSON_NOUN_KEY)!;

  const raw = stored?.trim();
  if (!raw) return fallback;

  const byKey = map.get(raw);
  if (byKey) return byKey;

  const matchedKey = KEY_BY_ANY_FORM.get(raw.toLowerCase());
  if (matchedKey) {
    const resolved = map.get(matchedKey);
    if (resolved) return resolved;
  }

  return { key: "custom", gender: "n", nom: raw, gen: raw, acc: raw, plural: raw, genPl: raw };
}

/**
 * Value to persist for a settings submission. Accepts a key or any known form;
 * unknown input keeps the previous behaviour of storing the word as typed.
 */
export function normalizeLessonNounInput(raw?: string | null): string {
  const value = raw?.trim();
  if (!value) return DEFAULT_LESSON_NOUN_KEY;
  if (BY_KEY_BY_LOCALE.uk.has(value)) return value;
  const matchedKey = KEY_BY_ANY_FORM.get(value.toLowerCase());
  if (matchedKey) return matchedKey;
  return value.slice(0, 30);
}

// ── Adjective agreement ───────────────────────────────────────────────────────

type AdjKind = "weekly" | "daily" | "oneTime" | "group" | "nearest" | "each";

const ADJECTIVES_UK: Record<AdjKind, Record<"nom" | "gen" | "instr", Record<Gender, string>>> = {
  weekly: {
    nom:   { m: "щотижневий",   f: "щотижнева",  n: "щотижневе" },
    gen:   { m: "щотижневого",  f: "щотижневої", n: "щотижневого" },
    instr: { m: "щотижневим",   f: "щотижневою", n: "щотижневим" },
  },
  daily: {
    nom:   { m: "щоденний",   f: "щоденна",  n: "щоденне" },
    gen:   { m: "щоденного",  f: "щоденної", n: "щоденного" },
    instr: { m: "щоденним",   f: "щоденною", n: "щоденним" },
  },
  oneTime: {
    nom:   { m: "разовий",   f: "разова",  n: "разове" },
    gen:   { m: "разового",  f: "разової", n: "разового" },
    instr: { m: "разовим",   f: "разовою", n: "разовим" },
  },
  group: {
    nom:   { m: "груповий",   f: "групова",  n: "групове" },
    gen:   { m: "групового",  f: "групової", n: "групового" },
    instr: { m: "груповим",   f: "груповою", n: "груповим" },
  },
  nearest: {
    nom:   { m: "найближчий",   f: "найближча",  n: "найближче" },
    gen:   { m: "найближчого",  f: "найближчої", n: "найближчого" },
    instr: { m: "найближчим",   f: "найближчою", n: "найближчим" },
  },
  each: {
    nom:   { m: "кожний",   f: "кожна",  n: "кожне" },
    gen:   { m: "кожного",  f: "кожної", n: "кожного" },
    instr: { m: "кожним",   f: "кожною", n: "кожним" },
  },
};

const ADJECTIVES_RU: Record<AdjKind, Record<"nom" | "gen" | "instr", Record<Gender, string>>> = {
  weekly: {
    nom:   { m: "еженедельный",  f: "еженедельная",  n: "еженедельное" },
    gen:   { m: "еженедельного", f: "еженедельной",  n: "еженедельного" },
    instr: { m: "еженедельным",  f: "еженедельной",  n: "еженедельным" },
  },
  daily: {
    nom:   { m: "ежедневный",  f: "ежедневная",  n: "ежедневное" },
    gen:   { m: "ежедневного", f: "ежедневной",  n: "ежедневного" },
    instr: { m: "ежедневным",  f: "ежедневной",  n: "ежедневным" },
  },
  oneTime: {
    nom:   { m: "разовый",  f: "разовая",  n: "разовое" },
    gen:   { m: "разового", f: "разовой",  n: "разового" },
    instr: { m: "разовым",  f: "разовой",  n: "разовым" },
  },
  group: {
    nom:   { m: "групповой",  f: "групповая",  n: "групповое" },
    gen:   { m: "группового", f: "групповой",  n: "группового" },
    instr: { m: "групповым",  f: "групповой",  n: "групповым" },
  },
  nearest: {
    nom:   { m: "ближайший",  f: "ближайшая",  n: "ближайшее" },
    gen:   { m: "ближайшего", f: "ближайшей",  n: "ближайшего" },
    instr: { m: "ближайшим",  f: "ближайшей",  n: "ближайшим" },
  },
  each: {
    nom:   { m: "каждый",  f: "каждая",  n: "каждое" },
    gen:   { m: "каждого", f: "каждой",  n: "каждого" },
    instr: { m: "каждым",  f: "каждой",  n: "каждым" },
  },
};

const ADJECTIVES_EN: Record<AdjKind, string> = {
  weekly: "weekly",
  daily: "daily",
  oneTime: "one-time",
  group: "group",
  nearest: "next",
  each: "each",
};

/** Adjective agreeing with `noun`, e.g. adj("weekly", consultation, "nom", "uk") → "щотижнева". */
export function adj(
  kind: AdjKind,
  noun: LessonNoun,
  form: "nom" | "gen" | "instr" = "nom",
  locale: Locale = "uk"
): string {
  if (locale === "en") return ADJECTIVES_EN[kind];
  if (locale === "ru") return ADJECTIVES_RU[kind][form][noun.gender];
  return ADJECTIVES_UK[kind][form][noun.gender];
}

const DEMONSTRATIVE_UK: Record<"acc" | "gen", Record<Gender, string>> = {
  acc: { m: "цей",   f: "цю",   n: "це" },
  gen: { m: "цього", f: "цієї", n: "цього" },
};

const DEMONSTRATIVE_RU: Record<"acc" | "gen", Record<Gender, string>> = {
  acc: { m: "этот",  f: "эту",  n: "это" },
  gen: { m: "этого", f: "этой", n: "этого" },
};

/** "це заняття" / "это занятие" / "this lesson" — demonstrative + noun. */
export function thisNoun(
  noun: LessonNoun,
  form: "acc" | "gen" = "acc",
  locale: Locale = "uk"
): string {
  if (locale === "en") return `this ${noun.nom}`;
  const table = locale === "ru" ? DEMONSTRATIVE_RU : DEMONSTRATIVE_UK;
  return `${table[form][noun.gender]} ${form === "acc" ? noun.acc : noun.gen}`;
}

/** Uppercase the first letter — for adjectives that open a sentence. */
export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Numeral agreement: "1 заняття / 2 заняття / 5 занять", "1 урок / 2 урока / 5 уроков", "1 lesson / 2 lessons". */
export function countNoun(n: number, noun: LessonNoun, locale: Locale = "uk"): string {
  if (locale === "en") {
    return `${n} ${Math.abs(n) === 1 ? noun.nom : noun.plural}`;
  }
  const mod100 = Math.abs(n) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${n} ${noun.genPl}`;
  if (mod10 === 1) return `${n} ${noun.nom}`;
  // In Russian, 2–4 takes genitive singular ("2 урока", "2 встречи"); in Ukrainian, nominative plural ("2 уроки").
  if (mod10 >= 2 && mod10 <= 4) return `${n} ${locale === "ru" ? noun.gen : noun.plural}`;
  return `${n} ${noun.genPl}`;
}
