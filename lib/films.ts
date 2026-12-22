import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { FilmData } from "@/components/watch/Film";

/** The films, read at build time (tools/watch/mix.py makes them; public/watch holds sound and pictures). */
export const films = (): FilmData[] => JSON.parse(readFileSync(join(process.cwd(), "public/watch/films.json"), "utf8"));
