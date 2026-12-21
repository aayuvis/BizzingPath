"use client";
import { useEffect, useState } from "react";
import { Check, Volume2 } from "lucide-react";
import { Inline } from "@/components/content/Inline";
import { buttonClass } from "@/components/ui/Button";
import type { LessonPack } from "@/lib/content/schemas";
import { cap, faceFor, rolesOf } from "@/lib/daily";
import { plain, speak, stopSpeaking } from "@/lib/speech/device";

const SECONDS = 20;

/**
 * The role-play, out loud against a clock, facing the person. No microphone: you hear their line,
 * answer, then tick what you covered from the lesson's own scoring list. Nothing is kept.
 */
export function Rehearse({ pack }: { pack: LessonPack }) {
  const rp = pack.roleplay!;
  const lines = rolesOf(pack);
  const face = faceFor(pack);
  const [turn, setTurn] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const [had, setHad] = useState<number[]>([]);
  useEffect(() => {
    if (!left) return;
    const t = setTimeout(() => setLeft((x) => (x ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  useEffect(() => stopSpeaking, []);
  const over = turn >= Math.max(1, lines.length);
  const line = lines[turn];
  const hear = () => void speak(plain(line), 1, face);
  const answered = () => {
    setLeft(null);
    setTurn(turn + 1);
  };
  return (
    <article>
      <div>
        <h1 className="mb-2 text-[1.6rem] text-accent">Rehearse it</h1>
        <p className="mb-3"><Inline text={cap(rp.scene)} /></p>
        {!over && line && (
          <p key={turn} className="rise flex items-end gap-3">
            <span className="flex-1 font-display text-[2.1rem] font-bold leading-[1.04]">“<Inline text={line} />”</span>
            <button type="button" onClick={hear} aria-label="Hear them say it" className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><Volume2 size={21} aria-hidden /></button>
          </p>
        )}
      </div>
      {!over ? (
        <div className="pt-4">
          <p className="mb-4"><span className="tag mr-2 text-accent">Your goal</span><Inline text={cap(rp.goal)} /></p>
          {left === null
            ? <button type="button" onClick={() => setLeft(SECONDS)} className={buttonClass("primary", "w-full")}>Answer out loud</button>
            : <button type="button" onClick={answered} aria-label="I’ve answered" className="relative flex min-h-[104px] w-full items-center justify-center overflow-hidden rounded-card bg-surface">
                <span aria-hidden className="absolute inset-y-0 left-0 bg-accent/25 transition-[width] duration-1000 ease-linear" style={{ width: `${(left / SECONDS) * 100}%` }} />
                <span className="stat relative -mt-4 text-[3rem] text-accent">{left || "Time"}</span>
                <span className="tag absolute bottom-2.5">Tap when you’ve said it</span>
              </button>}
        </div>
      ) : (
        <div className="rise pt-4">
          {rp.pass && <p className="mb-4 rounded-card bg-lens-tint p-5 text-[1.1rem] font-semibold"><span className="tag mb-1.5 block text-accent">You pass when</span><Inline text={cap(rp.pass)} /></p>}
          {!rp.pass && rp.branches.length > 0 && <ul className="mb-4 space-y-2">{rp.branches.map((b, i) => <li key={i} className="rounded-card bg-surface p-4"><Inline text={b} /></li>)}</ul>}
          {rp.rubric.length > 0 && (
            <>
              <p className="mb-3 flex items-baseline justify-between"><span className="tag">Tap what you covered</span><span className="stat text-[1.8rem] text-accent">{had.length}<span className="text-[1rem] text-ink-muted">/{rp.rubric.length}</span></span></p>
              <ul className="space-y-2">
                {rp.rubric.map((r, i) => {
                  const on = had.includes(i);
                  return (
                    <li key={i}>
                      <button type="button" aria-pressed={on} onClick={() => setHad(on ? had.filter((x) => x !== i) : [...had, i])} className={`flex w-full items-center gap-4 rounded-card p-4 text-left ${on ? "bg-lens-tint ring-2 ring-accent" : "bg-surface hover:bg-surface-muted"}`}>
                        <span className={`grid size-8 shrink-0 place-items-center rounded-full ${on ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>{on && <Check size={17} aria-hidden />}</span>
                        <span><span className="block font-semibold"><Inline text={r.area} /></span><span className="block text-[0.95rem] text-ink-muted"><Inline text={r.good} /></span></span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <button type="button" onClick={() => { setTurn(0); setHad([]); }} className={buttonClass("ghost", "mt-2 w-full")}>Go again</button>
        </div>
      )}
    </article>
  );
}
