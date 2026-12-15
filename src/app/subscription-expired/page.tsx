import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { APP_NAME } from "@/lib/labels";
import { normalizeLocale } from "@/lib/i18n/types";
import { getDict } from "@/lib/i18n/dictionaries";

export default async function SubscriptionExpiredPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const teacher = await prisma.teacher.findUnique({
    where: { id: session.user.id },
    select: { subscriptionExpiresAt: true, name: true, email: true, locale: true },
  });
  if (teacher?.subscriptionExpiresAt && teacher.subscriptionExpiresAt > new Date()) {
    redirect("/dashboard");
  }

  const locale = normalizeLocale(teacher?.locale);
  const t = getDict(locale).subscribe;

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/20 p-4">
      <Card className="max-w-md w-full border-border/50 shadow-lg">
        <CardContent className="py-10 text-center space-y-4">
          <div className="flex justify-center">
            <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
          </div>
          <div>
            <h1 className="text-xl font-bold">{t.expiredTitle}</h1>
            <p className="text-muted-foreground text-sm mt-2">
              {t.expiredDesc1} {APP_NAME} {t.expiredDesc2}
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm text-left space-y-1">
            <p className="text-muted-foreground">{t.accountLabel}</p>
            <p className="font-medium">{teacher?.name}</p>
            <p className="text-muted-foreground text-xs">{teacher?.email}</p>
          </div>
          <Link
            href="/subscribe"
            className="block w-full text-center bg-primary text-primary-foreground font-semibold py-2.5 rounded-lg hover:bg-primary/90 transition-colors"
          >
            {t.renewBtn}
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
