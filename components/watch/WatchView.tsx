"use client";
import { asset } from "@/lib/base";
import { markWatched, useKey } from "@/lib/lesson/state";
import type { ToonInfo } from "@/lib/feed";
import type { FilmData, FilmInfo } from "./Film";
import { Watch } from "./Watch";

/** Depth, people and the world, for films that move (Stage). */
const map = (k: string) => asset(`/watch/map/${k.includes(".") ? k : `${k}.webp`}`);
const loadFilm = (f: FilmInfo) => fetch(`${asset(`/watch/film/${f.id}.json`)}?${f.dur}-${f.asks ? "ask" : ""}`).then((r) => r.json() as Promise<FilmData>).then((d) => ({ ...d, clip: f.clip }));

/** The films in the app: what has been seen is kept on this device. */
export function WatchView({ films, toons }: { films: FilmInfo[]; toons: ToonInfo[] }) {
  const seen = useKey<string[]>("bp_watched", []) ?? [];
  // the length is in the address, so a film mixed again is never an old copy under new timings
  const src = { audio: (id: string) => `${asset(`/watch/${id}.mp3`)}?${films.find((f) => f.id === id)!.dur}`, img: (k: string) => asset(`/watch/img/${k}.webp`), map };
  return <Watch films={films} toons={toons} load={loadFilm} src={src} poster={Object.fromEntries(films.map((f) => [f.id, f.poster!]))} seen={seen} onSeen={markWatched} />;
}
