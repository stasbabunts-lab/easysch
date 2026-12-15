import type { Locale } from "../types";
import { uk, type Dictionary } from "./uk";
import { ru } from "./ru";
import { en } from "./en";

const DICTS: Record<Locale, Dictionary> = { uk, ru, en };

export function getDict(locale: Locale): Dictionary {
  return DICTS[locale] ?? uk;
}

export type { Dictionary };
