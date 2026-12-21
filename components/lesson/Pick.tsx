"use client";
import { Check, X } from "lucide-react";
import { Inline } from "@/components/content/Inline";
import type { LessonPack } from "@/lib/content/schemas";
import { afterFirst } from "@/lib/lesson/shape";

/** A before/after pair as a choice between two lines. `picked`: 1 = the one that lands. */
export function Pick({ pair, picked, onPick }: { pair: LessonPack["beforeAfter"][number]; picked?: number; onPick: (v: 0 | 1) => void }) {
  const done = picked !== undefined;
  const lines = [{ text: pair.after, v: 1 as const }, { text: pair.before, v: 0 as const }];
  if (!afterFirst(pair.before)) lines.reverse();
  return (
    <article>
      <h1 className="mb-6 text-[2.5rem] lg:text-[3.2rem]">Which one lands?</h1>
      <ul className="space-y-4">
        {lines.map(({ text, v }, i) => (
          <li key={v} className={`rise ${i ? "pl-6" : "pr-6"}`} style={{ animationDelay: `${i * 120}ms` }}>
            <button type="button" disabled={done} onClick={() => { navigator.vibrate?.(12); onPick(v); }}
              className={`relative w-full rounded-[24px] p-5 text-left text-[1.2rem] font-semibold leading-snug transition-[background-color,opacity,transform] duration-300 ${i ? "rounded-br-[6px]" : "rounded-bl-[6px]"} ${!done ? "bg-surface-muted hover:-translate-y-0.5 hover:bg-line" : v ? "bg-accent text-accent-ink" : "bg-surface text-ink-muted"}`}>
              <Inline text={text} />
              {done && <span className={`pop absolute -top-4 grid size-9 place-items-center rounded-full ring-4 ring-bg ${i ? "-left-3" : "-right-3"} ${v ? "bg-ink text-bg" : "bg-surface-muted text-ink-muted"}`}>{v ? <Check size={18} aria-label="Lands" /> : <X size={18} aria-label="Falls flat" />}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div role="status" className="mt-6 min-h-20">
        {done && <p className="pop stat text-[2.4rem] text-accent">{picked ? "Good read." : "Not here."}</p>}
        {done && pair.note && <p className="mt-2 text-ink-muted"><Inline text={pair.note} /></p>}
      </div>
    </article>
  );
}
