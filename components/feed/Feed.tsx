"use client";
/**
 * Your 4 minutes. One card fills the screen; the thumb does something different on each.
 * The scroll is the phone's own (snap), so going back is free. It ends at twelve.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { mark, reach, ROUND, ROUNDS, type Card, type FeedDay, type FeedFilm, type Mark } from "@/lib/feed";
import { saveFeed } from "@/lib/lesson/state";
import { useActiveTime } from "@/lib/lesson/useActive";
import { stopSpeaking, warm } from "@/lib/speech/device";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";
import { CardView } from "./cards";
import { Edge } from "./Edge";
import { FeedWeek } from "./FeedHero";
import { useFeed } from "./useFeed";

export function Feed({ films }: { films: FeedFilm[] }) {
  const s = usePath();
  const [day] = useState(() => dayNumber()); // midnight must not swap the cards mid-round
  const { cards, today, done, more } = useFeed(s.ready ? s.path : null, films, day);
  useActiveTime(true);
  useEffect(warm, []);
  if (!cards || !today)
    return <main className="grid min-h-dvh place-items-center px-6 text-center text-ink-muted" aria-busy="true">{"error" in s && s.error ? "Couldn’t load today’s cards. Check your connection and reload." : ""}</main>;
  return <Round key={today.rounds.length} cards={cards} today={today} day={day} done={done} onMore={more} />;
}

function Round({ cards, today, day, done, onMore }: { cards: Card[]; today: FeedDay; day: number; done: number; onMore: () => void }) {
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
    saveFeed((l) => reach(l, day, i));
  };
  const go = useCallback((by: number) => {
    const el = box.current!;
    el.scrollTo({ top: (Math.round(el.scrollTop / el.clientHeight) + by) * el.clientHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return router.push("/today");
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); return go(1); }
      if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); return go(-1); }
      const b = box.current?.querySelector<HTMLButtonElement>(`section[data-now] [data-key="${CSS.escape(e.key)}"]`);
      if (b) { e.preventDefault(); b.click(); }
      else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) box.current?.querySelector<HTMLElement>("section[data-now] [data-next]")?.click();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [go, router]);
  const spot = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <main className="fixed inset-0 z-50 bg-night lg:grid lg:place-items-center">
      <h1 className="sr-only">Your 4 minutes</h1>
      <div className="relative mx-auto h-full w-full max-w-[480px] overflow-hidden bg-night p-[11px] pt-[max(11px,env(safe-area-inset-top))] lg:h-[min(100dvh,920px)]">
        <Edge ids={ids} marks={today.marks} at={now} />
        <Link href="/today" aria-label="Leave. Your place is kept" className="absolute left-[21px] top-[calc(max(11px,env(safe-area-inset-top))+10px)] z-40 grid size-11 place-items-center rounded-full bg-night/70 text-ink"><X size={21} aria-hidden /></Link>
        {now < ROUND && <p className="stat absolute right-6 top-[calc(max(11px,env(safe-area-inset-top))+15px)] z-40 rounded-full bg-night/70 px-3 py-1.5 text-[1.15rem]" role="progressbar" aria-label="Cards" aria-valuemin={0} aria-valuemax={ROUND} aria-valuenow={now + 1}>{now + 1}<span className="text-ink-muted">/{ROUND}</span></p>}
        <div ref={box} tabIndex={-1} onScroll={onScroll} data-testid="feed" className="no-bar h-full snap-y rounded-[19px] snap-mandatory overflow-y-auto overscroll-contain !outline-none">
          {cards.map((c, i) => (
            <section key={c.id} data-now={i === now || undefined} data-kind={c.kind} aria-label={`Card ${i + 1} of ${ROUND}`} inert={i !== now} onPointerDownCapture={spot} className="feed-card relative isolate h-full snap-start snap-always overflow-hidden bg-bg">
              {Math.abs(i - now) <= 1 && <CardView card={c} live={i === now} kept={today.marks[c.id]} onMark={(m: Mark) => saveFeed((l) => mark(l, day, c.id, m))} onNext={() => go(1)} />}
            </section>
          ))}
          <section data-now={now === ROUND || undefined} data-kind="end" aria-label="The end" inert={now !== ROUND} className="feed-card relative h-full snap-start snap-always bg-bg">
            {now >= ROUND - 1 && <End cards={cards} today={today} day={day} done={done} onMore={onMore} />}
          </section>
        </div>
      </div>
    </main>
  );
}

const lessonOf = (c: Card) => (c.kind === "talk" ? { id: c.c.packId, title: c.c.topic } : (c.kind === "pair" || c.kind === "quiz") && c.packId ? { id: c.packId, title: c.topic! } : null);

/** It ends. Twelve more only if they ask, four rounds at most. */
function End({ cards, today, day, done, onMore }: { cards: Card[]; today: FeedDay; day: number; done: number; onMore: () => void }) {
  const right = cards.filter((c) => today.marks[c.id] === 1).length;
  const asked = cards.filter((c) => today.marks[c.id] === 0 || today.marks[c.id] === 1).length;
  const missed = cards.filter((c) => today.marks[c.id] === 0);
  const lesson = missed.map(lessonOf).find((x) => x);
  const full = today.rounds.length >= ROUNDS;
  return (
    <div className="flex h-full flex-col justify-end px-6 pb-6 pt-20">
      <div className="my-auto">
        <p className="stat text-[9.5rem] !leading-[0.78] text-accent">{full ? ROUND * ROUNDS : done}</p>
        <h2 className="mt-4 text-[2.7rem]">{full ? "That’s the day. Go use one." : "Done. Go use one."}</h2>
        {asked > 0 && <p className="mt-3 text-[1.1rem]">{right} of {asked} read right.{missed.length > 0 && ` ${missed.length === 1 ? "The other one comes" : "The others come"} back in three days.`}</p>}
        <div className="mt-7"><FeedWeek day={day} /></div>
      </div>
      {lesson && <Link href={`/lesson/${lesson.id}`} className="mb-3 flex min-h-14 items-center justify-between gap-3 rounded-card bg-surface px-5 py-3 font-semibold"><span><span className="tag block">This one caught you</span>{lesson.title}</span><span aria-hidden className="text-accent">→</span></Link>}
      <Link href="/today" data-next className={buttonClass("primary", "min-h-16 w-full")}>That’s enough</Link>
      {!full && <button type="button" onClick={onMore} className={buttonClass("secondary", "mt-3 min-h-16 w-full")}>12 more</button>}
    </div>
  );
}
