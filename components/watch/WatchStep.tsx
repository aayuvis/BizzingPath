"use client";
/** "See it happen": the videos about a lesson, played inside it, and the question that goes with them. */
import { useState } from "react";
import { createPortal } from "react-dom";
import { Check, Play } from "lucide-react";
import { asset } from "@/lib/base";
import type { FeedFilm, ToonInfo } from "@/lib/feed";
import { markToon, markWatched, useKey } from "@/lib/lesson/state";
import { Film, type FilmData, type FilmInfo } from "./Film";
import { ToonPlayer } from "./Toon";
import { loadFilm, srcOf } from "./WatchView";

export interface LessonVideos { films: FilmInfo[]; toons: ToonInfo[] }

export function WatchStep({ videos: { films, toons }, onPlaying }: { videos: LessonVideos; onPlaying: (on: boolean) => void }) {
  const [film, setFilm] = useState<FilmData | null>(null);
  const [toon, setToon] = useState<ToonInfo | null>(null);
  const [off, setOff] = useState(false);
  const watched = useKey<string[]>("bp_watched", []) ?? [];
  const seenToons = useKey<Record<string, number>>("bp_toons", {}) ?? {};
  const all = [...[toons.find((t) => !t.real), toons.find((t) => t.real)].flatMap((t) => t ?? []).map((t) => ({ v: t, toon: t as ToonInfo | null })), ...films.slice(0, 3).map((f) => ({ v: f, toon: null }))];
  const close = () => { setFilm(null); setToon(null); onPlaying(false); };
  const open = (x: (typeof all)[number]) => {
    onPlaying(true);
    if (x.toon) return setToon(x.toon);
    loadFilm(x.v as FilmInfo).then((f) => { setOff(false); setFilm(f); }, () => { setOff(true); onPlaying(false); });
  };
  const ask = all[0]?.toon?.ask; // about the first video in the list
  return (
    <article>
      <h1 className="mb-5 text-[2.5rem] lg:text-[3.2rem]">See it happen</h1>
      <ul className="grid gap-3">
        {all.map((x, i) => {
          const seen = x.toon ? !!seenToons[x.v.id] : watched.includes(x.v.id);
          return (
            <li key={x.v.id}>
              <button type="button" onClick={() => open(x)} className={`group relative isolate flex w-full items-end gap-4 overflow-hidden rounded-card bg-surface text-left ${i ? "min-h-[112px] p-4" : "min-h-[230px] p-5"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(`/watch/img/${x.v.poster}.webp`)} alt="" loading="lazy" className={`absolute inset-y-0 right-0 -z-10 h-full object-cover ${x.toon ? "object-[50%_60%]" : "object-[50%_22%]"} ${i ? "w-2/3" : "w-full"}`} />
                <span aria-hidden className={`absolute inset-0 -z-10 ${i ? "bg-gradient-to-r from-surface from-35% to-surface/10" : "bg-gradient-to-t from-night via-night/60 to-night/10"}`} />
                <span className="min-w-0 flex-1">
                  <span className={`block font-display font-bold uppercase leading-[0.98] ${i ? "text-[1.35rem]" : "text-[2rem]"}`}>{x.v.title}</span>
                  <span className={`mt-1.5 block font-semibold leading-snug ${i ? "max-w-[26ch] text-[0.95rem]" : "text-[1.08rem]"}`}>{x.v.line}</span>
                  <span className="tnum mt-1.5 flex items-center gap-1.5 text-[0.9rem] text-ink-muted">{seen && <Check size={15} className="text-accent" aria-label="Seen" />}{Math.max(1, Math.round(x.v.dur / 60))} min</span>
                </span>
                <span className={`grid shrink-0 place-items-center rounded-full bg-accent text-accent-ink ${i ? "size-11" : "size-14"}`}><Play size={i ? 18 : 24} fill="currentColor" className="ml-0.5" aria-hidden /></span>
              </button>
              {!i && ask && <YourTurn ask={ask} />}
            </li>
          );
        })}
      </ul>
      {off && <p role="status" className="mt-3 text-ink-muted">No connection. The lesson goes on without it.</p>}
      {(film || toon) && createPortal(
        film ? <Film film={film} src={srcOf(films)} back="Back to the lesson" onClose={close} onSeen={() => markWatched(film.id)} />
          : <ToonPlayer toon={toon!} onClose={close} onSeen={() => markToon(toon!.id)} back="Back to the lesson" />,
        document.body,
      )}
    </article>
  );
}

function YourTurn({ ask }: { ask: NonNullable<FeedFilm["ask"]> }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <section aria-label="Your turn" className="mb-5 mt-5">
      <p className="tag mb-2 text-accent">Your turn</p>
      <p className="mb-3 text-[1.2rem] font-semibold leading-snug">{ask.q}</p>
      <ul className="grid gap-2">
        {ask.opts.map(([line, read], i) => (
          <li key={line}>
            <button type="button" aria-disabled={pick !== null} aria-pressed={pick === i} onClick={() => pick === null && setPick(i)} className={`min-h-14 w-full rounded-card px-4 py-3 text-left font-semibold leading-snug ${pick !== null && i === ask.ans ? "bg-accent text-accent-ink" : pick === i ? "bg-surface-muted ring-2 ring-ink/60" : "bg-surface hover:bg-surface-muted"}`}>
              {line}
              {pick !== null && <span className="mt-1 block text-[0.95rem] font-normal">{read}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
