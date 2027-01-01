"use client";
import { useCallback, useState } from "react";
import { Check } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import type { Word } from "@/lib/accent/data";
import { FREE_WORDS } from "@/lib/accent/free";
import { EMPTY, known, said, type AccentLog } from "@/lib/accent/plan";
import { saveAccent, useKey } from "@/lib/lesson/state";
import { useToldLens } from "@/lib/store";
import { dayNumber } from "@/lib/today";
import { Beats } from "./Beats";
import { WordRun } from "./WordRun";

/** Ten words to say, for someone who hasn't joined. What they get right counts in the app later, on the same device. */
export function TenWords() {
  const lens = useToldLens() ?? "US"; // no need to ask: without an answer, nothing is assumed
  const [run, setRun] = useState<Word[] | null>(null);
  const log = useKey<AccentLog>("bp_accent", EMPTY) ?? EMPTY;
  const close = useCallback(() => setRun(null), []);
  return (
    <>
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
