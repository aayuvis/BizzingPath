"use client";
import { useEffect, useState } from "react";
import { Volume2, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { BANK, COACH, type Word } from "@/lib/accent/data";
import { LENS_LABEL } from "@/lib/content/labels";
import type { Lens } from "@/lib/content/schemas";
import { speak, stopSpeaking, warm } from "@/lib/speech/device";
import { watchIn } from "@/lib/accent/mouth";
import { Beats } from "./Beats";
import { MouthStage, useMouth } from "./MouthPlayer";
import { SayIt } from "./SayIt";

/** Word by word: hear it, see where yours may differ, say it, compare. */
export function WordRun({ words, lens, onSaid, onNext, onClose }: { words: Word[]; lens: Lens; onSaid: (word: string) => void; /** a course goes on from here */ onNext?: () => void; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const [good, setGood] = useState<string[]>([]);
  const w = words[at];
  useEffect(() => {
    warm();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
      stopSpeaking();
    };
  }, [onClose]);
  const next = (ok: boolean) => {
    stopSpeaking();
    if (ok) {
      onSaid(w.word);
      setGood([...good, w.word]);
    }
    if (onNext && at === words.length - 1) return onNext();
    if (words.length === 1) return onClose();
    setAt(at + 1);
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="Say the word" className="fixed inset-0 z-50 overflow-y-auto bg-bg">
      <div className="mx-auto flex min-h-dvh max-w-[620px] flex-col px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-[max(env(safe-area-inset-top),12px)]">
        <header className="mb-5 flex items-center gap-4">
          <button type="button" onClick={onClose} aria-label="Close" className="-ml-2 grid size-12 shrink-0 place-items-center rounded-full"><X size={24} aria-hidden /></button>
          {words.length > 1 && <span role="progressbar" aria-valuemin={0} aria-valuemax={words.length} aria-valuenow={at} aria-label="Words" className="flex flex-1 gap-1.5">{words.map((x, i) => <span key={x.word} className={`h-1.5 flex-1 rounded-full ${i < at ? "bg-accent" : i === at ? "bg-ink" : "bg-line"}`} />)}</span>}
        </header>
        {w ? <Card key={w.word} w={w} lens={lens} onNext={next} /> : (
          <div className="rise flex flex-1 flex-col justify-center">
            <p className="stat text-[7rem] text-accent">{good.length}<span className="text-[2.4rem] text-ink-muted">/{words.length}</span></p>
            <h1 className="mb-7 mt-2 text-[2.4rem]">{good.length ? "Use one of them today" : "Same words tomorrow"}</h1>
            <ul className="mb-8 space-y-3">{words.map((x) => <li key={x.word} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><span className="font-semibold">{x.word}</span><Beats say={x.say} stress={x.stress} size="sm" /></li>)}</ul>
            <button type="button" onClick={onClose} className={buttonClass("primary", "w-full")}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

function Card({ w, lens, onNext }: { w: Word; lens: Lens; onNext: (ok: boolean) => void }) {
  const [tried, setTried] = useState(false);
  const h = w.heard[lens];
  const mouth = useMouth(w.word, watchIn(w.phones, w.stress, w.watch ?? (h.as ? BANK.watch[h.sound] : []), !!w.last || (!!h.as && h.sound === "end")));
  return (
    <div className="rise flex flex-1 flex-col">
      <h1 className={`break-words text-[2.5rem] ${w.means ? "mb-2" : "mb-4"}`}>{w.word}</h1>
      {w.means && <p className="mb-4 text-[1.1rem]">{w.means}</p>}
      {w.say.length > 1 && <Beats say={w.say} stress={w.stress} />}
      {h.as && <p className="mt-3 text-[1rem] text-ink-muted">Often heard from {LENS_LABEL[lens]}: <strong className="whitespace-nowrap text-ink">{h.as}</strong></p>}
      <MouthStage mouth={mouth} phones={w.phones} onStop={stopSpeaking} />
      {w.fix && <p className="mt-3 rounded-card bg-surface p-5 text-[1.15rem] font-semibold leading-snug">{w.fix}</p>}
      <button type="button" onClick={() => void speak(w.sentence, 1, COACH)} className="mt-3 flex min-h-14 items-center gap-3 rounded-card bg-surface p-4 text-left">
        <Volume2 size={20} aria-hidden className="shrink-0 text-accent" /><span className="text-[1.05rem]">{w.sentence}</span>
      </button>
      <div className="sticky bottom-0 -mx-5 [@media(max-height:700px)]:static mt-auto bg-gradient-to-t from-bg from-80% to-transparent px-5 pb-1 pt-6">
        <SayIt word={w} onCoach={() => void mouth.play(1)} onTake={() => setTried(true)} />
        {tried && (
          <div className="rise mt-3 grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => onNext(false)} className={buttonClass("secondary", "min-h-14")}>Not yet</button>
            <button type="button" onClick={() => onNext(true)} className={buttonClass("primary", "min-h-14")}>Got it</button>
          </div>
        )}
      </div>
    </div>
  );
}
