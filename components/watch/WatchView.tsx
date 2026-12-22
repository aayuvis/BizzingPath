"use client";
import { asset } from "@/lib/base";
import { markWatched, useKey } from "@/lib/lesson/state";
import type { FilmData } from "./Film";
import { Watch } from "./Watch";

/** The films in the app: what has been seen is kept on this device. */
export function WatchView({ films }: { films: FilmData[] }) {
  const seen = useKey<string[]>("bp_watched", []) ?? [];
  // the length is in the address, so a film mixed again is never an old copy under new timings
  const src = { audio: (id: string) => `${asset(`/watch/${id}.mp3`)}?${films.find((f) => f.id === id)!.dur}`, img: (k: string) => asset(`/watch/img/${k}.webp`) };
  return <Watch films={films} src={src} poster={Object.fromEntries(films.map((f) => [f.id, f.poster!]))} seen={seen} onSeen={markWatched} />;
}
