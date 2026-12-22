"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { Inline } from "@/components/content/Inline";
import { buttonClass } from "@/components/ui/Button";
import { record, type Take } from "@/lib/accent/mic";
import { judge, type Fail } from "@/lib/coach/client";
import { isPilot, MAX_SECS, turnsOf, type Card } from "@/lib/coach/pilot";
import type { LessonPack } from "@/lib/content/schemas";
import { cap, faceFor } from "@/lib/daily";
import { saveCoach, useKey } from "@/lib/lesson/state";
import { plain, speak, stopSpeaking } from "@/lib/speech/device";
import { Rehearse } from "./Rehearse";

const URL = process.env.NEXT_PUBLIC_COACH_URL ?? "";
export const coachOn = (id: string) => !!URL && isPilot(id);

const SAY: Record<Fail, string> = {
  code: "That code isn’t in the pilot. Check it and try again.",
  today: "That’s today’s coaching used up. It resets tomorrow.",
  month: "The pilot’s budget for this month is used up.",
  offline: "You’re offline. The coach needs a connection.",
  noscore: "The coach couldn’t score this one. Try again.",
};

/** The pilot: say it, get one thing to change, say it again. Off until it is turned on, and it can be turned off. */
export function Coached({ pack }: { pack: LessonPack }) {
  const code = useKey<string>("bp_coach", "");
  const [alone, setAlone] = useState(false);
  const [wrong, setWrong] = useState(false);
  if (code === null) return <div className="min-h-[50dvh]" aria-busy="true" />;
  if (alone) return <Rehearse pack={pack} />;
  return code ? <Session pack={pack} code={code} onAlone={() => setAlone(true)} onWrong={() => { setWrong(true); saveCoach(""); }} /> : <Ask wrong={wrong} onAlone={() => setAlone(true)} />;
}

function Ask({ wrong, onAlone }: { wrong: boolean; onAlone: () => void }) {
  const [code, setCode] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) saveCoach(code.trim()); }}>
      <h1 className="mb-4 text-[2.2rem]">Get coached on this one</h1>
      <ul className="space-y-2.5 rounded-card bg-surface p-4">
        <li>An AI listens and gives you one thing to change.</li>
        <li>Your recording goes to our server and Google’s AI. We don’t keep it. Google may hold it for a short time to check for abuse.</li>
        <li>Leave out real names, company secrets, health and visas.</li>
      </ul>
      <label className="mt-4 block font-semibold" htmlFor="coach-code">Pilot code</label>
      <input id="coach-code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="off" maxLength={40} className="mt-2 min-h-14 w-full rounded-control bg-surface-muted px-4 text-[1.1rem]" />
      {wrong && <p role="alert" className="mt-2 font-semibold text-danger">{SAY.code}</p>}
      <button type="submit" disabled={!code.trim()} className={buttonClass("primary", "mt-4 min-h-14 w-full")}>Turn on the coach</button>
      <button type="button" onClick={onAlone} className={buttonClass("ghost", "mt-2 w-full")}>Rehearse without it</button>
    </form>
  );
}

function Session({ pack, code, onAlone, onWrong }: { pack: LessonPack; code: string; onAlone: () => void; onWrong: () => void }) {
  const rp = pack.roleplay!;
  const lines = turnsOf(pack);
  const [takes, setTakes] = useState<Take[]>([]);
  const [state, setState] = useState<"idle" | "wait" | "rec" | "judge" | "off">("idle");
  const [secs, setSecs] = useState(0);
  const [card, setCard] = useState<Card | Fail | null>(null);
  const [before, setBefore] = useState<number | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const gone = useRef(false);
  const all = useRef<Take[]>([]);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      stop.current?.();
      stopSpeaking();
      all.current.forEach((t) => t.free());
    };
  }, []);
  useEffect(() => {
    if (state !== "rec") return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [state]);

  const line = lines[takes.length];
  const send = async (ts: Take[]) => {
    setState("judge");
    const r = await judge(URL, code, pack.id, ts.map((t) => t.blob));
    if (gone.current) return;
    if (r === "code") return onWrong();
    if (typeof r === "object") {
      // scored: the recording has done its work
      ts.forEach((t) => t.free());
      all.current = [];
    }
    setCard(r);
    setState("idle");
  };
  const answer = async () => {
    stopSpeaking();
    setState("wait");
    try {
      const r = await record(MAX_SECS * 1000);
      if (gone.current) return r.stop();
      stop.current = r.stop;
      setSecs(0);
      setState("rec");
      const t = await r.done;
      stop.current = null;
      if (gone.current) return t.free();
      const ts = [...takes, t];
      all.current = ts;
      setTakes(ts);
      if (ts.length === lines.length) return void send(ts);
      setState("idle");
    } catch {
      setState("off");
    }
  };
  const again = () => {
    if (card && typeof card === "object" && card.overall !== null) setBefore(card.overall);
    all.current.forEach((t) => t.free());
    all.current = [];
    setCard(null);
    setTakes([]);
  };

  if (state === "off") return (
    <div>
      <p className="mb-4 rounded-card bg-surface p-5 text-[1.05rem]">The microphone is off for this site. Turn it on in your browser’s settings, or rehearse without the coach.</p>
      <button type="button" onClick={onAlone} className={buttonClass("primary", "w-full")}>Rehearse without it</button>
    </div>
  );
  if (state === "judge") return <p role="status" className="grid min-h-[50dvh] place-items-center font-display text-[2.4rem] font-bold uppercase"><span className="animate-pulse">Listening back…</span></p>;
  if (typeof card === "string") return (
    <div role="alert">
      <p className="mb-4 rounded-card bg-surface p-5 text-[1.15rem] font-semibold">{SAY[card]}</p>
      {(card === "noscore" || card === "offline") && <button type="button" onClick={() => void send(takes)} className={buttonClass("primary", "w-full")}>Try again</button>}
      <button type="button" onClick={onAlone} className={buttonClass("ghost", "mt-2 w-full")}>Rehearse without it</button>
    </div>
  );
  if (card) return <Result card={card} before={before} onAgain={again} />;
  return (
    <article>
      <h1 className="mb-2 text-[1.6rem] text-accent">Rehearse it</h1>
      <p className="mb-3"><Inline text={cap(rp.scene)} /></p>
      <div key={takes.length} className="rise">
        {line ? (
          <p className="flex items-end gap-3">
            <span className="flex-1 font-display text-[2.1rem] font-bold leading-[1.04]">“{line}”</span>
            <button type="button" disabled={state === "rec"} onClick={() => void speak(plain(line), 1, faceFor(pack))} aria-label="Hear them say it" className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-muted text-accent"><Volume2 size={21} aria-hidden /></button>
          </p>
        ) : <p className="font-display text-[2.1rem] font-bold leading-[1.04]">You speak first</p>}
      </div>
      <p className="my-4"><span className="tag mr-2 text-accent">Your goal</span><Inline text={cap(rp.goal)} /></p>
      {state === "rec" ? (
        <button type="button" onClick={() => stop.current?.()} aria-label="I’ve answered" className="relative flex min-h-[104px] w-full items-center justify-center overflow-hidden rounded-card bg-surface">
          <span aria-hidden className="absolute inset-y-0 left-0 bg-danger/25 transition-[width] duration-1000 ease-linear" style={{ width: `${(secs / MAX_SECS) * 100}%` }} />
          <span className="stat relative -mt-4 flex items-center gap-3 text-[3rem]"><Square size={22} fill="currentColor" className="text-danger" aria-hidden />{secs}</span>
          <span className="tag absolute bottom-2.5">Tap when you’ve said it</span>
        </button>
      ) : <button type="button" disabled={state === "wait"} onClick={() => void answer()} className={buttonClass("primary", "min-h-14 w-full")}><Mic size={20} aria-hidden />Answer</button>}
      {takes.length === 0 && state === "idle" && <button type="button" onClick={() => saveCoach("")} className={buttonClass("ghost", "mt-2 w-full")}>Turn off the coach</button>}
    </article>
  );
}

const STATUS = {
  unclear: ["Couldn’t hear you clearly", "No score this time. Move closer to the microphone and say it again."],
  offtopic: ["That was another conversation", "Answer the person in the scene, and the coach can score it."],
  distress: ["Let’s stop here", "This isn’t one to score. If things are heavy right now, please talk to someone you trust. If you’re in the US and might hurt yourself, call or text 988, any time."],
} as const;

function Result({ card, before, onAgain }: { card: Card; before: number | null; onAgain: () => void }) {
  if (card.status !== "ok") return (
    <div className="rise">
      <h1 className="text-[2.6rem]">{STATUS[card.status][0]}</h1>
      <p className="my-5 text-[1.15rem]">{STATUS[card.status][1]}</p>
      {card.status !== "distress" && <button type="button" onClick={onAgain} className={buttonClass("primary", "w-full")}>Say it again</button>}
    </div>
  );
  const up = before !== null && card.overall !== null ? card.overall - before : 0;
  return (
    <div className="rise space-y-3">
      <h1 className="sr-only">Your score</h1>
      <p className="flex items-end justify-between">
        {card.overall === null ? <span className="font-display text-[2rem] font-bold">Not enough to score</span> : <span className="stat text-[6rem] text-accent">{card.overall}<span className="text-[2rem] text-ink-muted">/5</span></span>}
        {up > 0 && <span className="pop stat pb-3 text-[2.2rem] text-accent">+{up}</span>}
      </p>
      {card.change ? (
        <section className="rounded-card bg-lens-tint p-5 ring-1 ring-accent/60">
          <h2 className="mb-3 text-[1.4rem] text-accent">Change one line</h2>
          <p className="text-ink-muted line-through decoration-1">{card.change.original}</p>
          <p className="mt-2 font-display text-[1.75rem] font-bold leading-[1.08]">{card.change.better}</p>
          <p className="mt-3 text-[0.98rem]">{card.change.why}</p>
        </section>
      ) : card.overall !== null && card.overall >= 4 && <p className="rounded-card bg-lens-tint p-5 font-display text-[1.75rem] font-bold leading-[1.08]">Nothing to fix. Say it for real.</p>}
      <button type="button" onClick={onAgain} className={buttonClass("primary", "min-h-14 w-full")}>Say it again</button>
      {card.refer && <p className="rounded-card bg-surface p-4 text-[0.98rem]">You mentioned something legal, medical or about your status. The coach doesn’t advise on that. HR, an attorney or a doctor can.</p>}
      {card.landed && <section className="rounded-card bg-surface p-5"><h2 className="mb-2 text-[1.4rem]">This landed</h2><p className="text-[1.1rem] font-semibold">“{card.landed.quote}”</p><p className="mt-2 text-[0.95rem] text-ink-muted">{card.landed.why}</p></section>}
      <ul className="space-y-2">
        {card.rows.map((r) => (
          <li key={r.area} className="rounded-card bg-surface p-4">
            <span className="flex items-center justify-between gap-3"><span className="font-semibold">{r.area}</span><span aria-label={r.score === null ? "Not scored" : `${r.score} of 5`} className="flex gap-1">{r.score === null ? <span className="text-ink-muted">Not sure</span> : [1, 2, 3, 4, 5].map((n) => <span key={n} aria-hidden className={`h-2.5 w-5 rounded-full ${n <= r.score! ? "bg-accent" : "bg-line"}`} />)}</span></span>
            {r.why && <span className="mt-1.5 block text-[0.95rem] text-ink-muted">{r.why}</span>}
          </li>
        ))}
      </ul>
      <p className="text-[0.9rem] text-ink-muted">{card.wpm ? `${card.wpm} words a minute · ` : ""}{card.fillers} filler {card.fillers === 1 ? "word" : "words"}. Scored by AI, and it can be wrong.</p>
    </div>
  );
}
