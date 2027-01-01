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
import { useState } from "react";
import { LibraryHead } from "@/components/library/Head";
import { Found } from "@/components/library/Found";
import { DoNext, Poster, Shelf } from "@/components/library/Poster";
import { useLibrary } from "@/components/library/useLibrary";
import { Page } from "@/components/shell/Page";
import { kindOf, sessionOf } from "@/lib/library";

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
  const l = useLibrary(), [text, setText] = useState<string | null>(null), [turn, setTurn] = useState(0);
  // A video picked from the list or the search opens here, the way a shared link does.
  const play = (ref: string) => { history.replaceState(null, "", `?film=${ref.slice(2)}`); setText(null); setTurn(turn + 1); };
  const head = <LibraryHead at="/watch" text={text} onText={setText} />;
  if (text !== null) return <Page>{head}{l && text.trim() && <Found text={text} at="/watch" l={l} onOpen={play} />}</Page>;
  const list = l ? [...(l.plan.next ? [l.plan.next] : []), ...l.plan.later].filter((r) => kindOf(r) === "video").flatMap((r) => sessionOf(r, l.lens) ?? []) : [];
  const below = (
    <>
      <NextStrip className="mx-5 mb-4 mt-4 max-w-[640px] lg:mx-0" />
      {list.length > 0 && <div className="mb-6 mt-4 px-5 lg:px-0"><Shelf title="Your list">{list.map((s) => <Poster key={s.ref} s={s} onOpen={() => play(s.ref)} foot={<DoNext s={s} on={s.ref === l!.plan.next} next={l!.next} />} />)}</Shelf></div>}
    </>
  );
  return <Watch key={turn} top={head} below={below} save={(v) => <Save s={{ ref: `v:${v.id}`, title: v.title }} />} films={films} toons={toons} load={loadFilm} src={srcOf(films)} poster={Object.fromEntries(films.map((f) => [f.id, f.poster!]))} seen={seen} onSeen={markWatched} seenToons={seenToons} onToon={markToon} lesson={lesson} />;
}
