import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { I18nProvider } from "@/lib/i18n/context";
import { getTeacherLocale } from "@/lib/i18n/server";

export default async function SubscribeLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  const locale = await getTeacherLocale(session.user.id);

  return (
    <I18nProvider initialLocale={locale}>
      <div className="min-h-screen bg-muted/20">
        {children}
      </div>
    </I18nProvider>
  );
}
