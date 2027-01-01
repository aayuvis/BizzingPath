"use client";
import { useCallback, useState } from "react";
import { Check } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import type { Word } from "@/lib/accent/data";
import { FREE_WORDS } from "@/lib/accent/free";
import { EMPTY, known, said, type AccentLog } from "@/lib/accent/plan";
import { LENS_LABEL } from "@/lib/content/labels";
import { LENSES, type Lens } from "@/lib/content/schemas";
import { saveAccent, useKey } from "@/lib/lesson/state";
import { useLens } from "@/lib/store";
import { dayNumber } from "@/lib/today";
import { Beats } from "./Beats";
import { WordRun } from "./WordRun";

/** Ten words to say, for someone who hasn't joined. What they get right counts in the app later, on the same device. */
export function TenWords() {
  const mine = useLens() ?? "IN";
  const [other, setOther] = useState<Lens | null>(null), [run, setRun] = useState<Word[] | null>(null);
  const log = useKey<AccentLog>("bp_accent", EMPTY) ?? EMPTY, lens = other ?? mine;
  const close = useCallback(() => setRun(null), []);
  return (
    <>
      <h2 className="mb-3 mt-8 text-[1.5rem]">I learned English in</h2>
      <div role="group" aria-label="I learned English in" className="flex flex-wrap gap-2">
        {LENSES.map((l) => <button key={l} type="button" aria-pressed={l === lens} onClick={() => setOther(l)} className={`min-h-11 rounded-full px-4 font-bold ${l === lens ? "bg-ink text-bg" : "bg-surface-muted"}`}>{LENS_LABEL[l]}</button>)}
      </div>
      <button type="button" onClick={() => setRun(FREE_WORDS)} className={buttonClass("primary", "mt-6 w-full sm:w-auto")}>Say all ten</button>
      <ul aria-label="Ten free words" className="mt-6 grid gap-2 sm:grid-cols-2">
        {FREE_WORDS.map((w) => (
          <li key={w.word}>
            <button type="button" onClick={() => setRun([w])} className="flex min-h-[68px] w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-card bg-surface px-4 py-3 text-left hover:bg-surface-muted">
              <span className="flex items-center gap-2 font-semibold">{known(log, w.word) && <Check size={17} className="shrink-0 text-accent" aria-label="Known" />}{w.word}</span>
              <Beats say={w.say} stress={w.stress} size="sm" />
            </button>
          </li>
        ))}
      </ul>
      {run && <WordRun words={run} lens={lens} onSaid={(w) => saveAccent((l) => said(l, w, dayNumber()))} onClose={close} />}
    </>
  );
}
