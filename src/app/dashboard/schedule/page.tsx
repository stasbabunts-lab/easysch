import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ScheduleManager } from "@/components/schedule/ScheduleManager";
import { GuideButton } from "@/components/layout/GuideButton";
import { resolveLessonNoun, adj, thisNoun } from "@/lib/lesson-noun";
import { normalizeLocale } from "@/lib/i18n/types";
import { getDict } from "@/lib/i18n/dictionaries";

export default async function SchedulePage() {
  const session = await auth();
  if (!session) return null;

  const [students, teacher] = await Promise.all([
    prisma.student.findMany({
      where: { teacherId: session.user.id, isArchived: false },
      select: { id: true, name: true, createdAt: true },
    }),
    prisma.teacher.findUnique({
      where: { id: session.user.id },
      select: { weekStartsMonday: true, showStudentPhone: true, lessonNoun: true, locale: true },
    }),
  ]);

  const locale = normalizeLocale(teacher?.locale);
  const dict = getDict(locale);
  const noun = resolveLessonNoun(teacher?.lessonNoun, locale);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{dict.schedule.title}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {dict.schedule.subtitle}
          </p>
        </div>
        <GuideButton />
      </div>
      <ScheduleManager
        students={students}
        weekStartsMonday={teacher?.weekStartsMonday ?? false}
        showStudentPhone={teacher?.showStudentPhone ?? false}
        noun={{
          nom: noun.nom,
          gen: noun.gen,
          acc: noun.acc,
          plural: noun.plural,
          genPl: noun.genPl,
          weeklyNom: adj("weekly", noun, "nom", locale),
          weeklyInstr: adj("weekly", noun, "instr", locale),
          oneTimeNom: adj("oneTime", noun, "nom", locale),
          oneTimeInstr: adj("oneTime", noun, "instr", locale),
          thisAcc: thisNoun(noun, "acc", locale),
          thisGen: thisNoun(noun, "gen", locale),
        }}
      />
    </div>
  );
}
