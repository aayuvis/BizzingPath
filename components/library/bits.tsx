"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Bookmark, Check } from "lucide-react";
import { asset } from "@/lib/base";
import { nextSession, programById, sessionOf, type Session } from "@/lib/library";
import { savePlan, usePlan } from "@/lib/lesson/state";
import { drop, saveLater, whereIs } from "@/lib/plan";
import { useLibrary } from "./useLibrary";

const KIND = { program: "Program", lesson: "Lesson", video: "Video", step: "Step" };
export const meta = (s: Session) => [KIND[s.kind], s.min && `${s.min} min`].filter(Boolean).join(" · ");

/** Save for later, on anything single: one tap on, one tap off. */
export function Save({ s }: { s: Pick<Session, "ref" | "title"> }) {
  const plan = usePlan(), on = !!plan && whereIs(plan, s.ref) !== null;
  return (
    <button type="button" disabled={!plan} aria-pressed={on} aria-label={`Save for later: ${s.title}`} onClick={() => savePlan((p) => (on ? drop(p, s.ref) : saveLater(p, s.ref)))} className="grid size-12 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink aria-pressed:text-accent">
      <Bookmark size={21} fill={on ? "currentColor" : "none"} aria-hidden />
    </button>
  );
}

export function Row({ s, done, now, stack, children }: { /** two buttons: under the title on a phone */ stack?: boolean; s: Session; done?: boolean; now?: boolean; children?: ReactNode }) {
  return (
    <div className={`flex gap-1 rounded-card ${stack ? "max-sm:flex-col sm:items-center sm:pr-2" : "items-center pr-2"} ${now ? "bg-lens-tint" : "bg-surface"}`}>
      <Link href={s.href} className="group flex min-w-0 flex-1 items-center gap-4 p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(s.img)} alt="" loading="lazy" className="size-16 shrink-0 rounded-[14px] object-cover object-[50%_20%]" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug underline-offset-4 group-hover:underline">{s.title}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[0.92rem] text-ink-muted">{done && <Check size={16} className="text-accent" aria-label="Done" />}{meta(s)}</span>
        </span>
      </Link>
      {stack ? <div className="flex items-center gap-1 max-sm:px-3 max-sm:pb-3">{children}</div> : children}
    </div>
  );
}

/** After a step or a film: the way on, in the program that's on. */
export function NextStrip({ className = "", room, open }: { className?: string; /** the page it stands on: a step of the same page opens in place */ room?: string; open?: (step: string) => void }) {
  const l = useLibrary();
  const p = l && programById(l.plan.on), ref = p && nextSession(p, l.done), s = ref ? sessionOf(ref, l.lens) : null;
  if (!p || !s || p.sessions[0] === ref) return null; // nothing begun yet: nothing to go on with
  return (
    <Link href={s.href} onClick={(e) => { const [r, step] = s.ref.split(":"); if (open && r === room) { e.preventDefault(); open(step); } }} className={`flex min-h-14 items-center gap-3 rounded-card border-2 border-accent px-4 py-2.5 ${className}`}>
      <span className="min-w-0 flex-1"><span className="block text-[0.92rem] text-ink-muted">Next in {p.title}</span><span className="block font-semibold leading-snug">{s.title}</span></span>
      <ArrowRight size={20} aria-hidden className="shrink-0 text-accent" />
    </Link>
  );
}
