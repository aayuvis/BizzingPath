"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LessonPack } from "@/lib/content/schemas";
import { cardsDone, mark, ROUND, ROUNDS, type FeedFilm, type FeedLog } from "@/lib/feed";
import { saveFeed, useKey } from "@/lib/lesson/state";
import { buttonClass } from "@/components/ui/Button";
import { Edge } from "./Edge";
import { PairPlay } from "./PairCard";
import { useFeed } from "./useFeed";

/** The first thing on Today: the first card, live. After that, where the round stands. */
export function FeedHero({ path, day, films }: { path: LessonPack[]; day: number; films: FeedFilm[] }) {
  const router = useRouter();
  const { cards, today, done, more } = useFeed(path, films, day);
  if (!cards || !today) return <section className="min-h-[430px] rounded-[26px] bg-surface" aria-busy="true" />;
  const ids = cards.map((c) => c.id), first = cards[0];
  const fresh = today.rounds.length === 1 && today.at === 0 && !(first.id in today.marks);
  if (fresh && first.kind === "pair")
    return (
      <section className="relative flex min-h-[430px] flex-col rounded-[26px] bg-surface pt-7">
        <Edge ids={ids} marks={today.marks} at={0} radius={22} />
        <div className="px-6">
          <h1 className="text-[2.6rem] lg:text-[3.2rem]">Your 4 minutes</h1>
          <p className="mt-1 text-ink-muted">Does this land in a US office?</p>
        </div>
        <PairPlay compact card={first} onPick={(lands) => { saveFeed((l) => mark(l, day, first.id, lands === first.lands ? 1 : 0)); router.push("/daily"); }} />
      </section>
    );
  const over = today.at >= ROUND;
  const full = over && today.rounds.length >= ROUNDS;
  return (
    <section className="relative rounded-[26px] bg-surface p-7">
      <Edge ids={ids} marks={today.marks} at={today.at} radius={22} />
      <div className="mb-5 flex items-end justify-between gap-4">
        <h1 className="text-[2.4rem]">{full ? "That’s all for today" : over ? "Done. Want more?" : "Your 4 minutes"}</h1>
        <p className="stat text-[3.4rem] text-accent" aria-label={`${done} cards today`}>{done}<span className="text-[1.2rem] text-ink-muted">/{full ? ROUND * ROUNDS : today.rounds.length * ROUND}</span></p>
      </div>
      {over ? <FeedWeek day={day} /> : null}
      {!full && <Link href="/daily" onClick={() => over && more()} className={buttonClass(over ? "secondary" : "primary", "mt-5 w-full")}>{over ? "12 more" : "Carry on"}</Link>}
    </section>
  );
}

/** Seven days, each as tall as the cards played. An empty day is just empty. */
export function FeedWeek({ day }: { day: number }) {
  const log = useKey<FeedLog>("bp_feed", { seen: [], missed: {}, days: {} });
  return (
    <ol className="flex items-end gap-2" aria-label="Your last seven days">
      {Array.from({ length: 7 }, (_, i) => day - 6 + i).map((d) => {
        const n = cardsDone(log?.days[d]);
        return (
          <li key={d} className="flex-1 text-center" aria-label={n ? `${n} cards` : "Not played"}>
            <div className="flex h-12 items-end overflow-hidden rounded-[6px] bg-surface-muted"><span className="w-full bg-accent" style={{ height: `${(n / (ROUND * ROUNDS)) * 100}%` }} /></div>
            <span aria-hidden className={`mt-1 block text-[0.68rem] font-bold ${d === day ? "text-accent" : "text-ink-muted"}`}>{"SMTWTFS"[(((d + 4) % 7) + 7) % 7]}</span>
          </li>
        );
      })}
    </ol>
  );
}
