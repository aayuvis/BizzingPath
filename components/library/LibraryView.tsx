"use client";
/** The Library: the program that's on (or one picked for them), their list, and every program. */
import Link from "next/link";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { BOX } from "@/components/tools/bits";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { savePlan } from "@/lib/lesson/state";
import { countIn, nextSession, pickFor, programById, PROGRAMS, search, sessionOf, type Program } from "@/lib/library";
import { AXES, GOALS, ISSUES } from "@/lib/onboarding/config";
import { drop, programRef, whereIs } from "@/lib/plan";
import { useProfile } from "@/lib/profile";
import { useRating } from "@/lib/useRating";
import { Row, Save } from "./bits";
import { useLibrary } from "./useLibrary";

export function LibraryView() {
  const l = useLibrary(), profile = useProfile(), rating = useRating();
  const [text, setText] = useState("");
  if (!l || profile === undefined || !rating) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const { plan, lens, done } = l;
  const on = l.over(plan.on) ? undefined : programById(plan.on);
  const known = !!profile || rating.measuredAt !== null;
  const low = known ? [...AXES].sort((a, b) => rating.now[a.id] - rating.now[b.id])[0] : undefined;
  const pick = on ? null : pickFor({
    interview: !!l.interview && !l.interview.end && !l.interview.how,
    issues: ISSUES.filter((i) => profile?.answers.issues.includes(i.id)), goal: GOALS.find((g) => g.id === profile?.answers.goal), low,
  }, (id) => l.over(id));
  const hero = on ?? pick?.program;
  const list = [...(plan.next ? [plan.next] : []), ...plan.later].flatMap((r) => sessionOf(r, lens) ?? []);
  const found = search(text, lens), typed = text.trim().length > 0;
  return (
    <>
      <label className="mb-6 block"><span className="sr-only">Search the Library</span><input type="search" value={text} maxLength={60} autoComplete="off" placeholder="Salary, small talk, my boss" onChange={(e) => setText(e.target.value)} className={BOX} /></label>
      {typed ? (
        <section aria-label="Found">
          <p role="status" className="mb-3 text-ink-muted">{found.length ? `${found.length} found` : "Nothing with that word. Try a shorter one."}</p>
          <ul className="grid gap-2 lg:grid-cols-2">{found.slice(0, 40).map((s) => <li key={s.ref}><Row s={s} done={s.kind === "program" ? l.over(s.ref.slice(2)) : done(s.ref)}>{s.kind !== "program" && <Save s={s} />}</Row></li>)}</ul>
        </section>
      ) : (
        <div className="flex flex-col gap-9">
          {hero && <Hero p={hero} n={countIn(hero, done)} tag={on ? "On now" : "Picked for you"} line={on ? undefined : pick!.why} next={on && sessionOf(nextSession(on, done)!, lens)!} />}
          {list.length > 0 && (
            <section aria-labelledby="list">
              <h2 id="list" className="mb-3 text-[1.7rem]">Your list</h2>
              <ul className="grid gap-2">
                {list.map((s) => (
                  <li key={s.ref}><Row s={s} now={s.ref === plan.next} stack>
                    {s.ref === plan.next ? <span className="flex-1 px-2 text-[0.95rem] font-semibold text-accent">On Today</span> : <button type="button" onClick={() => l.next(s.ref)} aria-label={`Do next: ${s.title}`} className="min-h-12 flex-1 rounded-control bg-surface-muted px-4 text-[0.95rem] font-bold hover:bg-line">Do next</button>}
                    <button type="button" onClick={() => savePlan((p) => drop(p, s.ref))} aria-label={`Take off your list: ${s.title}`} className="grid size-12 shrink-0 place-items-center rounded-full text-ink-muted hover:text-ink"><X size={20} aria-hidden /></button>
                  </Row></li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="programs">
            <h2 id="programs" className="mb-3 text-[1.7rem]">Programs</h2>
            <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-4">
              {PROGRAMS.filter((p) => p !== hero).map((p) => {
                const n = countIn(p, done), all = p.sessions.length, saved = whereIs(plan, programRef(p.id)) === "later";
                return (
                  <li key={p.id}>
                    <Link href={`/journeys/${p.id}`} className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[22px] bg-surface p-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={asset(`/art/scene-${p.cover}.webp`)} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-105" />
                      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/50 via-50% to-transparent" />
                      <span className="font-display text-[1.5rem] font-bold uppercase leading-[0.94]">{p.title}</span>
                      <span className="mt-2 flex items-center gap-1.5 text-[0.92rem] font-semibold">{n === all && <Check size={16} className="text-accent" aria-hidden />}{n === all ? "Done" : n ? `${n} of ${all} done` : `${all} sessions`}{saved && " · Later"}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}

function Hero({ p, n, tag, line, next }: { p: Program; n: number; tag: string; line?: string; next?: { title: string; href: string } }) {
  return (
    <section aria-label={tag} className="relative isolate flex min-h-[400px] flex-col justify-end overflow-hidden rounded-[26px] bg-surface p-6 lg:min-h-[440px] lg:p-9">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/scene-${p.cover}.webp`)} alt="" className="absolute inset-x-0 top-0 -z-10 h-[78%] w-full object-cover object-[50%_18%] lg:h-full" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-surface from-30% via-surface/80 via-60% to-transparent to-95%" />
      <p className="tag mb-2 text-accent">{tag}{n ? ` · ${n} of ${p.sessions.length} done` : ` · ${p.sessions.length} sessions`}</p>
      <h2 className="text-[2.8rem] !leading-[0.9] lg:text-[3.8rem]">{p.title}</h2>
      <p className="mt-3 max-w-[46ch] font-semibold">{next ? `Next: ${next.title}` : line}</p>
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        {next && <Link href={next.href} className={buttonClass("primary", "min-h-14 sm:flex-1")}>{n ? "Go on" : "Start"}</Link>}
        <Link href={`/journeys/${p.id}`} className={buttonClass(next ? "secondary" : "primary", "min-h-14 sm:flex-1")}>{next ? "All sessions" : "Take a look"}</Link>
      </div>
    </section>
  );
}
