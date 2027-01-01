"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LibraryBig, MessagesSquare, Mic, Route, Sunrise, UserRound } from "lucide-react";
import { NAV } from "./nav";
import { Brand } from "@/components/brand/Mark";

const ICON = { "/today": Sunrise, "/path": Route, "/library": LibraryBig, "/accent": Mic, "/coach": MessagesSquare, "/me": UserRound };

/** Bottom tab bar on phones, left rail on desktop (≥1024px). Same items. */
export function AppNav() {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(href + "/") || (href === "/accent" && /^\/(reference|americanisms|speak)/.test(path)) || (href === "/library" && /^\/(watch|journeys|laws|learn|guides|lessons|videos)/.test(path)) || (href === "/me" && path.startsWith("/style")) || (href === "/coach" && /^\/(dress|usa|tools|practice|interview|jobs)/.test(path));
  return (
    <>
      <nav aria-label="Main" className="hidden lg:flex fixed inset-y-0 left-0 w-[232px] flex-col bg-night px-4 py-6">
        <Link href="/today" aria-label="Uprooters Club — Today" className="mb-8 px-2">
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
                  className={`relative flex items-center gap-3 rounded-control px-3 py-2.5 text-[0.92rem] font-semibold uppercase tracking-[0.06em] ${on ? "bg-surface text-ink before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-accent" : "text-ink-muted hover:bg-surface hover:text-ink"}`}
                >
                  <Icon aria-hidden size={20} strokeWidth={on ? 2.4 : 1.8} className={on ? "text-accent" : ""} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <nav
        aria-label="Main"
        className="lg:hidden fixed inset-x-0 bottom-0 z-20 border-t border-line bg-night/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid h-16 max-w-[720px] grid-cols-6">
          {NAV.map(({ href, label }) => {
            const Icon = ICON[href];
            const on = active(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-1 text-[0.62rem] font-bold uppercase tracking-[0.02em] ${on ? "text-accent" : "text-ink-muted"}`}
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
