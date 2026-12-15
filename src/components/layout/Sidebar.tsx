"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/labels";
import { useI18n } from "@/lib/i18n/context";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  CreditCard,
  Settings,
  LogOut,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export function Sidebar() {
  const pathname = usePathname();
  const { dict } = useI18n();

  const nav = [
    { href: "/dashboard", label: dict.nav.dashboard, icon: LayoutDashboard, exact: true },
    { href: "/dashboard/schedule", label: dict.nav.schedule, icon: CalendarDays },
    { href: "/dashboard/students", label: dict.nav.students, icon: Users },
    { href: "/dashboard/payments", label: dict.nav.payments, icon: CreditCard },
    { href: "/dashboard/settings", label: dict.nav.settings, icon: Settings },
  ];

  return (
    <aside className="flex h-full w-[220px] flex-col bg-sidebar shrink-0">
      {/* Logo — links to dashboard home */}
      <Link
        href="/dashboard"
        className="flex items-center gap-2.5 px-5 h-[60px] border-b border-sidebar-border hover:bg-white/[0.06] transition-colors"
      >
        <Logo size={28} className="shrink-0" />
        <span className="text-[15px] font-semibold text-white tracking-tight">{APP_NAME}</span>
      </Link>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-all duration-150",
                active
                  ? "bg-white/[0.11] text-white"
                  : "text-sidebar-foreground hover:bg-white/[0.06] hover:text-white"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-sidebar-foreground")} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="px-3 py-4 border-t border-sidebar-border">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium text-sidebar-foreground hover:bg-white/[0.06] hover:text-white transition-all duration-150"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {dict.nav.logout}
        </button>
      </div>
    </aside>
  );
}
