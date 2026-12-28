"use client";
/** Before the interview: finding the job. Seven steps in any order, one on the screen at a time. */
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import { BOX, CopyButton } from "@/components/tools/bits";
import { buttonClass } from "@/components/ui/Button";
import { AskAI, H1 } from "@/components/interview/InterviewView";
import { AREAS, HUNT, nextHunt, oneBreath, searches, type HuntId, type HuntLog, type HuntStep } from "@/lib/jobs";
import { saveHunt, saveReps, saveTool, useKey, type ToolNotes } from "@/lib/lesson/state";
import { dayNumber } from "@/lib/today";
import { NextStrip } from "@/components/library/bits";
import { Groups } from "./Groups";

/** What they're looking for. Here only while the page is open: never saved, never sent anywhere but to the search they tap. */
export interface Want { job: string; area: string }

export function JobsView() {
  const done = useKey<HuntLog>("bp_jobs", []);
  const [at, setAt] = useState<HuntId | null>(null), [want, setWant] = useState<Want>({ job: "", area: "" });
  useEffect(() => { // a program opens its own step
    const id = new URLSearchParams(location.search).get("step");
    const s = HUNT.steps.find((x) => x.id === id);
    if (s) queueMicrotask(() => setAt(s.id));
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [at]);
  if (!done) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const step = HUNT.steps.find((s) => s.id === at);
  if (step)
    return (
      <div className="mx-auto max-w-[680px]">
        <button type="button" onClick={() => setAt(null)} className="mb-4 flex min-h-11 items-center gap-2 font-semibold text-ink-muted hover:text-ink"><ArrowLeft size={18} aria-hidden />All steps</button>
        <H1>{step.title}</H1>
        <Step key={step.id} s={step} want={want} setWant={setWant} />
        <button type="button" onClick={() => { saveHunt((l) => [...new Set([...l, step.id])]); setAt(null); }} className={buttonClass("primary", "mt-8 min-h-14 w-full")}>Done</button>
      </div>
    );
  const next = nextHunt(done);
  return (
    <div className="mx-auto max-w-[680px]">
      <H1>{HUNT.title}</H1>
      <p className="mb-6 text-[1.15rem] text-ink-muted">{HUNT.promise}</p>
      <NextStrip className="mb-4" room="jobs" open={(id) => setAt(HUNT.steps.find((x) => x.id === id)!.id)} />
      <ol className="space-y-2.5">
        {HUNT.steps.map((s, i) => {
          const ok = done.includes(s.id), now = s.id === next;
          return (
            <li key={s.id}>
              <button type="button" onClick={() => setAt(s.id)} className={`flex w-full items-center gap-4 rounded-card p-4 text-left ${now ? "bg-accent text-accent-ink" : "bg-surface hover:bg-surface-muted"}`}>
                <span aria-hidden className={`stat grid size-10 shrink-0 place-items-center rounded-full text-[1.3rem] ${now ? "bg-night text-ink" : ok ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>{ok ? <Check size={20} /> : i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block font-display font-bold uppercase leading-none ${now ? "text-[1.9rem]" : "text-[1.4rem]"}`}>{s.title}</span>
                  <span className={`mt-1.5 block ${now ? "font-semibold" : "text-ink-muted"}`}>{s.line}</span>
                  {ok && <span className="sr-only">Done</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <Link href="/interview" className={buttonClass(next ? "secondary" : "primary", "mt-4 min-h-14 w-full")}>I have an interview</Link>
    </div>
  );
}

function Step({ s, want, setWant }: { s: HuntStep; want: Want; setWant: (w: Want) => void }) {
  const go = searches(want.job, want.area);
  return (
    <>
      <p className="mb-6 text-[1.15rem]">{s.intro}{s.source && <> <a href={s.source.url} target="_blank" rel="noreferrer" className="whitespace-nowrap text-ink-muted underline underline-offset-4">{s.source.label}</a></>}</p>
      {s.id === "search" && <Search want={want} setWant={setWant} links={go.jobs} />}
      {s.id === "nets" && <Groups want={want} setWant={setWant} links={go.events} />}
      {s.id === "room" && <Breath />}
      <div className="space-y-3">
        {s.parts.map((p) => <section key={p.h} className="rounded-card bg-surface p-5"><h2 className="mb-3 text-[1.6rem]">{p.h}</h2><ul className="list-disc space-y-2.5 pl-5 marker:text-accent">{p.do.map((x) => <li key={x}>{x}</li>)}</ul></section>)}
      </div>
      {s.id === "person" && <div className="mt-6"><Search want={want} setWant={setWant} links={go.people} /></div>}
      {s.id === "head" && <div className="mt-6"><Search want={want} setWant={setWant} links={go.head} /></div>}
      {s.places && <section className="mt-6"><h2 className="mb-3 text-[1.9rem]">Other places to look</h2><ul className="divide-y divide-line rounded-card bg-surface px-5">{s.places.map((p) => <li key={p.name}><a href={p.url} target="_blank" rel="noreferrer" className="flex min-h-14 items-center gap-3 py-3 hover:text-accent"><span className="min-w-0 flex-1"><span className="block font-semibold">{p.name}</span><span className="block text-ink-muted">{p.for}</span></span><ArrowUpRight size={18} aria-hidden className="shrink-0" /></a></li>)}</ul>{s.placesNote && <p className="mt-3 text-ink-muted">{s.placesNote}</p>}</section>}
      {s.say.length > 0 && <section className="mt-7"><h2 className="mb-3 text-[1.9rem]">Words you can use</h2><div className="space-y-3">{s.say.map((m) => <div key={m.h} className="rounded-card bg-surface p-5"><h3 className="mb-2 font-sans text-[1rem] font-semibold normal-case text-accent">{m.h}</h3><p className="mb-4 whitespace-pre-line">{m.text.split(/(\[[^\]]+\])/).map((x, i) => (i % 2 ? <mark key={i} className="rounded bg-surface-muted px-1 text-ink">{x.slice(1, -1)}</mark> : x))}</p><CopyButton text={m.text} className={buttonClass("secondary", "w-full")} /></div>)}</div></section>}
      {s.ai && <AskAI ai={s.ai} />}
      {s.id === "room" && <Met />}
      {s.more.map((m) => <Link key={m.to} href={m.to} className="mt-5 flex min-h-12 items-center font-semibold underline underline-offset-4">{m.label}</Link>)}
    </>
  );
}

const label = "mb-1.5 block font-semibold";
export function Search({ want, setWant, links }: { want: Want; setWant: (w: Want) => void; links: { label: string; url: string }[] }) {
  const ready = want.job.trim().length > 1;
  return (
    <section aria-label="Search" className="mb-6 rounded-card border-2 border-line p-5">
      <label className="mb-3 block"><span className={label}>The job</span><input className={BOX} autoComplete="off" maxLength={80} value={want.job} placeholder="Supply chain manager" onChange={(e) => setWant({ ...want, job: e.target.value })} /></label>
      <label className="mb-4 block"><span className={label}>Where</span><input className={BOX} autoComplete="off" maxLength={80} list="areas" value={want.area} placeholder="Chicago, or remote" onChange={(e) => setWant({ ...want, area: e.target.value })} /><datalist id="areas">{AREAS.map((a) => <option key={a} value={a} />)}</datalist></label>
      <Opens links={links} ready={ready} />
      <p className="mt-3 text-[0.92rem] text-ink-muted">{ready ? "Opens the other site. We don’t keep what you type." : "Type the job, and the buttons fill themselves in."}</p>
    </section>
  );
}
export const Opens = ({ links, ready }: { links: { label: string; url: string }[]; ready: boolean }) => (
  <div className="space-y-2">{links.map((l) => ready
    ? <a key={l.label} href={l.url} target="_blank" rel="noreferrer" className={buttonClass("secondary", "w-full text-center")}>{l.label}<ArrowUpRight size={18} aria-hidden /></a>
    : <button key={l.label} type="button" disabled className={buttonClass("secondary", "w-full")}>{l.label}</button>)}</div>
);

/** What they say when someone asks what they do. */
function Breath() {
  const notes = useKey<Record<string, ToolNotes>>("bp_tools", {}), f = notes?.["one-breath"]?.f ?? [], out = oneBreath(f);
  return (
    <section aria-label={HUNT.line.title} className="mb-6 rounded-card border-2 border-line p-5">
      <h2 className="mb-4 text-[1.9rem]">{HUNT.line.title}</h2>
      <div className="space-y-3">{HUNT.line.parts.map((q, n) => <label key={q.label} className="block"><span className={label}>{q.label}</span><input className={BOX} autoComplete="off" maxLength={120} value={f[n] ?? ""} placeholder={q.eg} onChange={(e) => saveTool("one-breath", (x) => ({ ...x, f: HUNT.line.parts.map((_, k) => (k === n ? e.target.value : (x.f?.[k] ?? ""))) }))} /></label>)}</div>
      <p role="status" className={`mt-5 text-[1.25rem] font-semibold ${out ? "" : "text-ink-muted"}`}>“{out || oneBreath(HUNT.line.parts.map((p) => p.eg))}”</p>
      <p className="mt-3 text-[0.92rem] text-ink-muted">{out ? "Say it out loud, twice. What you type stays on this device." : "That’s an example. Type your own."}</p>
    </section>
  );
}

/** Talking to someone new is a rep. */
function Met() {
  const [said, setSaid] = useState(false);
  return <><button type="button" disabled={said} onClick={() => { saveReps((l) => [...l, { day: dayNumber(), k: "met" }]); setSaid(true); }} className={buttonClass("secondary", "mt-6 w-full")}>{said ? "That’s a rep. Counted" : "I talked to someone new"}</button><span role="status" className="sr-only">{said ? "Counted" : ""}</span></>;
}
