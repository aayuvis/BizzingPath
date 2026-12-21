"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarClock, Mic, Route, Sunrise, UserRound } from "lucide-react";
import { NAV } from "./nav";
import { Brand } from "@/components/brand/Mark";

const ICON = { "/today": Sunrise, "/path": Route, "/practice": Mic, "/tomorrow": CalendarClock, "/me": UserRound };

/** Bottom tab bar on phones, left rail on desktop (≥1024px). Same five items. */
export function AppNav() {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(href + "/");
  return (
    <>
      <nav aria-label="Main" className="hidden lg:flex fixed inset-y-0 left-0 w-[232px] flex-col border-r border-line bg-surface px-4 py-6">
        <Link href="/today" aria-label="BizzingPath — Today" className="mb-8 px-3">
          <Brand size={30} />
        </Link>
        <ul className="flex flex-col gap-1">
          {NAV.map(({ href, label }) => {
            const Icon = ICON[href];
            const on = active(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-control px-3 py-2.5 ${on ? "bg-surface-muted font-semibold text-ink" : "text-ink-muted hover:bg-surface-muted hover:text-ink"}`}
                >
                  <Icon aria-hidden size={20} strokeWidth={on ? 2.2 : 1.8} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <nav
        aria-label="Main"
        className="lg:hidden fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid h-16 max-w-[720px] grid-cols-5">
          {NAV.map(({ href, label }) => {
            const Icon = ICON[href];
            const on = active(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-0.5 text-[0.72rem] ${on ? "font-semibold text-accent" : "text-ink-muted"}`}
                >
                  <Icon aria-hidden size={22} strokeWidth={on ? 2.2 : 1.8} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
