"use client";
/** Say it better: a sentence from home, then the way it's said here. Fast talk: hear it, guess it. */
import { useState } from "react";
import { Volume2 } from "lucide-react";
import { subRow } from "@/components/shell/SubNav";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { mix } from "@/lib/culture";
import { SPEAK, VOICE, wrongFor } from "@/lib/speak";
import { speak, stopSpeaking } from "@/lib/speech/device";
import { dayNumber } from "@/lib/today";

const chip = (on: boolean) => `min-h-11 shrink-0 rounded-control px-3.5 text-[0.92rem] font-semibold ${on ? "bg-accent text-accent-ink" : "bg-surface-muted hover:bg-line"}`;
const NUMBERS = "Numbers and dates";
const PHOTO: Record<string, string> = { Email: "W1", "In a meeting": "W8", "Asking for something": "3.6", "On the phone": "1.11", "Same word, other meaning": "W7", "Out and about": "H4", [NUMBERS]: "4.11", "Words that melt": "1.4", "Short answers": "W3", "They say this, they mean that": "3.4" };
const Photo = ({ group }: { group: string }) => (
  <>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={asset(`/art/scene-${PHOTO[group]}.webp`)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_18%]" />
    <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/70 via-45% to-night/10" />
  </>
);
const Groups = ({ names, at, pick }: { names: string[]; at: string; pick: (g: string) => void }) => (
  <div className={subRow.replace("mb-5", "mb-3")} role="group" aria-label="Which ones">
    {names.map((g) => <button key={g} type="button" aria-pressed={g === at} onClick={() => { stopSpeaking(); pick(g); }} className={chip(g === at)}>{g}</button>)}
  </div>
);
export const Hear = ({ text, voice }: { text: string; voice: "me" | "they" }) => <button type="button" onClick={() => void speak(text, 1, VOICE[voice])} aria-label={`Hear: ${text}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-muted hover:bg-line"><Volume2 size={19} aria-hidden /></button>;
const Row = ({ head, sub, children }: { head: string; sub?: string; children: React.ReactNode }) => (
  <li>
    <details className="group rounded-card bg-surface p-4">
      <summary className="flex cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1"><b className="block text-[1.08rem] leading-snug">{head}</b>{sub && <span className="mt-0.5 block leading-snug text-ink-muted">{sub}</span>}</span>
        <span aria-hidden className="font-display text-[1.5rem] text-accent transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  </li>
);
/** Three guesses, then the answer. Used for numbers and for fast talk. */
export function Guess({ id, right, wrong, why, next = "Next one", onNext, onPick, children }: { id: string; right: string; wrong: readonly string[]; why?: string; next?: string; onNext: () => void; onPick?: () => void; /** after the answer */ children?: React.ReactNode }) {
  const [picked, setPicked] = useState<number | null>(null);
  const c = mix(id, right, wrong);
  return (
    <div aria-live="polite" className="flex flex-col lg:justify-center">
      {picked === null ? c.options.map((o, i) => (
        <button key={o} type="button" onClick={() => { setPicked(i); onPick?.(); }} className="flex min-h-[72px] w-full items-center gap-4 border-t border-line px-5 py-3 text-left text-[1.1rem] font-semibold leading-snug first:border-0 hover:bg-surface-muted"><span aria-hidden className="stat w-5 text-[1.5rem] text-accent">{i + 1}</span>{o}</button>
      )) : (
        <div className="rise p-5 lg:p-7">
          <p className={`font-display text-[1.7rem] font-bold uppercase leading-none ${picked === c.ans ? "text-accent" : ""}`}>{picked === c.ans ? "You got it" : "Not that one"}</p>
          <p className="mt-3 text-[1.5rem] font-semibold leading-tight">{right}</p>
          {why && <p className="mt-3 leading-snug text-ink-muted">{why}</p>}
          {children}
          <button type="button" onClick={onNext} className={buttonClass("primary", "mt-6 w-full")}>{next}</button>
        </div>
      )}
    </div>
  );
}
export const shell = "overflow-hidden rounded-[26px] bg-surface lg:grid lg:grid-cols-2";
export const side = "relative isolate flex min-h-[260px] flex-col justify-end p-5 lg:min-h-[440px] lg:p-7";
/** Each day opens on another one. */
const first = (n: number) => dayNumber() % n;

const BETTER = [...new Set(SPEAK.swaps.map((x) => x.group)), NUMBERS];
export function Better() {
  const [group, setGroup] = useState(BETTER[0]);
  return (
    <>
      <Groups names={BETTER} at={group} pick={setGroup} />
      {group === NUMBERS ? <Numbers /> : <Swaps key={group} group={group} />}
    </>
  );
}

function Swaps({ group }: { group: string }) {
  const all = SPEAK.swaps.filter((x) => x.group === group);
  const [i, setI] = useState(() => first(all.length));
  const [open, setOpen] = useState(false);
  const x = all[i];
  return (
    <>
      <section aria-label="Say it better" className={shell}>
        <div className={side}>
          <Photo group={group} />
          <p className="mb-2 font-semibold">You’re about to say</p>
          <h2 key={x.id} className="rise !normal-case text-[2.4rem] !leading-[0.95] lg:text-[3.3rem]">“{x.home}”</h2>
        </div>
        <div aria-live="polite" className="flex min-h-[270px] flex-col justify-center p-5 lg:p-7">
          {open ? (
            <div className="rise">
              <p className="text-ink-muted">Here you’d say</p>
              <div className="mt-2 flex items-center gap-3"><p className="flex-1 font-display text-[2.1rem] font-bold leading-[1] text-accent lg:text-[2.6rem]">“{x.here}”</p><Hear text={x.here} voice="me" /></div>
              <p className="mt-4 text-[1.08rem] leading-snug">{x.why}</p>
              <button type="button" onClick={() => { stopSpeaking(); setOpen(false); setI((i + 1) % all.length); }} className={buttonClass("primary", "mt-6 w-full")}>Next one</button>
            </div>
          ) : (
            <>
              <p className="mb-5 text-center text-[1.1rem] text-ink-muted">Say it out loud, the way you’d say it here.</p>
              <button type="button" onClick={() => { setOpen(true); void speak(x.here, 1, VOICE.me); }} className={buttonClass("primary", "w-full")}>How they say it here</button>
            </>
          )}
        </div>
      </section>
      <h2 className="mb-3 mt-10 text-[1.9rem]">All {all.length}</h2>
      <ul className="grid items-start gap-2 lg:grid-cols-2">
        {all.map((y) => <Row key={y.id} head={y.home}><div className="flex items-center gap-3 rounded-control bg-bg p-3"><Hear text={y.here} voice="me" /><p className="font-semibold leading-snug text-accent">“{y.here}”</p></div><p className="mt-3 leading-snug">{y.why}</p></Row>)}
      </ul>
    </>
  );
}

function Numbers() {
  const all = SPEAK.numbers;
  const [i, setI] = useState(() => first(all.length));
  const x = all[i];
  return (
    <>
      <section aria-label="Numbers" className={shell}>
        <div className={side}>
          <Photo group={NUMBERS} />
          <p className="mb-2 font-semibold">It’s on the slide. What do you say, or hear?</p>
          <h2 key={x.id} className="rise !normal-case text-[4rem] !leading-[0.9] lg:text-[5.4rem]">{x.write}</h2>
        </div>
        <Guess key={x.id} id={x.id} right={x.say} wrong={x.wrong} why={x.why} onNext={() => setI((i + 1) % all.length)} />
      </section>
      <h2 className="mb-3 mt-10 text-[1.9rem]">All {all.length}</h2>
      <ul className="grid items-start gap-2 lg:grid-cols-2">{all.map((y) => <Row key={y.id} head={y.write} sub={y.say}><p className="leading-snug">{y.why}</p></Row>)}</ul>
    </>
  );
}

const FAST = [...new Set(SPEAK.fast.map((x) => x.group))];
export function FastTalk() {
  const [group, setGroup] = useState(FAST[0]);
  return (
    <>
      <Groups names={FAST} at={group} pick={setGroup} />
      <Ears key={group} group={group} />
    </>
  );
}

/** The words stay hidden until the guess when the sound is the point. */
function Ears({ group }: { group: string }) {
  const all = SPEAK.fast.filter((x) => x.group === group);
  const [i, setI] = useState(() => first(all.length));
  const [shown, setShown] = useState(false);
  const x = all[i], hidden = !x.wrong && !shown;
  return (
    <>
      <section aria-label="Fast talk" className={shell}>
        <div className={side}>
          <Photo group={group} />
          <button type="button" onClick={() => void speak(x.say, 1, VOICE.they)} aria-label={hidden ? "Hear it" : `Hear: ${x.say}`} className="mb-4 grid size-20 place-items-center rounded-full bg-accent text-accent-ink"><Volume2 size={34} aria-hidden /></button>
          <h2 key={`${x.id}${hidden}`} className="rise !normal-case text-[2.5rem] !leading-[0.95] lg:text-[3.4rem]">{hidden ? "Tap. What did they say?" : `“${x.say}”`}</h2>
          {hidden && <button type="button" onClick={() => setShown(true)} className="mt-2 min-h-11 self-start text-ink-muted underline underline-offset-4">Show me the words</button>}
        </div>
        <Guess key={x.id} id={x.id} right={x.means} wrong={wrongFor(x)} why={x.tip} onPick={() => setShown(true)} onNext={() => { stopSpeaking(); setShown(false); setI((i + 1) % all.length); }} />
      </section>
      <h2 className="mb-3 mt-10 text-[1.9rem]">All {all.length}</h2>
      <ul className="grid gap-2 lg:grid-cols-2">
        {all.map((y) => <li key={y.id} className="flex items-center gap-3 rounded-card bg-surface p-4"><Hear text={y.say} voice="they" /><p className="min-w-0 flex-1 leading-snug"><b className="block text-[1.08rem]">{y.say}</b><span className="text-ink-muted">{y.means}</span></p></li>)}
      </ul>
    </>
  );
}
