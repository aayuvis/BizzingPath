import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { FilmData, FilmInfo } from "@/components/watch/Film";

/** The films, read at build time (tools/watch/mix.py makes them; public/watch holds sound and pictures). */
const read = (f: string) => JSON.parse(readFileSync(join(process.cwd(), "public/watch", f), "utf8"));
export const films = (): FilmInfo[] => read("films.json");
/** One film, whole. */
export const film = (id: string): FilmData => read(`film/${id}.json`);
