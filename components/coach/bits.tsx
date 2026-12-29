"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Volume2 } from "lucide-react";
import { Mark } from "@/components/brand/Mark";
import { asset } from "@/lib/base";
import { CHAT, daysFrom, isScene, notYet, parts, spoken, wentHow, type Entry, type How, type Moment } from "@/lib/coach/moments";
import { saveMoments } from "@/lib/lesson/state";
import { speak } from "@/lib/speech/device";

/** A line to say; what to swap for your own is green, or underlined on green. */
export const Line = ({ text, dark }: { text: string; dark?: boolean }) => (
  <>{parts(text).map(([x, mine], i) => (mine ? <span key={i} className={dark ? "underline decoration-2 underline-offset-4" : "text-accent"}>{x}</span> : x))}</>
);
const Hear = ({ text, voice }: { text: string; voice: string }) => (
  <button type="button" onClick={() => void speak(spoken(text), 1, voice)} aria-label={`Hear: ${spoken(text)}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-muted hover:bg-line"><Volume2 size={19} aria-hidden /></button>
);

/** One thing in the chat. "say" is a line the coach hands you; "list" is what to carry in. */
export type Msg =
  | { k: "coach"; text: string }
  | { k: "say" | "me" | "them"; text: string; voice?: string; /** the answer not to keep */ off?: boolean }
  | { k: "list"; text: string; items: string[] }
  | { k: "home"; text: string; pair: [string, string][] };

const plain = (s: string) => (isScene(s) ? s.slice(1, -1) : s);
const coach = <span aria-hidden className="grid size-9 shrink-0 place-items-center self-start rounded-full bg-surface-muted text-accent"><Mark size={22} /></span>;
export function Bubble({ m, face }: { m: Msg; face?: string }) {
  if (m.k === "me")
    return <div className="rise flex justify-end"><p className={`max-w-[85%] rounded-[20px] rounded-br-[6px] px-4 py-2.5 text-[1.08rem] font-semibold leading-snug ${isScene(m.text) || m.off ? `bg-surface-muted ${isScene(m.text) ? "italic" : ""}` : "bg-accent text-accent-ink"}`}><Line text={plain(m.text)} dark /></p></div>;
  const them = m.k === "them", scene = them && isScene(m.text);
  return (
    <div className="rise flex items-end gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {them ? <img src={asset(`/art/${face}.webp`)} alt="" className="size-11 shrink-0 rounded-full object-cover object-[50%_20%]" /> : coach}
      <div className={`max-w-[80%] rounded-[20px] rounded-bl-[6px] px-4 py-2.5 text-[1.08rem] leading-snug ${scene ? "italic text-ink-muted" : them ? "bg-ink font-semibold text-night" : m.k === "say" ? "border-2 border-accent bg-night text-[1.2rem] font-bold" : "bg-surface"}`}>
        {m.k === "say" ? <p>“<Line text={m.text} />”</p> : <p>{plain(m.text)}</p>}
        {m.k === "list" && <ul className="mt-2 list-disc space-y-1.5 pl-5 font-semibold marker:text-accent">{m.items.map((x) => <li key={x}>{x}</li>)}</ul>}
        {m.k === "home" && <dl className="mt-2 space-y-2">{m.pair.map(([where, x], i) => <div key={where}><dt className="text-[0.95rem] text-ink-muted">{where}</dt><dd className={`font-semibold ${i ? "text-accent" : ""}`}>{x}</dd></div>)}</dl>}
      </div>
      {"voice" in m && m.voice && !scene && <Hear text={m.text} voice={m.voice} />}
    </div>
  );
}

/** What you can answer. */
export const Picks = ({ children }: { children: React.ReactNode }) => <div role="group" aria-label="Pick one" className="rise flex flex-col items-end gap-2 pt-2">{children}</div>;
export const pick = "min-h-12 max-w-[88%] rounded-[20px] rounded-br-[6px] border-2 border-accent px-4 py-2.5 text-left text-[1.08rem] font-semibold leading-snug hover:bg-accent hover:text-accent-ink";
export const Pick = ({ text, onClick }: { text: string; onClick: () => void }) => <button type="button" onClick={onClick} className={`${pick} ${isScene(text) ? "italic" : ""}`}>{spoken(plain(text))}</button>;
export const PickLink = ({ text, href }: { text: string; href: string }) => <Link href={href} className={`${pick} inline-flex items-center gap-2`}>{text}<ChevronRight size={18} aria-hidden className="-mr-1 shrink-0" /></Link>;
export const DayPicks = ({ today, onPick }: { today: number; onPick: (d: number | null, name: string) => void }) => (
  <div role="group" aria-label="Which day" className="rise flex flex-wrap justify-end gap-2 pt-2">
    {[...daysFrom(today), [null, "No day yet"] as const].map(([d, name]) => <button key={name} type="button" onClick={() => onPick(d, name)} className="min-h-12 rounded-full border-2 border-accent px-4 font-semibold hover:bg-accent hover:text-accent-ink">{name}</button>)}
  </div>
);

/** Asked from the day after. Two taps, then one thing to do. */
export function After({ m, e, today }: { m: Moment; e: Entry; today: number }) {
  const [how, setHow] = useState<How | undefined>(e.how);
  const ask = how && m[how], got = ask && ask.opts.find((o) => o.id === e.what);
  const said = how === "well" ? "It went well" : "Not how I wanted";
  return (
    <section aria-label="How did it go?" aria-live="polite" className="max-w-[640px] space-y-3">
      <Bubble m={{ k: "coach", text: `${m.short}. ${CHAT.how}` }} />
      {ask && <><Bubble m={{ k: "me", text: said }} /><Bubble m={{ k: "coach", text: ask.q }} /></>}
      {got && <><Bubble m={{ k: "me", text: got.label }} /><Bubble m={{ k: "coach", text: got.next }} /></>}
      {!got && <Picks key={how ?? "how"}>{ask
        ? ask.opts.map((o) => <Pick key={o.id} text={o.label} onClick={() => saveMoments((l) => wentHow(l, m.id, how, o.id))} />)
        : <>
          <Pick text="It went well" onClick={() => setHow("well")} />
          <Pick text="Not how I wanted" onClick={() => setHow("mixed")} />
          <Pick text="It hasn’t happened yet" onClick={() => saveMoments((l) => notYet(l, m.id, today))} />
        </>}</Picks>}
    </section>
  );
}
