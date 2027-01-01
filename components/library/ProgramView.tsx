"use client";
/** One program: its sessions in order, and the two choices, do it next or save it for later. */
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import AI from "@/data/library/ai.json";
import { Prompts, type AiFor } from "@/components/ai/Prompts";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { savePlan } from "@/lib/lesson/state";
import { countIn, minutesIn, nextSession, programById, sessionOf, time, type Program } from "@/lib/library";
import { drop, programRef, whereIs } from "@/lib/plan";
import { Row } from "./bits";
import { useLibrary } from "./useLibrary";

export function ProgramView({ program: p }: { program: Program }) {
  const l = useLibrary(), [said, setSaid] = useState("");
  if (!l) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const ai = (AI as unknown as Record<string, AiFor>)[p.id];
  const ref = programRef(p.id), at = whereIs(l.plan, ref), n = countIn(p, l.done), over = n === p.sessions.length;
  const nxt = nextSession(p, l.done), go = sessionOf(nxt ?? p.sessions[0], l.lens)!;
  const waiting = l.plan.later.flatMap((r) => (r.startsWith("p:") && r !== ref && !l.over(r.slice(2)) ? programById(r.slice(2)) ?? [] : []))[0];
  const add = () => { const was = l.over(l.plan.on) ? undefined : programById(l.plan.on); l.next(ref); setSaid(`It’s on Today now.${was ? ` “${was.title}” is saved for later.` : ""}`); };
  const wide = "min-h-14 w-full";
  return (
    <div className="lg:grid lg:grid-cols-[1fr_1.2fr] lg:items-start lg:gap-6">
      <section className="relative isolate mb-5 flex min-h-[530px] flex-col justify-end overflow-hidden rounded-[26px] bg-surface p-6 lg:sticky lg:top-6 lg:min-h-[600px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(`/art/scene-${p.cover}.webp`)} alt="" className="absolute inset-x-0 top-0 -z-10 h-[78%] w-full object-cover object-[50%_10%] lg:h-full" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-bg via-bg/70 via-45% to-transparent" />
        <p className="tag mb-2 text-accent">{over ? `All ${n} done` : n ? `${n} of ${p.sessions.length} done` : `${p.sessions.length} sessions`} · {time(minutesIn(p))} · {p.level}</p>
        <h1 className="text-[2.8rem] !leading-[0.92] lg:text-[3.4rem]">{p.title}</h1>
        <p className="mb-5 mt-3 text-[1.05rem]">{p.line}</p>
        <div className="flex flex-col gap-2.5">
          {over ? (
            <>
              <Link href={waiting ? `/journeys/${waiting.id}` : "/library"} className={buttonClass("primary", wide)}>{waiting ? waiting.title : "Pick another"}</Link>
              <Link href={go.href} className={buttonClass("secondary", wide)}>Do it again</Link>
            </>
          ) : at === "on" ? (
            <>
              <Link href={go.href} className={buttonClass("primary", wide)}>{n ? "Go on" : "Start"}</Link>
              <button type="button" onClick={() => { l.later(ref); setSaid("Saved for later. Your place is kept."); }} className={buttonClass("secondary", wide)}>Save for later</button>
            </>
          ) : (
            <>
              <button type="button" onClick={add} className={buttonClass("primary", wide)}>Do next</button>
              <button type="button" aria-pressed={at === "later"} onClick={() => { if (at) savePlan((x) => drop(x, ref)); else l.later(ref); setSaid(""); }} className={buttonClass("secondary", wide)}>{at && <Check size={18} aria-hidden />}{at ? "On your list" : "Save for later"}</button>
            </>
          )}
        </div>
        <p role="status" className="mt-3 font-semibold empty:hidden">{said}</p>
      </section>
      <div>
      <details className="group mb-3 rounded-card bg-surface px-5">
        <summary className="flex min-h-[72px] cursor-pointer list-none items-center justify-between gap-3 py-3 [&::-webkit-details-marker]:hidden"><span><h2 className="text-[1.6rem]">Use AI for</h2><span className="text-ink-muted">{ai.prompts.length} prompts for this course, ready to copy</span></span><ChevronDown size={24} aria-hidden className="shrink-0 text-accent group-open:rotate-180" /></summary>
        <div className="pb-5"><Prompts {...ai} /></div>
      </details>
      <ol className="space-y-2">
        {p.sessions.map((r) => { const s = sessionOf(r, l.lens)!; return <li key={r}><Row s={s} done={l.done(r)} now={at === "on" && r === nxt} /></li>; })}
      </ol>
      </div>
    </div>
  );
}
