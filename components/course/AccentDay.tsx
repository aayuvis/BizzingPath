"use client";
/** Pronounce better, one day: how it is at home and here, can you hear it, five words out loud, one line for today. */
import { useState } from "react";
import { EarDrill } from "@/components/accent/EarDrill";
import { WordRun } from "@/components/accent/WordRun";
import { COACH, type Day } from "@/lib/accent/data";
import { heardWell, said, type AccentLog } from "@/lib/accent/plan";
import { LENS_LABEL } from "@/lib/content/labels";
import type { Lens } from "@/lib/content/schemas";
import { wordsFor } from "@/lib/course";
import { saveAccent, saveDay } from "@/lib/lesson/state";
import { DayDone, DayScreen } from "./bits";

export function AccentDay({ day, lens, log, today, onClose }: { day: Day; lens: Lens; log: AccentLog; today: number; onClose: () => void }) {
  const [step, setStep] = useState<"hear" | "say" | "done">("hear");
  const [words] = useState(() => wordsFor(day, log.words ? log : { words: {}, ear: {} }));
  if (step === "hear")
    return <EarDrill sound={{ ...day, demo: day.look }} home={lens === "US" ? undefined : { at: `Where you learned it: ${LENS_LABEL[lens]}`, text: day.home[lens] }} rounds={6} onDone={(n) => saveAccent((l) => heardWell(l, day.id, n))} onNext={() => setStep("say")} onClose={onClose} />;
  if (step === "say")
    return <WordRun words={words} lens={lens} onSaid={(w) => saveAccent((l) => said(l, w, today))} onNext={() => { saveDay("accent", day.id, today); setStep("done"); }} onClose={onClose} />;
  return <DayScreen title={day.title} at={3} of={3} onClose={onClose}><DayDone course="accent" day={day.id} line={words[0].sentence} voice={COACH} onDone={onClose} /></DayScreen>;
}
