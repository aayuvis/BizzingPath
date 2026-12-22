"use client";
import { asset } from "@/lib/base";
import { markWatched, useKey } from "@/lib/lesson/state";
import type { FilmData } from "./Film";
import { Watch } from "./Watch";

const src = { audio: (id: string) => asset(`/watch/${id}.mp3`), img: (k: string) => asset(`/watch/img/${k}.webp`) };

/** The films in the app: what has been seen is kept on this device. */
export function WatchView({ films }: { films: FilmData[] }) {
  const seen = useKey<string[]>("bp_watched", []) ?? [];
  return <Watch films={films} src={src} poster={Object.fromEntries(films.map((f) => [f.id, f.poster!]))} seen={seen} onSeen={markWatched} />;
}
