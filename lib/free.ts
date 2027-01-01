/**
 * The pages anyone can read, and search engines and AI apps too: a video's words, a lesson's short answer, the guides.
 * Read at build time. The answers are in data/free/lessons.json; everything else comes from the lessons and the films.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import { z } from "zod";
import { loadFramework, loadPack, loadPath } from "./content/load";
import { LENS_LABEL } from "./content/labels";
import { LENSES, type Lens, type LessonPack } from "./content/schemas";
import { film, films, toons } from "./films";
import { LINKED, videosFor } from "./watch";

const read = <T,>(f: string) => JSON.parse(readFileSync(join(process.cwd(), f), "utf8")) as T;

export interface FreeVideo {
  id: string; title: string; line: string; img: string; /** seconds, of the whole film */ dur: number; date: string;
  kind: "real" | "funny" | "film";
  /** the file a browser can play by itself, and how long it runs: the whole thing, or a short cut of a longer film */
  file?: string; fileSecs?: number; sound?: string;
  words: { who: string; text: string }[];
  ask: { q: string; ans: number; opts: string[][] } | null;
  lessons: string[]; sources: string[]; note?: string;
}
const CLIP_SECS = read<Record<string, number>>("data/free/clips.json");
export const videos = cache((): FreeVideo[] => {
  const dates = read<Record<string, string>>("data/free/dates.json"), spoken = read<Record<string, [string, string][]>>("data/free/spoken.json"), asks = read<Record<string, FreeVideo["ask"]>>("tools/watch/asks.json");
  const lessons = (id: string) => (LINKED[id] ?? []).filter((i) => i in answers());
  return [
    ...toons().map((t): FreeVideo => ({ id: t.id, title: t.title, line: t.line, img: `/watch/img/${t.poster}.webp`, dur: t.dur, date: dates[t.id], kind: t.real ? "real" : "funny", file: `/watch/clip/${t.id}.mp4`, fileSecs: t.dur, words: spoken[t.id].map(([who, text]) => ({ who, text })), ask: t.ask as FreeVideo["ask"], lessons: lessons(t.id), sources: [] })),
    ...films().map((f): FreeVideo => ({
      id: f.id, title: f.title, line: f.line, img: `/watch/img/${f.poster}.webp`, dur: f.dur, date: dates[f.id], kind: "film", sound: `/watch/${f.id}.mp3`, ...(f.clip && { file: `/watch/clip/${f.id}.mp4`, fileSecs: CLIP_SECS[f.id] }),
      words: film(f.id).beats.filter((b) => b.t).map((b) => ({ who: b.g?.k === "say" && "who" in b.g ? String(b.g.who ?? "") : "", text: b.t })), ask: asks[f.id] ?? null, lessons: lessons(f.id), sources: film(f.id).sources ?? [], note: film(f.id).note,
    })),
  ];
});
export const videoPath = (id: string) => `/videos/${id}/`;

const Answer = z.strictObject({ slug: z.string().regex(/^[a-z0-9-]+$/), q: z.string().endsWith("?"), a: z.string().min(80) });
export const answers = cache(() => z.record(z.string(), Answer).parse(read("data/free/lessons.json")));
export const lessonPath = (item: string) => `/lessons/${answers()[item].slug}/`;
export interface FreeLesson {
  item: string; slug: string; q: string; a: string; title: string; level: string; img: string;
  /** how it differs, by the country someone grew up in: that country's own first card, word for word */
  countries: { lens: Lens; name: string; title: string; text: string; rows: string[][] }[];
  phrases: string[]; pairs: { before: string; after: string }[]; inside: string[]; cards: number; practice: string | null;
}
export const lessons = cache((): FreeLesson[] => loadFramework().items.filter((i) => i.id in answers()).map((it) => {
  const packs = LENSES.map((l) => loadPack(`${l}-${it.levelKey}-${it.id}`)).filter((p): p is LessonPack => !!p), main = packs[0];
  const a = answers()[it.id];
  return {
    item: it.id, slug: a.slug, q: a.q, a: a.a, title: main.title, level: it.levelName, img: `/art/scene-${it.id}.webp`,
    countries: packs.map((p) => ({ lens: p.lens, name: LENS_LABEL[p.lens], title: p.cards[0].title, text: p.cards[0].body[0] ?? "", rows: p.compare?.columns.length === 2 ? p.compare.rows.slice(0, 2) : [] })),
    phrases: main.phrases.slice(0, 3).map((x) => x.text), pairs: main.beforeAfter.slice(0, 1).map(({ before, after }) => ({ before, after })),
    inside: main.cards.map((c) => c.title), cards: main.cards.length, practice: main.roleplay?.goal ?? null,
  };
}));
/** Every lesson someone can open has its page, and no other. */
export const openItems = () => new Set(LENSES.flatMap((l) => loadPath(l)).map((p) => p.itemId));
/** The same facts on every tile: free or not, how long, for whom. */
const mins = (text: string) => Math.max(1, Math.ceil(text.split(/\s+/).length / 220));
const TITLES = cache(() => read<Record<string, { min: number }>>("data/library/titles.json"));
export const lessonTile = (l: FreeLesson) => ({ href: lessonPath(l.item), title: l.q, img: l.img, facts: { free: "Free to read", level: l.level, time: `${mins([l.a, ...l.phrases, ...l.countries.flatMap((c) => [c.title, c.text]), ...l.inside].join(" "))} min read`, after: `Practice it in the app, ${TITLES()[l.item].min} min` } });
export const guideTile = (g: Guide) => ({ href: guidePath(g.slug), title: g.q, line: g.description, img: g.img, facts: { free: "Free to read", time: `${mins([g.answer, JSON.stringify(g.sections), ...g.faq.flatMap((f) => [f.q, f.a])].join(" "))} min read` } });
export const videoTile = (v: FreeVideo) => ({ href: videoPath(v.id), title: v.title, line: v.line, img: v.img, facts: { free: "Free", level: { film: "Learn", real: "True story", funny: "Comedy" }[v.kind], time: v.dur < 90 ? `${Math.round(v.dur / 5) * 5} sec` : `${Math.round(v.dur / 60)} min` } });
export const videosOf = (item: string) => videosFor(item, videos());

const P = z.array(z.string().min(1));
export const Guide = z.strictObject({
  slug: z.string().regex(/^[a-z0-9-]+$/), /** the question, as people ask it */ q: z.string(), description: z.string().min(70).max(160), answer: z.string().min(120),
  sections: z.array(z.strictObject({ h: z.string(), p: P.optional(), list: P.optional(), say: P.optional(), table: z.strictObject({ head: P, rows: z.array(P) }).optional() })).min(3),
  faq: z.array(z.strictObject({ q: z.string().endsWith("?"), a: z.string() })).min(2), lessons: P.min(1), videos: P, img: z.string(), date: z.iso.date(), updated: z.iso.date(),
});
export type Guide = z.infer<typeof Guide>;
/** Guides go live when their file is in data/guides, and that is after the owner has read them. GUIDES=<folder> shows drafts from somewhere else. */
export const guides = cache((): Guide[] => {
  const dir = join(process.cwd(), process.env.GUIDES ?? "data/guides");
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => Guide.parse(JSON.parse(readFileSync(join(dir, f), "utf8")))) : [];
});
export const guidePath = (slug: string) => `/guides/${slug}/`;

/** What it costs today, in cents. One place decides (server/members/wrangler.toml). */
export const cents = cache(() => { const t = readFileSync(join(process.cwd(), "server/members/wrangler.toml"), "utf8"), n = (k: string) => Number(t.match(new RegExp(`^${k} = "(\\d+)"`, "m"))![1]); return { monthly: n("MONTHLY_CENTS"), yearly: n("YEARLY_CENTS") }; });
