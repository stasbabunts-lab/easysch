import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { LOCALE_COOKIE, normalizeLocale, type Locale } from "./types";

/** Read the visitor's preferred locale from the `esch_locale` cookie (defaults to "uk"). */
export async function getCookieLocale(): Promise<Locale> {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

/** Read a logged-in teacher's interface locale from the database. */
export async function getTeacherLocale(teacherId: string): Promise<Locale> {
  const teacher = await prisma.teacher.findUnique({
    where: { id: teacherId },
    select: { locale: true },
  });
  return normalizeLocale(teacher?.locale);
}
