import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { FeedFilm, ToonInfo } from "@/lib/feed";
import type { FilmData, FilmInfo } from "@/components/watch/Film";

/** The films, read at build time (tools/watch/mix.py makes them; public/watch holds sound and pictures). */
const read = (f: string) => JSON.parse(readFileSync(join(process.cwd(), "public/watch", f), "utf8"));
const ASKS = JSON.parse(readFileSync(join(process.cwd(), "tools/watch/asks.json"), "utf8")) as Record<string, unknown>;
/** `clip`: there is a short one to share (tools/watch/clip.cjs). `asks`: the film stops for a pick (tools/watch/asks.json). */
export const films = (): FilmInfo[] => read("films.json").map((f: FilmInfo) => ({ ...f, ...(existsSync(join(process.cwd(), `public/watch/clip/${f.id}.mp4`)) && { clip: true }), ...(ASKS[f.id] ? { asks: true } : {}) }));
/** One film, whole. */
export const film = (id: string): FilmData => read(`film/${id}.json`);
/** The cartoons (tools/toon makes them). */
export const toons = (): ToonInfo[] => read("toons.json");
/** What the feed needs to know of each film. The cartoons are clips too, and come first. */
export const feedFilms = (): FeedFilm[] => [...toons().map((t) => ({ ...t, clip: true })), ...films().map((f) => ({ id: f.id, title: f.title, line: f.line, poster: f.poster!, dur: f.dur, clip: !!f.clip, ask: (ASKS[f.id] as FeedFilm["ask"]) ?? null }))];
