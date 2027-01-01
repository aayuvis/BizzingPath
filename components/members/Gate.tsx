"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Brand } from "@/components/brand/Mark";
import { AppNav } from "@/components/shell/AppNav";
import { ButtonLink } from "@/components/ui/Button";
import { LAWS } from "@/lib/what";
import { NAV } from "@/components/shell/nav";
import { useKey, type Lessons } from "@/lib/lesson/state";
import { useCanBuy } from "@/lib/native";
import { check, freeItem, isFree, openNow, useMember, useMembersOn } from "@/lib/members/client";

const HOURS = 6 * 3600_000;

/** Around every screen. Off without NEXT_PUBLIC_MEMBERS_URL. A screen lib/members/client.ts doesn't name as free is locked. */
export function Gate({ children }: { children: ReactNode }) {
  return useMembersOn() ? <Door>{children}</Door> : children;
}

function Door({ children }: { children: ReactNode }) {
  const path = usePathname();
  const s = useMember();
  const lessons = useKey<Lessons>("bp_lessons", {});
  const [now, setNow] = useState(0);
  // Ask the server how things stand: on opening, on coming back, never more than every six hours while open.
  useEffect(() => {
    const look = () => {
      const t = Date.now();
      setNow(t);
      if (document.visibilityState === "visible" && s && (t - s.at > HOURS || (!openNow(s, t) && s.member.status !== "none" && t - s.at > 60_000))) check().catch(() => {});
    };
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [s, path]);
  if (!path.startsWith("/lesson/") && isFree(path, {})) return children;
  if (s === undefined || !lessons || !now) return <div className="min-h-dvh bg-bg" aria-busy="true" />;
  if (openNow(s, now) || isFree(path, lessons)) return children;
  return <Lock path={path} known={!!s} ended={s?.member.status === "ended"} done={path.startsWith("/lesson/") || freeItem(lessons) !== null} />;
}

function Lock({ path, known, ended, done }: { path: string; known: boolean; ended: boolean; done: boolean }) {
  const tabs = NAV.some((n) => path.startsWith(n.href)) || /^\/(watch|reference|dress|usa|tools|practice|journeys|interview|jobs|laws)(\/|$)/.test(path);
  const buy = useCanBuy(), laws = path.startsWith("/laws");
  const to = `/join?to=${encodeURIComponent(path)}`;
  return (
    <div className={tabs ? "min-h-dvh lg:pl-[232px]" : "min-h-dvh"}>
      {tabs && <AppNav />}
      <main className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col justify-center px-5 pb-28 pt-[calc(env(safe-area-inset-top)+40px)]">
        {!tabs && <div className="mb-10"><Brand size={30} /></div>}
        <p className="tag mb-3 text-accent">Members</p>
        <h1 className="mb-4 text-[2.8rem] lg:text-[3.4rem]">{ended ? "Your membership has ended" : laws ? LAWS.title : done ? "Your first lesson was free" : "This part is for members"}</h1>
        <p className="mb-8 text-[1.05rem] text-ink-muted">{laws && !ended ? `${LAWS.line} ${LAWS.size} It’s part of membership.${buy ? " The first 7 days are free." : ""}` : ended ? "Your progress is still here." : `Every lesson, the coach, the tools and the daily cards.${buy ? " The first 7 days are free." : ""}`}</p>
        <div className="flex flex-col gap-2.5">
          {buy && <ButtonLink href={to} className="w-full">{ended ? "Join again" : known ? "Choose a plan" : "Start 7 days free"}</ButtonLink>}
          {(!known || !buy) && <ButtonLink href={`${to}&in=1`} variant={buy ? "secondary" : "primary"} className="w-full">{known ? "Your membership" : "I’m a member: sign in"}</ButtonLink>}
          {path.startsWith("/accent") && <ButtonLink href="/speak/" variant="secondary" className="w-full">Say ten words free</ButtonLink>}
          <ButtonLink href="/watch" variant="ghost" className="w-full">Watch the free videos</ButtonLink>
        </div>
      </main>
    </div>
  );
}
