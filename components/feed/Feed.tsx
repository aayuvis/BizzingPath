"use client";
/**
 * Swipe. One card fills the screen; the thumb does something different on each.
 * The scroll is the phone's own (snap), so going back is free. It ends at twelve.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { DECKS, mark, reach, ROUND, ROUNDS, type Card, type DeckId, type FeedDay, type FeedFilm, type Mark } from "@/lib/feed";
import { saveAnswer, saveFeed, saveLoop, type FeedKey } from "@/lib/lesson/state";
import { useActiveTime } from "@/lib/lesson/useActive";
import { gain, takeMove } from "@/lib/skills";
import { AXES } from "@/lib/onboarding/config";
import { useRating } from "@/lib/useRating";
import { plain, stopSpeaking, warm } from "@/lib/speech/device";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";
import { CardView } from "./cards";
import { Edge } from "./Edge";
import { Checkin, Tomorrow, useCheckin } from "./Checkin";
import { DaysIn } from "./FeedHero";
import { useDeckCards, useFeed, useRefCards } from "./useFeed";

/** What differs between the rounds of the day and those inside a tab. */
interface Deck { key: FeedKey; name: string; out: string }
const SWIPE: Deck = { key: "bp_feed", name: "Swipe", out: "/today" };
const REFERENCE: Deck = { key: "bp_ref", name: "Get the reference", out: "/reference" };

export function RefFeed() {
  const [day] = useState(() => dayNumber());
  const { cards, today, done, more } = useRefCards(day);
  useActiveTime(true);
  useEffect(warm, []);
  if (!cards || !today) return <main className="min-h-dvh" aria-busy="true" />;
  return <Round key={today.rounds.length} deck={REFERENCE} cards={cards} today={today} day={day} done={done} onMore={more} />;
}

const NONE: never[] = [];
/** Speak, Watch and Coach, each with its own twelve. */
export function DeckFeed({ id, films }: { id: DeckId; films: FeedFilm[] }) {
  const s = usePath();
  const [day] = useState(() => dayNumber());
  const { cards, today, done, more } = useDeckCards(id, id === "coach" ? (s.ready ? s.path : null) : NONE, films, day);
  useActiveTime(true);
  useEffect(warm, []);
  if (!cards || !today) return <main className="min-h-dvh" aria-busy="true" />;
  return <Round key={today.rounds.length} deck={{ key: DECKS[id].key, name: "Swipe", out: DECKS[id].out }} cards={cards} today={today} day={day} done={done} onMore={more} />;
}

export function Feed({ films }: { films: FeedFilm[] }) {
  const s = usePath();
  const [day] = useState(() => dayNumber()); // midnight must not swap the cards mid-round
  const { cards, today, done, more } = useFeed(s.ready ? s.path : null, films, day, s.ready ? s.path.find((p) => p.id === s.at.packId)?.itemId : undefined);
  useActiveTime(true);
  useEffect(warm, []);
  if (!cards || !today)
    return <main className="grid min-h-dvh place-items-center px-6 text-center text-ink-muted" aria-busy="true">{"error" in s && s.error ? "Couldn’t load today’s cards. Check your connection and reload." : ""}</main>;
  return <Round key={today.rounds.length} deck={SWIPE} cards={cards} today={today} day={day} done={done} onMore={more} />;
}

function Round({ deck, cards, today, day, done, onMore }: { deck: Deck; cards: Card[]; today: FeedDay; day: number; done: number; onMore: () => void }) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(today.at);
  const ids = useMemo(() => cards.map((c) => c.id), [cards]);
  // Come back where it was left.
  const start = useRef(today.at);
  useEffect(() => {
    const el = box.current!;
    el.scrollTop = start.current * el.clientHeight;
    el.focus({ preventScroll: true });
  }, []);
  const onScroll = () => {
    const el = box.current!;
    const i = Math.round(el.scrollTop / el.clientHeight);
    if (i === now) return;
    stopSpeaking();
    setNow(i);
    saveFeed((l) => reach(l, day, i), deck.key);
  };
  const go = useCallback((by: number) => {
    const el = box.current!;
    el.scrollTo({ top: (Math.round(el.scrollTop / el.clientHeight) + by) * el.clientHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return router.push(deck.out);
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); return go(1); }
      if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); return go(-1); }
      const b = box.current?.querySelector<HTMLButtonElement>(`section[data-now] [data-key="${CSS.escape(e.key)}"]`);
      if (b) { e.preventDefault(); b.click(); }
      else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) box.current?.querySelector<HTMLElement>("section[data-now] [data-next]")?.click();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [go, router, deck]);
  const spot = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <main className="fixed inset-0 z-50 bg-night lg:grid lg:place-items-center">
      <h1 className="sr-only">{deck.name}</h1>
      <div className="relative mx-auto h-full w-full max-w-[480px] overflow-hidden bg-night p-[11px] pt-[max(11px,env(safe-area-inset-top))] lg:h-[min(100dvh,920px)]">
        <Edge ids={ids} marks={today.marks} at={now} />
        <Link href={deck.out} aria-label="Leave. Your place is kept" className="absolute left-[21px] top-[calc(max(11px,env(safe-area-inset-top))+10px)] z-40 grid size-11 place-items-center rounded-full bg-night/70 text-ink"><X size={21} aria-hidden /></Link>
        {now < ROUND && <p className="stat absolute right-6 top-[calc(max(11px,env(safe-area-inset-top))+15px)] z-40 rounded-full bg-night/70 px-3 py-1.5 text-[1.15rem]" role="progressbar" aria-label="Cards" aria-valuemin={0} aria-valuemax={ROUND} aria-valuenow={now + 1}>{now + 1}<span className="text-ink-muted">/{ROUND}</span></p>}
        <div ref={box} tabIndex={-1} onScroll={onScroll} data-testid="feed" className="no-bar h-full snap-y rounded-[19px] snap-mandatory overflow-y-auto overscroll-contain !outline-none">
          {cards.map((c, i) => (
            <section key={c.id} data-now={i === now || undefined} data-kind={c.kind} aria-label={`Card ${i + 1} of ${ROUND}`} inert={i !== now} onPointerDownCapture={spot} className="feed-card relative isolate h-full snap-start snap-always overflow-hidden bg-bg">
              {Math.abs(i - now) <= 1 && <CardView card={c} live={i === now} kept={today.marks[c.id]} onMark={(m: Mark) => {
                saveFeed((l) => mark(l, day, c.id, m), deck.key);
                if (m !== 2) saveAnswer(day, c.id, m);
                if (c.kind === "line" && deck.key === "bp_feed" && today.rounds.length === 1) saveLoop((l) => takeMove(l, { day, id: c.id, text: plain(c.text) }));
              }} onNext={() => go(1)} />}
            </section>
          ))}
          <section data-now={now === ROUND || undefined} data-kind="end" aria-label="The end" inert={now !== ROUND} className="feed-card relative h-full snap-start snap-always bg-bg">
            {now >= ROUND - 1 && <End deck={deck} cards={cards} today={today} day={day} done={done} onMore={onMore} />}
          </section>
        </div>
      </div>
    </main>
  );
}

const lessonOf = (c: Card) => (c.kind === "talk" ? { id: c.c.packId, title: c.c.topic } : (c.kind === "pair" || c.kind === "quiz") && c.packId ? { id: c.packId, title: c.topic! } : null);

/** The skills today's answers moved. Down is shown as plainly as up. */
function Moved({ day }: { day: number }) {
  const s = usePath(), items = s.ready ? s.path.map((p) => p.itemId) : undefined;
  const now = useRating(items), was = useRating(items, undefined, day);
  const by = now && was ? AXES.map((a) => ({ label: a.label, to: now.now[a.id], by: gain(now, was, a.id) })).filter((x) => x.by) : [];
  if (!by.length) return null;
  return <ul aria-label="What moved today" className="mt-5 flex flex-wrap gap-2">{by.map((x) => <li key={x.label} className={`rounded-control px-3.5 py-2 font-bold ${x.by > 0 ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>{x.label} {x.by > 0 ? "+" : "−"}{Math.abs(x.by)}</li>)}</ul>;
}

/** It ends. Twelve more only if they ask, four rounds at most. */
function End({ deck, cards, today, day, done, onMore }: { deck: Deck; cards: Card[]; today: FeedDay; day: number; done: number; onMore: () => void }) {
  const right = cards.filter((c) => today.marks[c.id] === 1).length;
  const asked = cards.filter((c) => today.marks[c.id] === 0 || today.marks[c.id] === 1).length;
  const missed = cards.filter((c) => today.marks[c.id] === 0);
  const lesson = missed.map(lessonOf).find((x) => x);
  const swipe = deck.key === "bp_feed", full = swipe && today.rounds.length >= ROUNDS;
  const ask = useCheckin(day, swipe && today.rounds.length === 1);
  if (ask === "wait") return null;
  if (ask) return <Checkin key={ask.kind} ask={ask} day={day} />;
  return (
    <div className="flex h-full flex-col justify-end px-6 pb-6 pt-20">
      <div className="my-auto">
        <p className="stat text-[9.5rem] !leading-[0.78] text-accent">{full ? ROUND * ROUNDS : done}</p>
        <h2 className="mt-4 text-[2.7rem]">{full ? "That’s the day. Go use one." : swipe || deck.key === "bp_replies" ? "Done. Go use one." : deck.key === "bp_clips" ? "That’s a good dozen." : "Now you’ll catch it."}</h2>
        {asked > 0 && <p className="mt-3 text-[1.1rem]">{right} of {asked} read right.{missed.length > 0 && ` ${missed.length === 1 ? "The other one comes" : "The others come"} back in three days.`}</p>}
        {swipe && <><Moved day={day} /><Tomorrow day={day} /><div className="mt-7"><DaysIn /></div></>}
      </div>
      {lesson && <Link href={`/lesson/${lesson.id}`} className="mb-3 flex min-h-14 items-center justify-between gap-3 rounded-card bg-surface px-5 py-3 font-semibold"><span><span className="tag block">This one caught you</span>{lesson.title}</span><span aria-hidden className="text-accent">→</span></Link>}
      <Link href={deck.out} data-next className={buttonClass("primary", "min-h-16 w-full")}>That’s enough</Link>
      {!full && <button type="button" onClick={onMore} className={buttonClass("secondary", "mt-3 min-h-16 w-full")}>12 more</button>}
    </div>
  );
}
