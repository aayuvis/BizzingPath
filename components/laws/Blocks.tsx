"use client";
import { useEffect, useState } from "react";
import { Prompts } from "@/components/ai/Prompts";
import { buttonClass } from "@/components/ui/Button";
import type { Block, Option } from "@/lib/laws";
import { saveLaws, saveTool, useKey, type ToolNotes } from "@/lib/lesson/state";
import { NO_LAWS, type LawsLog } from "@/lib/laws";
import { CHOICE } from "./bits";

const LEVELS = [["Not yet", "Go back to How, and do the questions again tomorrow. That’s normal the first time."], ["Yes, with my notes", "Good. Do it once more next week, on a new case. Then put the notes away."], ["Yes, without notes", "Then it’s yours. Show it to one person this month. Teaching it is the last test."]] as const;

export function Blocks({ b, id, picks, onPick }: { b: Block[]; id: string; picks: Record<string, number>; onPick: (k: string, i: number) => void }) {
  return <>{b.map((x, i) => <One key={i} x={x} id={id} picks={picks} onPick={onPick} />)}</>;
}
function One({ x, id, picks, onPick }: { x: Block; id: string; picks: Record<string, number>; onPick: (k: string, i: number) => void }) {
  switch (x[0]) {
    case "kick": return <p className="font-semibold text-ink-muted">{x[1]}</p>;
    case "h": return <h2 className="text-[2.1rem] lg:text-[2.6rem]">{x[1]}</h2>;
    case "q": return <h2 className="!font-sans text-[1.3rem] !normal-case !leading-snug !tracking-normal lg:text-[1.5rem]">{x[1]}</h2>;
    case "big": return <p className="text-[1.12rem] leading-relaxed lg:text-[1.25rem]">{x[1]}</p>;
    case "p": return <p>{x[1]}</p>;
    case "mut": return <p className="text-ink-muted">{x[1]}</p>;
    case "say": return <p className="rounded-card bg-accent p-5 text-[1.2rem] font-semibold leading-snug text-accent-ink">{x[1]}</p>;
    case "they": return <p className="justify-self-start rounded-card rounded-bl-[4px] bg-surface-muted p-4 font-semibold">{x[1]}</p>;
    case "draw": return <div dangerouslySetInnerHTML={{ __html: x[1] }} />; // our own drawing, from our own server
    case "ul": return <ul className="list-disc space-y-2 pl-5 marker:text-accent">{x[1].map((t) => <li key={t}>{t}</li>)}</ul>;
    case "ol": return <ol className="list-decimal space-y-2 pl-5 marker:font-bold marker:text-accent">{x[1].map((t) => <li key={t}>{t}</li>)}</ol>;
    case "way": return <ol className="list-decimal space-y-1.5 pl-5 marker:font-bold marker:text-accent">{x[1].map(([n, t]) => <li key={n}><strong>{n}</strong> <span className="text-ink-muted">{t}</span></li>)}</ol>;
    case "box": return <div className={`rounded-card bg-surface p-4 ${x[3] ? "ring-2 ring-accent" : ""}`}><p className="text-[0.95rem] font-semibold text-ink-muted">{x[1]}</p><p className="mt-0.5">{x[2]}</p></div>;
    case "final": return <div className="space-y-2.5 rounded-card bg-accent p-5 text-accent-ink"><h3 className="text-[1.6rem]">{x[1]}</h3>{x[2].map((t) => <p key={t} className="font-medium">{t}</p>)}</div>;
    case "film": return <a href={`/watch/?film=${x[1]}`} className={buttonClass("secondary", "justify-self-start")}>Watch the film, {Math.floor(x[2] / 60)}:{String(x[2] % 60).padStart(2, "0")}</a>;
    case "link": return <a href={x[1]} target="_blank" rel="noopener" className="justify-self-start py-2 font-semibold underline underline-offset-4">{x[2]}</a>;
    case "ask": return <Ask options={x[2]} pick={picks[x[1]]} onPick={(i) => onPick(x[1], i)} />;
    case "write": return <Write id={id} i={x[1]} label={x[2]} />;
    case "clock": return <Clock steps={x[1]} />;
    case "prompts": return <Prompts prompts={x[1]} keep={x[2]} />;
    case "level": return <Level id={id} />;
  }
}

/** The reason for an answer may be under the edge of a small screen: bring it up. */
const show = (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest" });
function Ask({ options, pick, onPick }: { options: Option[]; pick?: number; onPick: (i: number) => void }) {
  return (
    <div className="grid gap-2.5">
      {options.map(([line, why, right], i) => (
        <button key={line} type="button" aria-expanded={pick === i} onClick={() => onPick(i)} className={`${CHOICE} ${pick === i ? (right ? "border-accent" : "border-ink-muted") : "border-line"}`}>
          {line}
          {pick === i && <span ref={show} className={`mt-2 block ${right ? "" : "text-ink-muted"}`}>{!!right && <strong className="text-accent">This is the one. </strong>}{why}</span>}
        </button>
      ))}
    </div>
  );
}
function Level({ id }: { id: string }) {
  const at = (useKey<LawsLog>("bp_laws", NO_LAWS) ?? NO_LAWS).level[id];
  return <div className="grid gap-2.5">{LEVELS.map(([l, then], i) => <button key={l} type="button" aria-pressed={at === i} onClick={() => saveLaws((x) => ({ ...x, level: { ...x.level, [id]: i as 0 | 1 | 2 } }))} className={`${CHOICE} ${at === i ? "border-accent" : "border-line"}`}>{l}{at === i && <span className="mt-1.5 block text-ink-muted">{then}</span>}</button>)}</div>;
}
/** Their own case. On this device only, with their other notes: never in the move link, never sent. */
function Write({ id, i, label }: { id: string; i: number; label: string }) {
  const key = `law:${id}`, had = useKey<Record<string, ToolNotes>>("bp_tools", {})?.[key]?.f?.[i] ?? "";
  return (
    <label className="grid gap-2"><span>{label}</span>
      <textarea value={had} maxLength={2000} rows={4} onChange={(e) => { const t = e.target.value; saveTool(key, (n) => { const f = [...(n.f ?? [])]; for (let j = 0; j <= i; j++) f[j] ??= ""; f[i] = t; return { ...n, f }; }); }} className="w-full rounded-control border-2 border-line bg-surface p-3 text-[1rem]" />
    </label>
  );
}
/** One clock for the whole exercise: it runs on while they go from step to step. */
const TEN = 600;
let ends = 0, left = TEN;
const secs = () => (ends ? Math.max(0, Math.round((ends - Date.now()) / 1000)) : left);
function Clock({ steps }: { steps: [string, number][] }) {
  const [now, set] = useState(secs);
  useEffect(() => { const t = setInterval(() => set(secs()), 250); return () => clearInterval(t); }, []);
  const at = steps.findIndex((_, i) => TEN - now < steps.slice(0, i + 1).reduce((n, [, m]) => n + m * 60, 0));
  const go = () => { if (ends) { left = secs(); ends = 0; } else { if (left <= 0) left = TEN; ends = Date.now() + left * 1000; } set(secs()); };
  return (
    <div>
      <p role="timer" className="stat text-[2.4rem]">{at < 0 ? "Time. Say it out loud." : `${Math.floor(now / 60)}:${String(now % 60).padStart(2, "0")}  ${steps[at][0]}`}</p>
      <div className="mt-2 flex gap-2"><button type="button" onClick={go} className={buttonClass("primary", "!min-h-11")}>{ends && now ? "Pause" : "Start the clock"}</button><button type="button" onClick={() => { ends = 0; left = TEN; set(TEN); }} className={buttonClass("secondary", "!min-h-11")}>Reset</button></div>
    </div>
  );
}
