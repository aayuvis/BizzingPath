"use client";
/** One hard talk: three taps, then what to say, what they may say back, and a card for the pocket. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronRight, X } from "lucide-react";
import { Listen } from "@/components/speech/Listen";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { current, dayName, drop, isOver, isScene, momentOf, moveTo, NO_ENTRIES, plan, homeLine, planOf, spoken, type Entry, type Moment } from "@/lib/coach/moments";
import { saveMoments, useKey } from "@/lib/lesson/state";
import { speak, stopSpeaking, warm } from "@/lib/speech/device";
import { YOU } from "@/lib/culture";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";
import { After, again, DayPick, Hear, Line } from "./bits";

export function MomentView({ id }: { id: string }) {
  const m = momentOf(id)!;
  const all = useKey<Entry[]>("bp_moments", NO_ENTRIES);
  const [today] = useState(() => dayNumber());
  const [fresh, setFresh] = useState(false); // changing the answers, or preparing it again
  useEffect(() => { warm(); return stopSpeaking; }, []);
  if (!all) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const e = current(all, id);
  if (!e || fresh) return <Taps m={m} today={today} onDone={(picks, due) => { saveMoments((l) => plan(l, { id, picks, due, at: today })); setFresh(false); scrollTo(0, 0); }} />;
  if (e.how || isOver(e, today))
    return (
      <div className="grid gap-6">
        <After key={`${e.at}${e.due}`} m={m} e={e} today={today} />
        {e.how ? <div className="flex flex-wrap gap-3">{again("Prepare it again", () => setFresh(true))}</div> : <Plan m={m} e={e} today={today} onChange={() => setFresh(true)} />}
      </div>
    );
  return <Plan m={m} e={e} today={today} onChange={() => setFresh(true)} />;
}

const Shot = ({ m, className = "" }: { m: Moment; className?: string }) => (
  <>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={asset(`/art/${m.photo}.webp`)} alt="" className={`absolute inset-0 -z-10 h-full w-full object-cover ${className}`} style={{ objectPosition: m.pos ?? "50% 25%" }} />
  </>
);

/** One question at a time; the third answer opens the plan. */
function Taps({ m, today, onDone }: { m: Moment; today: number; onDone: (picks: [string, string], due: number | null) => void }) {
  const [picks, setPicks] = useState<string[]>([]);
  const q = [m.start, m.worry][picks.length];
  return (
    <section aria-label={m.name} className="overflow-hidden rounded-[26px] bg-surface lg:grid lg:min-h-[560px] lg:grid-cols-2">
      <div className="relative isolate flex min-h-[250px] flex-col justify-end p-5 lg:p-8">
        <Shot m={m} />
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-surface via-night/30 to-transparent" />
        <h2 className="max-w-[12ch] text-[3rem] !leading-[0.88] lg:text-[4.4rem]">{m.name}</h2>
      </div>
      <div aria-live="polite" className="flex flex-col lg:justify-center">
        <div key={picks.length} className="rise">
          <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-5 lg:px-7">
            <h3 className="!normal-case font-display text-[1.75rem] font-bold leading-none">{q ? q.q : "When is it?"}</h3>
            <p className="tnum text-ink-muted" aria-label={`Question ${picks.length + 1} of 3`}>{picks.length + 1}/3</p>
          </div>
          {q ? q.opts.map((o) => (
            <button key={o.id} type="button" onClick={() => setPicks([...picks, o.id])} className="flex min-h-[66px] w-full items-center justify-between gap-4 border-t border-line px-5 py-3 text-left text-[1.12rem] font-semibold leading-snug hover:bg-surface-muted lg:px-7">{o.label}<ArrowRight size={19} aria-hidden className="shrink-0 text-accent" /></button>
          )) : <div className="px-5 pb-6 lg:px-7"><DayPick today={today} onPick={(d) => onDone(picks as [string, string], d)} /></div>}
          {picks.length > 0 && <button type="button" onClick={() => setPicks(picks.slice(0, -1))} className="min-h-12 px-5 font-semibold text-ink-muted underline underline-offset-4 lg:px-7">Back</button>}
        </div>
      </div>
    </section>
  );
}

function Plan({ m, e, today, onChange }: { m: Moment; e: Entry; today: number; onChange: () => void }) {
  const s = usePath();
  const router = useRouter();
  const [card, setCard] = useState(false);
  const p = planOf(m, e.picks);
  const pack = s.ready ? s.path.find((x) => x.itemId === m.lesson) : undefined;
  const row = s.ready && pack?.compare ? homeLine(pack.compare, m.home[s.lens]) : undefined;
  return (
    <div>
      <section aria-label="Your first line" className="relative isolate overflow-hidden rounded-[26px] bg-night lg:grid lg:min-h-[520px] lg:grid-cols-[1.35fr_1fr]">
        <div className="relative isolate h-[230px] lg:order-2 lg:h-auto">
          <Shot m={m} />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-night via-night/10 to-transparent lg:bg-gradient-to-r" />
        </div>
        <div className="-mt-14 flex flex-col justify-center p-5 lg:mt-0 lg:p-9">
          <p className="relative mb-3 text-[1.1rem] font-bold">{m.short}{e.due !== null && <span className="text-accent">, {dayName(e.due, today)}</span>}</p>
          <h2 className="relative !normal-case text-[2.15rem] !leading-[1.02] lg:text-[3rem]">“<Line text={p.say} />”</h2>
          {p.note && <p className="mt-3 leading-snug">{p.note}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2"><Listen lines={[spoken(p.say)]} label="Hear your first line" />{p.say.includes("{") && <p className="text-ink-muted">Swap the <span className="font-bold text-accent">green</span> for yours.</p>}</div>
        </div>
      </section>

      <p className="my-9 max-w-[26ch] font-display text-[2.1rem] font-bold uppercase leading-[0.96] lg:my-12 lg:max-w-[34ch] lg:text-[2.9rem]">{p.tip}</p>

      <h2 className="mb-1 text-[2rem]">They say this. You say?</h2>
      <p className="mb-4 text-ink-muted">Answer out loud first. Then tap.</p>
      <ul className="grid items-start gap-x-8 lg:grid-cols-2">{p.replies.map((r) => <Reply key={r.id} m={m} r={r} />)}</ul>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        {([["Have ready", m.bring, true], ["Leave at your desk", m.avoid, false]] as const).map(([title, items, ok]) => (
          <section key={title} aria-label={title}>
            <h2 className="mb-3 text-[1.7rem]">{title}</h2>
            <ul className="space-y-3">{items.map((x) => <li key={x} className="flex gap-3 text-[1.08rem] leading-snug">{ok ? <Check size={20} strokeWidth={3} aria-hidden className="mt-0.5 shrink-0 text-accent" /> : <X size={20} strokeWidth={3} aria-hidden className="mt-0.5 shrink-0 text-[#FF7A7E]" />}{x}</li>)}</ul>
          </section>
        ))}
      </div>

      {row && (
        <section aria-label="How it’s read here" className="mt-10 grid overflow-hidden rounded-card sm:grid-cols-2">
          {row.map(([where, x], i) => <div key={x} className={`p-5 ${i ? "bg-accent text-accent-ink" : "bg-surface"}`}><p className={i ? "" : "text-ink-muted"}>{where}</p><p className="mt-1 text-[1.25rem] font-bold leading-snug">{x}</p></div>)}
        </section>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {pack?.roleplay && <Go href={`/lesson/${pack.id}?at=practice`} title="Rehearse it" sub={pack.title} />}
        {m.wear && <Go href="/dress" title="What to wear" sub={m.wear} />}
      </div>

      <section aria-label="The day" className="mt-10">
        <h2 className="mb-3 text-[1.7rem]">{e.due === null ? "Get it on the calendar" : "Did the day move?"}</h2>
        {e.due === null && m.book && <div className="mb-4 flex items-center gap-3"><Hear text={m.book} /><p className="text-[1.15rem] font-semibold leading-snug">“<Line text={m.book} />”</p></div>}
        <DayPick today={today} due={e.due} onPick={(d) => saveMoments((l) => moveTo(l, m.id, d))} />
      </section>

      <button type="button" onClick={() => setCard(true)} className={buttonClass("primary", "mt-10 min-h-16 w-full")}>Show my pocket card</button>
      <div className="mt-3 flex flex-wrap justify-center gap-x-6">
        <button type="button" onClick={onChange} className="min-h-12 font-semibold text-ink-muted underline underline-offset-4">Change my answers</button>
        <button type="button" onClick={() => { saveMoments((l) => drop(l, m.id)); router.push("/coach/up"); }} className="min-h-12 font-semibold text-ink-muted underline underline-offset-4">Not happening anymore</button>
      </div>
      {card && <Pocket m={m} say={p.say} reply={p.replies.find((r) => r.you)!} onClose={() => setCard(false)} onReady={() => router.push("/coach/up")} />}
    </div>
  );
}

const Go = ({ href, title, sub }: { href: string; title: string; sub: string }) => (
  <Link href={href} className="flex min-h-[92px] items-center justify-between gap-4 rounded-card bg-surface p-5 hover:bg-surface-muted"><span><span className="block font-display text-[1.6rem] font-bold uppercase leading-none">{title}</span><span className="mt-1.5 block leading-snug text-ink-muted">{sub}</span></span><ChevronRight size={20} aria-hidden className="shrink-0 text-ink-muted" /></Link>
);

function Reply({ m, r }: { m: Moment; r: Moment["replies"][number] }) {
  const [on, setOn] = useState(false);
  const scene = isScene(r.they);
  const open = () => { if (!on && r.you) void speak(spoken(r.you), 1, YOU); else stopSpeaking(); setOn(!on); };
  return (
    <li className="border-t border-line py-4">
      <button type="button" aria-expanded={on} onClick={open} className="flex w-full items-center gap-3 text-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(`/art/${m.face}.webp`)} alt="" loading="lazy" className="size-12 shrink-0 rounded-full object-cover object-[50%_20%]" />
        <span className={`rounded-[20px] rounded-bl-[6px] px-4 py-3 text-[1.1rem] leading-snug ${scene ? "italic text-ink-muted" : "bg-surface-muted font-semibold"}`}>{scene ? r.they.slice(1, -1) : r.they}</span>
      </button>
      {on && (
        <div className="rise mt-3 pl-12">
          {r.you && <div className="flex items-end justify-end gap-2"><Hear text={r.you} /><p className="rounded-[20px] rounded-br-[6px] bg-accent px-4 py-3 text-[1.1rem] font-semibold leading-snug text-accent-ink"><Line text={r.you} dark /></p></div>}
          {r.note && <p className={`mt-2 leading-snug ${r.you ? "text-right text-ink-muted" : "text-[1.1rem] font-semibold"}`}>{r.note}</p>}
        </div>
      )}
    </li>
  );
}

/** One screen, read in the hallway. */
function Pocket({ m, say, reply, onClose, onReady }: { m: Moment; say: string; reply: Moment["replies"][number]; onClose: () => void; onReady: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; d.showModal(); return () => d.close(); }, []);
  const part = (label: string, text: React.ReactNode, size: string) => <div className="border-t-2 border-accent-ink/25 py-4"><p className="font-semibold">{label}</p><p className={`mt-0.5 font-display font-bold leading-[1.04] ${size}`}>{text}</p></div>;
  return (
    <dialog ref={box} onCancel={onClose} aria-label="Pocket card" className="m-0 h-dvh max-h-none w-full max-w-none bg-night p-3 text-accent-ink backdrop:bg-night">
      <div className="mx-auto flex h-full max-w-[480px] flex-col overflow-y-auto rounded-[26px] bg-accent p-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-[2.2rem] !leading-none">{m.short}</h2><button type="button" onClick={onClose} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full bg-night text-ink"><X size={20} aria-hidden /></button></div>
        {part("Say", <>“<Line text={say} dark />”</>, "text-[1.75rem]")}
        {part(isScene(reply.they) ? reply.they.slice(1, -1) : `If you hear “${reply.they}”`, <>“<Line text={reply.you} dark />”</>, "text-[1.5rem]")}
        {part("Don’t leave without", m.leave, "text-[1.75rem]")}
        <button type="button" onClick={onReady} className="mt-auto min-h-16 rounded-control bg-night font-display text-[1.5rem] font-bold uppercase text-ink">I’m ready</button>
      </div>
    </dialog>
  );
}
