"use client";
/** Speak like it's from here, one day: eight things they say, one at a time. Hear it, take a guess, then say it out loud. */
import { useState } from "react";
import { Volume2 } from "lucide-react";
import { Guess, Hear, shell, side } from "@/components/culture/SpeakPanels";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { lineOf, stepOf, type Step, type UsDay } from "@/lib/course";
import { THEM, YOU } from "@/lib/culture";
import { saveDay } from "@/lib/lesson/state";
import { VOICE, wrongFor } from "@/lib/speak";
import { speak, stopSpeaking } from "@/lib/speech/device";
import { DayDone, DayScreen } from "./bits";

export function UsRun({ day, today, onClose }: { day: UsDay; today: number; onClose: () => void }) {
  const [at, setAt] = useState(0), of = day.steps.length;
  const next = () => { stopSpeaking(); if (at === of - 1) saveDay("americanisms", day.id, today); setAt(at + 1); };
  return (
    <DayScreen title={day.title} at={at} of={of} onClose={onClose}>
      {at < of ? <Card key={day.steps[at]} s={stepOf(day.steps[at])} photo={day.photo} next={next} last={at === of - 1} /> : <DayDone course="americanisms" day={day.id} line={lineOf(day.use)} voice={day.use[0] === "f" ? THEM : YOU} onDone={onClose} />}
    </DayScreen>
  );
}

function Card({ s, photo, next, last }: { s: Step; photo: string; next: () => void; last: boolean }) {
  const [open, setOpen] = useState(false);
  const label = last ? "Finish" : "Next";
  const hidden = s.k === "fast" && !s.x.wrong && !open;
  const top = {
    fast: () => ({ tag: "They say", big: hidden ? "Tap. What did they say?" : `“${(s as { x: { say: string } }).x.say}”` }),
    saying: () => ({ tag: "Somebody says", big: `“${(s as { x: { say: string } }).x.say}”` }),
    swap: () => ({ tag: "You’re about to say", big: `“${(s as { x: { home: string } }).x.home}”` }),
    talk: () => ({ tag: (s as { x: { where: string } }).x.where, big: `“${(s as { x: { they: string } }).x.they}”` }),
    number: () => ({ tag: "It’s on the slide. How do you say it?", big: (s as { x: { write: string } }).x.write }),
  }[s.k]();
  const heard = s.k === "fast" ? { text: s.x.say, voice: VOICE.they } : s.k === "talk" ? { text: s.x.they, voice: THEM } : null;
  return (
    <section aria-label={top.tag} className={`${shell} rise flex flex-1 flex-col lg:my-auto lg:flex-none`}>
      <div className={`${side} max-lg:flex-1`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(`/art/scene-${photo}.webp`)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_18%]" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/70 via-45% to-night/10" />
        {heard && <button type="button" onClick={() => void speak(heard.text, 1, heard.voice)} aria-label={hidden ? "Hear it" : `Hear: ${heard.text}`} className="mb-4 grid size-16 place-items-center rounded-full bg-accent text-accent-ink"><Volume2 size={28} aria-hidden /></button>}
        <p className="mb-2 font-semibold">{top.tag}</p>
        <h1 className="!normal-case text-[2.5rem] !leading-[0.95] lg:text-[3.3rem]">{top.big}</h1>
        {hidden && <button type="button" onClick={() => setOpen(true)} className="mt-2 min-h-11 self-start text-ink-muted underline underline-offset-4">Show me the words</button>}
      </div>
      {s.k === "fast" && <Guess id={s.x.id} right={s.x.means} wrong={wrongFor(s.x)} why={s.x.tip} next={label} onPick={() => setOpen(true)} onNext={next} />}
      {s.k === "number" && <Guess id={s.x.id} right={s.x.say} wrong={s.x.wrong} why={s.x.why} next={label} onNext={next} />}
      {s.k === "saying" && <Guess id={s.x.id} right={s.x.means} wrong={s.x.wrong} next={label} onPick={() => void speak(s.x.line, 1, YOU)} onNext={next}><Line text={s.x.line} say={s.x.use === "say"} /></Guess>}
      {s.k === "talk" && <Guess id={s.x.id} right={s.x.you} wrong={[s.x.flop]} why={s.x.why} next={label} onPick={() => void speak(s.x.you, 1, YOU)} onNext={next}><Line text={s.x.you} say /></Guess>}
      {s.k === "swap" && (
        <div aria-live="polite" className="flex min-h-[250px] flex-col justify-center p-5 lg:p-7">
          {open ? (
            <div className="rise">
              <p className="text-ink-muted">Here you’d say</p>
              <p className="mt-2 font-display text-[2.1rem] font-bold leading-[1] text-accent lg:text-[2.6rem]">“{s.x.here}”</p>
              <p className="mt-3 text-[1.05rem] leading-snug">{s.x.why}</p>
              <Line text={s.x.here} say />
              <button type="button" onClick={next} className={buttonClass("primary", "mt-6 w-full")}>{label}</button>
            </div>
          ) : (
            <>
              <p className="mb-5 text-center text-[1.1rem] text-ink-muted">Say it out loud, the way you’d say it here.</p>
              <button type="button" onClick={() => { setOpen(true); void speak(s.x.here, 1, YOU); }} className={buttonClass("primary", "w-full")}>How they say it here</button>
            </>
          )}
        </div>
      )}
    </section>
  );
}

/** Theirs to hear again, and to say after her when it is one worth saying. */
const Line = ({ text, say }: { text: string; say: boolean }) => (
  <div className="mt-4 flex items-center gap-3 rounded-control bg-bg p-3"><Hear text={text} voice="me" /><p className="min-w-0 leading-snug">{say && <b className="block text-[0.9rem] text-accent">Now you, out loud</b>}{text}</p></div>
);
