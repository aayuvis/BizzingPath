"use client";
/** They ask, you answer out loud, the clock runs. The recording lives in memory until the next question. */
import { useEffect, useRef, useState } from "react";
import { Mic, Play, Square, Volume2 } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { record, type Take } from "@/lib/accent/mic";
import { asset } from "@/lib/base";
import { clock, lengthOf, PLAN, QUESTIONS, saidIt, type Said } from "@/lib/interview";
import { saveInterview } from "@/lib/lesson/state";
import { speak, stopSpeaking } from "@/lib/speech/device";

const LIMIT = 240;
export function Aloud({ said, done }: { said: Record<string, Said>; done: () => void }) {
  const [i, setI] = useState(() => Math.max(0, QUESTIONS.findIndex((q) => !said[q.id])));
  const q = QUESTIONS[i], last = i === QUESTIONS.length - 1;
  return (
    <>
      <p className="mb-5 text-[1.1rem]">{PLAN.aloud.intro}</p>
      <p className="tag mb-3">Question {i + 1} of {QUESTIONS.length}</p>
      <Question key={q.id} q={q} was={said[q.id]} next={() => (last ? done() : setI(i + 1))} last={last} />
    </>
  );
}

function Question({ q, was, next, last }: { q: (typeof QUESTIONS)[number]; was?: Said; next: () => void; last: boolean }) {
  const a = PLAN.aloud;
  const [state, setState] = useState<"idle" | "wait" | "on" | "done">("idle");
  const [mic, setMic] = useState(true), [take, setTake] = useState<Take | null>(null);
  const [secs, setSecs] = useState(0), [ticks, setTicks] = useState<number[]>([]);
  const stop = useRef<(() => void) | null>(null), held = useRef<Take | null>(null), mine = useRef<HTMLAudioElement | null>(null), gone = useRef(false), t0 = useRef(0);
  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; stop.current?.(); mine.current?.pause(); held.current?.free(); held.current = null; };
  }, []);
  useEffect(() => {
    if (state !== "on") return;
    const timer = setInterval(() => { const s = (Date.now() - t0.current) / 1000; setSecs(s); if (s >= LIMIT) stop.current?.(); }, 250);
    return () => clearInterval(timer);
  }, [state]);

  const end = (t: Take | null) => {
    stop.current = null;
    if (gone.current) return t?.free();
    const s = Math.max(1, Math.round((Date.now() - t0.current) / 1000));
    held.current?.free();
    held.current = t;
    setTake(t); setSecs(s); setState("done"); setTicks([]);
    if (!t || t.shape.length) saveInterview((p) => p && saidIt(p, q.id, s));
  };
  const begin = () => { t0.current = Date.now(); setSecs(0); setState("on"); };
  const start = async () => {
    stopSpeaking(); mine.current?.pause();
    if (mic) {
      setState("wait");
      try {
        const r = await record(LIMIT * 1000);
        if (gone.current) return r.stop();
        stop.current = r.stop; begin();
        return end(await r.done);
      } catch { if (gone.current) return; setMic(false); }
    }
    stop.current = () => end(null); begin();
  };
  const play = () => { stopSpeaking(); mine.current?.pause(); mine.current = new Audio(take!.url); void mine.current.play().catch(() => {}); };
  const heard = !take || take.shape.length > 0, len = lengthOf(secs, q.max);
  return (
    <div>
      <div className="flex items-end gap-2.5 lg:gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(`/art/${q.face}.webp`)} alt="" className="size-14 shrink-0 rounded-full object-cover object-[50%_20%] lg:size-24" />
        <p className="min-w-0 flex-1 rounded-[22px] rounded-bl-[6px] bg-ink px-4 py-3.5 text-[1.25rem] lg:px-5 lg:text-[1.3rem] font-bold leading-snug text-night">{q.ask}</p>
        <button type="button" disabled={state === "on"} onClick={() => void speak(q.ask, 1, q.face)} aria-label="Hear the question" className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-muted hover:bg-line disabled:opacity-40"><Volume2 size={20} aria-hidden /></button>
      </div>
      {!mic && <p className="mt-5 rounded-card bg-surface p-4">{a.off}</p>}
      {state === "on" ? <>
        <p role="timer" className={`stat my-8 text-center text-[6rem] ${secs > q.max + 10 ? "text-danger" : "text-accent"}`}>{clock(Math.floor(secs))}</p>
        <button type="button" onClick={() => stop.current?.()} className="flex min-h-16 w-full items-center justify-center gap-3 rounded-control bg-danger text-[1.1rem] font-bold text-accent-ink"><Square size={18} fill="currentColor" aria-hidden />I’m finished</button>
      </> : state !== "done" ? <>
        <button type="button" disabled={state === "wait"} onClick={start} className={buttonClass("primary", "mt-8 min-h-16 w-full")}><Mic size={20} aria-hidden />Answer out loud</button>
        <p className="mt-3 text-center text-[0.9rem] text-ink-muted">{a.mic}</p>
        <button type="button" onClick={next} className="mt-2 min-h-12 w-full font-semibold text-ink-muted underline underline-offset-4">Skip this one</button>
      </> : !heard ? <>
        <p role="status" className="my-6 rounded-card bg-surface p-5">{a.quiet}</p>
        <button type="button" onClick={start} className={buttonClass("primary", "min-h-14 w-full")}>Try again</button>
      </> : (
        <div className="rise mt-6 space-y-4">
          <div className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-3 rounded-card bg-surface p-5 lg:flex" role="status">
            <p className={`stat text-[4rem] ${len === "good" ? "text-accent" : ""}`}>{clock(secs)}</p>
            <p className="min-w-0 flex-1 font-semibold max-lg:order-last max-lg:col-span-2">{a[len]}{was && was.n > 1 && was.first !== secs && <span className="mt-1 block font-normal text-ink-muted">First try: {clock(was.first)}</span>}</p>
            {take && <button type="button" onClick={play} aria-label="Hear yourself" className="grid size-14 shrink-0 place-items-center rounded-full bg-ink text-bg"><Play size={20} fill="currentColor" className="ml-0.5" aria-hidden /></button>}
          </div>
          <div className="rounded-card bg-surface p-5">
            <p className="tag mb-1.5 text-accent">What they were really asking</p>
            <p className="text-[1.3rem] font-bold leading-snug">{q.real}</p>
            <p className="tag mb-1.5 mt-5">What many of us do</p>
            <p>{q.often}</p>
            <p className="tag mb-1.5 mt-5">What works here</p>
            <ol className="list-decimal space-y-1.5 pl-5 font-semibold marker:text-accent">{q.shape.map((x) => <li key={x}>{x}</li>)}</ol>
          </div>
          <div role="group" aria-label="Listen back, and be fair" className="space-y-2">
            {a.checks.map((c, n) => { const on = ticks.includes(n); return <button key={c} type="button" aria-pressed={on} onClick={() => setTicks(on ? ticks.filter((x) => x !== n) : [...ticks, n])} className={`min-h-12 w-full rounded-control px-4 py-2.5 text-left font-semibold ${on ? "bg-lens-tint text-accent" : "bg-surface-muted"}`}>{on ? "✓ " : ""}{c}</button>; })}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={start} className={buttonClass(ticks.length === 3 && len === "good" ? "secondary" : "primary", "min-h-14")}>Say it again</button>
            <button type="button" onClick={next} className={buttonClass(ticks.length === 3 && len === "good" ? "primary" : "secondary", "min-h-14")}>{last ? "Done" : "Next"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
