"use client";
import { useEffect, useState } from "react";
import { Turtle, Volume2, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { COACH, BANK, type Word } from "@/lib/accent/data";
import { LENS_LABEL } from "@/lib/content/labels";
import type { Lens } from "@/lib/content/schemas";
import { speak, stopSpeaking, warm } from "@/lib/speech/device";
import { Beats } from "./Beats";
import { SayIt } from "./SayIt";

/** Word by word: hear it, see where yours may differ, say it, compare. */
export function WordRun({ words, lens, onSaid, onClose }: { words: Word[]; lens: Lens; onSaid: (word: string) => void; onClose: () => void }) {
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
            <h1 className="mb-7 mt-2 text-[2.4rem]">{good.length ? "Use one of them today" : "Same five tomorrow"}</h1>
            <ul className="mb-8 space-y-3">{words.map((x) => <li key={x.word}><Beats say={x.say} stress={x.stress} size="sm" /></li>)}</ul>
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
  const sound = BANK.sounds.find((s) => s.key === h.sound)!;
  return (
    <div className="rise flex flex-1 flex-col">
      <h1 className="mb-4 break-words text-[2.5rem]">{w.word}</h1>
      <Beats say={w.say} stress={w.stress} />
      <div className="mt-5 flex gap-2.5">
        <button type="button" onClick={() => void speak(w.word, 1, COACH)} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-surface-muted px-5 font-bold text-accent"><Volume2 size={20} aria-hidden />Hear it</button>
        <button type="button" onClick={() => void speak(w.word, 0.6, COACH)} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-surface-muted px-5 font-bold text-accent"><Turtle size={20} aria-hidden />Slow</button>
      </div>
      <div className="mt-5 rounded-card bg-surface p-5">
        {h.as && <p className="mb-3"><span className="tag block">Often heard from {LENS_LABEL[lens]}</span><span className="mt-1 block text-[1.25rem] font-semibold text-ink-muted">{h.as}</span></p>}
        <p className="text-[1.15rem] font-semibold leading-snug">{w.fix}</p>
        {sound.key !== "stress" && h.as && <p className="mt-3 border-t border-line pt-3 text-[0.98rem] text-ink-muted"><strong className="text-ink">{sound.title}.</strong> {sound.how}</p>}
      </div>
      <button type="button" onClick={() => void speak(w.sentence, 1, COACH)} className="mt-3 flex min-h-14 items-center gap-3 rounded-card bg-surface p-4 text-left">
        <Volume2 size={20} aria-hidden className="shrink-0 text-accent" /><span className="text-[1.05rem]">{w.sentence}</span>
      </button>
      <div className="mt-auto pt-5">
        <SayIt word={w} onTake={() => setTried(true)} />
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
