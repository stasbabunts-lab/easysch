"use client";

import Link from "next/link";
import { Rocket } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

export function GuideButton() {
  const { dict } = useI18n();
  return (
    <Link
      href="/dashboard/guide"
      className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors shadow-sm shrink-0"
    >
      <Rocket className="h-3.5 w-3.5 text-primary" />
      {dict.nav.guideButton}
    </Link>
  );
}
