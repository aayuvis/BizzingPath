"use client";
/** The film stops and asks. A pick shows how each line is read here; then the film goes on and shows its own. */
import { useEffect, useRef, useState } from "react";
import { Check, Play } from "lucide-react";
import type { Question } from "./Film";

export function Ask({ ask, onGo }: { ask: Question; onGo: () => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const go = useRef<HTMLButtonElement>(null);
  // the group, not its first line: a ring on one option would look like a hint
  useEffect(() => { (pick === null ? box : go).current?.focus(); }, [pick]);
  return (
    <div ref={box} tabIndex={-1} role="group" aria-label="What would you do?" className="rise absolute inset-x-0 bottom-[150px] top-[68px] z-20 overflow-y-auto bg-night/85 !outline-none">
      <div className="mx-auto flex min-h-full max-w-[720px] flex-col justify-center px-5 py-4 lg:px-10">
        {pick === null ? <p className="mb-5 font-display text-[1.9rem] font-bold leading-[1.02] lg:text-[2.8rem]">{ask.q}</p> : <p role="status" className="mb-3 text-[1rem] font-semibold text-ink-muted">How each one is read here</p>}
        <ul className="space-y-2.5">
          {ask.opts.map(([line, read], i) => {
            const best = pick !== null && i === ask.ans;
            return (
              <li key={line}>
                <button type="button" disabled={pick !== null} aria-pressed={pick === i} onClick={() => setPick(i)} className={`block min-h-14 w-full rounded-card px-4 py-3 text-left transition-colors ${best ? "bg-accent text-accent-ink" : pick === i ? "bg-surface-muted ring-2 ring-ink/60" : "bg-surface-muted"}`}>
                  <span className="flex items-start gap-2 text-[1.1rem] font-bold leading-snug lg:text-[1.25rem]">{best && <Check size={22} className="shrink-0" aria-label="Lands best" />}{line}</span>
                  {pick !== null && <span className={`mt-1 block text-[0.98rem] leading-snug ${best ? "" : "text-ink-muted"}`}>{read}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-4">
          {pick === null
            ? <button type="button" onClick={onGo} className="min-h-11 px-1 font-semibold text-ink-muted">Skip</button>
            : <button ref={go} type="button" onClick={onGo} className="inline-flex min-h-14 items-center gap-3 rounded-control bg-ink px-6 font-bold text-bg"><Play size={20} fill="currentColor" aria-hidden />See what happens</button>}
        </div>
      </div>
    </div>
  );
}
