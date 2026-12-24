"use client";
import { Check, X } from "lucide-react";
import { Inline } from "@/components/content/Inline";
import type { LessonPack } from "@/lib/content/schemas";
import { afterFirst } from "@/lib/lesson/shape";

/**
 * A before/after pair as a choice between two ways to handle the same moment. `picked`: 1 = the better one.
 * It says what the moment is about, and afterwards why (the lesson's own score line). The owner, 24 Dec 2026:
 * "Don't understand this card. Which one lands?" No slang on a card for people new to it.
 */
export function Pick({ topic, why, pair, picked, onPick }: { topic: string; why?: string; pair: LessonPack["beforeAfter"][number]; picked?: number; onPick: (v: 0 | 1) => void }) {
  const done = picked !== undefined;
  const lines = [{ text: pair.after, v: 1 as const }, { text: pair.before, v: 0 as const }];
  if (!afterFirst(pair.before)) lines.reverse();
  return (
    <article>
      <p className="tag mb-3 text-accent">{topic}</p>
      <h1 className="text-[2.5rem] lg:text-[3.2rem]">Which one works better?</h1>
      <p className="mb-7 mt-2 text-[1.08rem] text-ink-muted">Two ways to handle the same moment. Tap the one you’d choose.</p>
      <ul className="space-y-4">
        {lines.map(({ text, v }, i) => (
          <li key={v} className={`rise ${i ? "pl-6" : "pr-6"}`} style={{ animationDelay: `${i * 120}ms` }}>
            <button type="button" disabled={done} onClick={() => { navigator.vibrate?.(12); onPick(v); }}
              className={`relative w-full rounded-[24px] p-5 text-left text-[1.2rem] font-semibold leading-snug transition-[background-color,opacity,transform] duration-300 ${i ? "rounded-br-[6px]" : "rounded-bl-[6px]"} ${!done ? "bg-surface-muted hover:-translate-y-0.5 hover:bg-line" : v ? "bg-accent text-accent-ink" : "bg-surface text-ink-muted"}`}>
              <Inline text={text} />
              {done && <span className={`pop absolute -top-4 grid size-9 place-items-center rounded-full ring-4 ring-bg ${i ? "-left-3" : "-right-3"} ${v ? "bg-ink text-bg" : "bg-surface-muted text-ink-muted"}`}>{v ? <Check size={18} aria-label="Works better" /> : <X size={18} aria-label="Works less well" />}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div role="status" className="mt-6 min-h-20">
        {done && <p className="pop text-[1.3rem] font-semibold text-accent">{picked ? "Yes. That one works better." : "The other one works better."}</p>}
        {done && (pair.note || why) && <p className="mt-2 leading-relaxed"><span className="tag mb-1 block">What makes the difference</span><Inline text={pair.note ?? why!} /></p>}
      </div>
    </article>
  );
}
