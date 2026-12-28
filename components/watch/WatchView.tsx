"use client";
import { asset } from "@/lib/base";
import type { Lens } from "@/lib/content/schemas";
import { markToon, markWatched, useKey } from "@/lib/lesson/state";
import type { ToonInfo } from "@/lib/feed";
import { useLens } from "@/lib/store";
import { LINKED } from "@/lib/watch";
import type { FilmData, FilmInfo } from "./Film";
import type { LessonOf } from "./Toon";
import { Watch } from "./Watch";
import { NextStrip, Save } from "@/components/library/bits";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** Depth, people and the world, for films that move (Stage). */
const map = (k: string) => asset(`/watch/map/${k.includes(".") ? k : `${k}.webp`}`);
export const loadFilm = (f: FilmInfo) => fetch(`${asset(`/watch/film/${f.id}.json`)}?${f.dur}-${f.asks ? "ask" : ""}`).then((r) => r.json() as Promise<FilmData>).then((d) => ({ ...d, clip: f.clip }));
/** Where a film's sound and pictures are. The length is in the address, so a film mixed again is never an old copy under new timings. */
export const srcOf = (films: FilmInfo[]) => ({ audio: (id: string) => `${asset(`/watch/${id}.mp3`)}?${films.find((f) => f.id === id)!.dur}`, img: (k: string) => asset(`/watch/img/${k}.webp`), map });

/** The films in the app: what has been seen is kept on this device. `packs`: each country's lessons, item → [pack, title]. */
export function WatchView({ films, toons, packs }: { films: FilmInfo[]; toons: ToonInfo[]; packs: Record<Lens, Record<string, [string, string]>> }) {
  const seen = useKey<string[]>("bp_watched", []) ?? [];
  const seenToons = useKey<Record<string, number>>("bp_toons", {}) ?? {};
  const lens = useLens();
  const lesson: LessonOf = (video) => {
    const hit = lens && LINKED[video]?.map((i) => packs[lens][i]).find(Boolean);
    return hit ? { href: `/lesson/${hit[0]}`, title: hit[1] } : undefined;
  };
  return <Watch top={<Link href="/library" className="inline-flex min-h-11 items-center gap-1 rounded-control bg-bg/70 pl-2 pr-4 font-bold"><ChevronLeft size={19} aria-hidden />Library</Link>} below={<NextStrip className="mx-5 mb-4 max-w-[640px] lg:mx-14" />} save={(v) => <Save s={{ ref: `v:${v.id}`, title: v.title }} />} films={films} toons={toons} load={loadFilm} src={srcOf(films)} poster={Object.fromEntries(films.map((f) => [f.id, f.poster!]))} seen={seen} onSeen={markWatched} seenToons={seenToons} onToon={markToon} lesson={lesson} />;
}
