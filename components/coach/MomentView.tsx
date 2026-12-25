"use client";
/** One hard talk, as a chat: the coach asks, you pick; they push back, you pick what to say; the coach tells you how it's taken. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, X } from "lucide-react";
import { asset } from "@/lib/base";
import { CHAT, choices, current, dayName, drop, homeLine, isOver, isScene, momentOf, moveTo, NO_ENTRIES, plan, planOf, spoken, yourVoice, type Entry, type Moment } from "@/lib/coach/moments";
import { saveMoments, useKey } from "@/lib/lesson/state";
import { recorded, speak, stopSpeaking, warm } from "@/lib/speech/device";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";
import { After, Bubble, DayPicks, Line, Pick, pick, Picks, type Msg } from "./bits";

export function MomentView({ id }: { id: string }) {
  const m = momentOf(id)!;
  const all = useKey<Entry[]>("bp_moments", NO_ENTRIES);
  const [today] = useState(() => dayNumber());
  const [round, setRound] = useState(0); // starting over
  useEffect(() => { warm(); return stopSpeaking; }, []);
  if (!all) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const e = current(all, id);
  const over = e && !round && (!!e.how || isOver(e, today));
  return (
    <div className="lg:grid lg:grid-cols-[minmax(260px,1fr)_minmax(0,1.7fr)] lg:gap-8">
      <div className="relative isolate mb-5 flex h-[150px] flex-col justify-end overflow-hidden rounded-[22px] bg-surface p-4 lg:sticky lg:top-8 lg:mb-0 lg:h-[min(620px,80dvh)] lg:p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(`/art/${m.photo}.webp`)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" style={{ objectPosition: m.pos ?? "50% 25%" }} />
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/40 to-transparent" />
        <h2 className="max-w-[14ch] text-[2.3rem] !leading-[0.9] lg:text-[3.4rem]">{m.name}</h2>
      </div>
      {over
        ? <div className="space-y-3"><After key={`${e.at}${e.due}`} m={m} e={e} today={today} />{e.how && <Picks><Pick text="Prepare it again" onClick={() => setRound(1)} /></Picks>}</div>
        : <Chat key={round} m={m} today={today} old={round ? undefined : e} again={() => setRound(round + 1)} />}
    </div>
  );
}

type Step = "start" | "worry" | "when" | "play" | "more" | "menu" | "move";
const ROUND = 3;
function Chat({ m, today, old, again }: { m: Moment; today: number; old?: Entry; again: () => void }) {
  const s = usePath();
  const router = useRouter();
  const [picks, setPicks] = useState<string[]>(old?.picks ?? []);
  const [due, setDue] = useState(old?.due ?? null);
  const [step, setStep] = useState<Step>(old ? "menu" : "start");
  const [log, setLog] = useState<Msg[]>(() => (old ? [{ k: "coach", text: `${m.short}${old.due === null ? "" : `, ${dayName(old.due, today)}`}. ${CHAT.back}` }] : [{ k: "coach", text: m.start.q }]));
  const [shown, setShown] = useState(1);
  const [at, setAt] = useState(0);
  const [sound, setSound] = useState(true);
  const [card, setCard] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const mine = yourVoice(m);
  const p = planOf(m, [picks[0] ?? "", picks[1] ?? ""]);
  const pack = s.ready ? s.path.find((x) => x.itemId === m.lesson) : undefined;
  const typing = shown < log.length;

  // one bubble at a time, and the newest always in view
  useEffect(() => {
    if (!typing) return;
    const now = log[shown].k === "me" || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setShown((n) => n + 1), now ? 0 : 420);
    return () => clearTimeout(timer);
  }, [typing, shown, log]);
  useEffect(() => { if (log.length > 1) end.current?.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [shown, log, step]);

  const add = (next: Step, ...more: Msg[]) => { setLog((l) => [...l, ...more]); setStep(next); };
  /** Aloud, one after another; only what is recorded, so nobody talks in the phone's one voice. */
  const talk = async (lines: { text: string; voice: string }[]) => {
    stopSpeaking();
    if (!sound) return;
    for (const l of lines) if (!isScene(l.text) && (await recorded(spoken(l.text), l.voice)) && !(await speak(spoken(l.text), 1, l.voice))) return;
  };
  const they = (r: Moment["replies"][number]): Msg => ({ k: "them", text: r.they, voice: m.face });
  const me = (text: string): Msg => ({ k: "me", text });

  const chooseDay = (d: number | null, name: string) => {
    setDue(d);
    if (step === "move") { saveMoments((l) => moveTo(l, m.id, d)); return add("menu", me(name), { k: "coach", text: d === null ? CHAT.back : CHAT.saved }); }
    saveMoments((l) => plan(l, { id: m.id, picks: [picks[0], picks[1]], due: d, at: today }));
    void talk([{ text: p.say, voice: mine }, { text: p.replies[0].they, voice: m.face }]);
    add("play", me(name), { k: "coach", text: p.say.includes("{") ? CHAT.swap : CHAT.line }, { k: "say", text: p.say, voice: mine }, ...(p.note ? [{ k: "coach", text: p.note } as Msg] : []), { k: "coach", text: p.tip }, { k: "coach", text: CHAT.try }, they(p.replies[0]));
  };
  const answer = (text: string, right: boolean) => {
    const r = p.replies[at], n = at + 1, more = p.replies[n], stop = !more || n % ROUND === 0;
    setAt(n);
    void talk([...(r.you ? [{ text: r.you, voice: mine }] : []), ...(stop ? [] : [{ text: more.they, voice: m.face }])]);
    add(!more ? "menu" : stop ? "more" : "play", right ? me(text) : { k: "me", text, off: true },
      { k: "coach", text: right ? (r.note ?? CHAT.right[at % CHAT.right.length]) : r.why },
      ...(right ? [] : r.you ? [{ k: "coach", text: CHAT.instead }, { k: "say", text: r.you, voice: mine }] as Msg[] : [{ k: "coach", text: r.note! } as Msg]),
      ...(!more ? [{ k: "coach", text: CHAT.done } as Msg, ...carry()] : [stop ? { k: "coach", text: CHAT.more } as Msg : they(more)]));
  };
  function carry(): Msg[] {
    const pair = pack?.compare && s.ready ? homeLine(pack.compare, m.home[s.lens]) : undefined;
    return [
      { k: "list", text: CHAT.carry, items: m.bring },
      ...(pair ? [{ k: "home", text: CHAT.home, pair } as Msg] : []),
      ...(due === null && m.book ? [{ k: "coach", text: CHAT.book }, { k: "say", text: m.book, voice: mine }] as Msg[] : []),
      { k: "coach", text: due === null ? CHAT.back : CHAT.saved },
    ];
  }
  const goOn = (n: number, said: string) => { setAt(n); void talk([{ text: p.replies[n].they, voice: m.face }]); add("play", me(said), they(p.replies[n])); };
  const small = "min-h-12 font-semibold text-ink-muted underline underline-offset-4";
  return (
    <section aria-label={m.name} className="max-w-[640px]">
      <div className="mb-3 flex justify-end">
        <button type="button" aria-pressed={sound} onClick={() => { if (sound) stopSpeaking(); setSound(!sound); }} className="flex min-h-11 items-center gap-2 rounded-full bg-surface-muted px-4 text-[0.95rem] font-semibold hover:bg-line">{sound ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}Voices {sound ? "on" : "off"}</button>
      </div>
      <div role="log" className="space-y-3">
        {log.slice(0, shown).map((x, i) => <Bubble key={i} m={x} face={m.face} />)}
        {typing && <p className="pl-12 text-[1.6rem] leading-none text-ink-muted motion-safe:animate-pulse" aria-hidden>•••</p>}
      </div>
      {!typing && (step === "start" || step === "worry" ? (
        <Picks key={step}>{m[step].opts.map((o) => <Pick key={o.id} text={o.label} onClick={() => { setPicks([...picks, o.id]); add(step === "start" ? "worry" : "when", me(o.label), { k: "coach", text: step === "start" ? m.worry.q : CHAT.when }); }} />)}</Picks>
      ) : step === "when" || step === "move" ? <DayPicks today={today} onPick={chooseDay} />
      : step === "play" ? <Picks key={at}>{choices(p.replies[at], at).map((c) => <Pick key={c.text} text={c.text} onClick={() => answer(c.text, c.right)} />)}</Picks>
      : step === "more" ? (
        <Picks key="more">
          <Pick text="Yes, keep going" onClick={() => goOn(at, "Yes, keep going")} />
          <Pick text="No, I’m ready" onClick={() => add("menu", me("No, I’m ready"), ...carry())} />
        </Picks>
      ) : (
        <Picks key="menu">
          <Pick text="Show my pocket card" onClick={() => setCard(true)} />
          <Pick text={at && p.replies[at] ? "Practice some more" : "Practice what they’ll say"} onClick={() => goOn(p.replies[at] ? at : 0, "Let’s practice")} />
          {pack?.roleplay && <Link href={`/lesson/${pack.id}?at=practice`} className={pick}>Rehearse it out loud</Link>}
          {m.wear && <Link href="/dress" className={pick}>What should I wear?</Link>}
          <Pick text={due === null ? "Now I have a day" : "The day moved"} onClick={() => add("move", me(due === null ? "Now I have a day" : "The day moved"), { k: "coach", text: CHAT.when })} />
          <div className="flex flex-wrap justify-end gap-x-6">
            <button type="button" onClick={again} className={small}>Start over</button>
            <button type="button" onClick={() => { saveMoments((l) => drop(l, m.id)); router.push("/coach"); }} className={small}>Not happening anymore</button>
          </div>
        </Picks>
      ))}
      <div ref={end} className="h-4 scroll-mb-28 lg:scroll-mb-6" />
      {card && <Pocket m={m} say={p.say} reply={p.replies.find((r) => r.you)!} onClose={() => setCard(false)} onReady={() => router.push("/coach")} />}
    </section>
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
