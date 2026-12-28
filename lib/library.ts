/** The Library: programs of four to twelve sessions (the daily ones have thirty short days), made of the lessons, videos and steps the app already has. Pure. */
import RAW from "@/data/library/programs.json";
import TITLES from "@/data/library/titles.json";
import type { Lens } from "./content/schemas";
import { isJourney, journeyPackId, JOURNEYS } from "./journeys";
import { AXES, type AxisId } from "./onboarding/config";
import type { Plan } from "./plan";
import type { CourseLog } from "./course-log";
import { LINKED } from "./watch";

export interface Program { id: string; title: string; line: string; /** the lesson whose picture it wears */ cover: string; /** who it is for, on the app's own ladder (or "Any level") */ level: string; sessions: string[] }
export const PROGRAMS: Program[] = [
  ...RAW.programs,
  ...RAW.after.map(({ id, level }) => { const { lessons, ...j } = JOURNEYS.journeys.find((x) => x.id === id)!; return { ...j, level, sessions: lessons }; }),
];
export const programById = (id: string | null) => PROGRAMS.find((p) => p.id === id);

/** Programs by what someone came for. */
export const SHELVES = RAW.shelves.map((s) => ({ title: s.title, programs: s.programs.map((id) => programById(id)!) }));

/** What a card needs to say. scripts/emit-paths.ts writes it from the lessons, the films and the steps. */
export interface Title { t: string; /** its picture, under public/ */ img: string; min?: number; /** where a country's lesson has its own title */ by?: Partial<Record<Lens, string>> }
export const LISTED = TITLES as Record<string, Title>;

/** The one-minute funny ones. */
export const SHORTS = Object.keys(LISTED).filter((r) => r.startsWith("v:toon-"));
/** A skill's shelf: its lessons in the order of their plan, each followed by the first film about it; what is done goes last. */
export function forSkill(id: AxisId, order: readonly string[], open: readonly string[], done: (ref: string) => boolean): string[] {
  const items = (AXES.find((a) => a.id === id)!.items as readonly string[]).filter((i) => open.includes(i) && LISTED[i]);
  const at = (i: string) => { const n = order.indexOf(i); return n < 0 ? 999 : n; };
  const films = (i: string) => Object.keys(LISTED).filter((r) => r.startsWith("v:") && !SHORTS.includes(r) && LINKED[r.slice(2)]?.[0] === i).slice(0, 1);
  const all = [...new Set([...items].sort((a, b) => at(a) - at(b)).flatMap((i) => [i, ...films(i)]))];
  return [...all.filter((r) => !done(r)), ...all.filter(done)];
}

export type Kind = "program" | "lesson" | "video" | "step";
export const kindOf = (ref: string): Kind => (ref.startsWith("p:") ? "program" : ref.startsWith("v:") ? "video" : ref.includes(":") ? "step" : "lesson");
export interface Session { ref: string; kind: Kind; title: string; img: string; min?: number; href: string }
export function sessionOf(ref: string, lens: Lens): Session | null {
  const kind = kindOf(ref);
  if (kind === "program") { const p = programById(ref.slice(2)); return p ? { ref, kind, title: p.title, img: `/art/scene-${p.cover}.webp`, href: `/journeys/${p.id}` } : null; }
  const x = LISTED[ref];
  if (!x) return null;
  const [room, id] = ref.split(":");
  const href = kind === "video" ? `/watch?film=${id}` : kind === "step" ? `/${room}?step=${id}` : `/lesson/${isJourney(ref) ? journeyPackId(ref) : `${lens}-L${ref[0]}-${ref}`}`;
  return { ref, kind, title: x.by?.[lens] ?? x.t, img: x.img, min: x.min, href };
}

/** What has been done, from what the device already keeps. A lesson counts whichever country it was read for. */
export interface Did { lessons: Record<string, { completedAt?: number }>; watched: string[]; toons: Record<string, number>; jobs: string[]; interview: string[]; course?: CourseLog; style?: string[] }
export function doneIn(r: Did): (ref: string) => boolean {
  const all = new Set([
    ...Object.entries(r.lessons).filter(([, l]) => l.completedAt).map(([id]) => id.split("-")[2]),
    ...[...r.watched, ...Object.keys(r.toons)].map((x) => `v:${x}`), ...r.jobs.map((x) => `jobs:${x}`), ...r.interview.map((x) => `interview:${x}`), ...(r.style ?? []).map((x) => `style:${x}`),
    ...Object.entries(r.course ?? {}).flatMap(([room, days]) => Object.keys(days).map((x) => `${room}:${x}`)),
  ]);
  return (ref) => all.has(ref);
}
export const countIn = (p: Program, done: (ref: string) => boolean) => p.sessions.filter(done).length;

/** The whole program, start to end: the sum of what its rows say. */
export const minutesIn = (p: Program) => p.sessions.reduce((n, r) => n + (LISTED[r]?.min ?? 0), 0);
export const time = (min: number) => (min < 60 ? `${min} min` : [`${Math.floor(min / 60)} hr`, min % 60 && `${min % 60} min`].filter(Boolean).join(" "));

/** The first session not done yet, starting after `from` and coming round. */
export function nextSession(p: Program, done: (ref: string) => boolean, from?: string): string | null {
  const i = from ? p.sessions.indexOf(from) + 1 : 0;
  return [...p.sessions.slice(i), ...p.sessions.slice(0, i)].find((x) => x !== from && !done(x)) ?? null;
}
/** The program a session is being taken in: the one that's on, or, for a lesson that lives only in programs, the first that has it. */
export function programFor(ref: string, on: string | null): Program | undefined {
  const p = programById(on);
  return p?.sessions.includes(ref) ? p : isJourney(ref) ? PROGRAMS.find((x) => x.sessions.includes(ref)) : undefined;
}
/** What Today opens with, if they chose something: the single thing first, then the program. */
export function upNext(plan: Plan, done: (ref: string) => boolean): { ref: string; program?: Program } | null {
  if (plan.next) return { ref: plan.next };
  const p = programById(plan.on), ref = p && nextSession(p, done);
  return ref ? { ref, program: p } : null;
}

const FOR_ISSUE: Record<string, string> = { "speak-up": "speak", credit: "speak", ramble: "speak", yes: "no", blunt: "no", "passed-over": "promoted" };
const FOR_GOAL: Record<string, string> = { promoted: "promoted", pay: "promoted", lead: "calls" };
const FOR_SKILL: Partial<Record<AxisId, string>> = { voice: "speak", clarity: "speak", visibility: "promoted", career: "promoted", tone: "no" };
/**
 * One program to begin with, and why, from what they told us: an interview, the situations they picked, their goal, their
 * lowest skill. The programs for women, and the one about life around the job, are never picked for anyone: that would be a guess.
 */
export function pickFor(x: { interview: boolean; issues: { id: string; label: string }[]; goal?: { id: string; label: string }; low?: { id: AxisId; label: string } }, skip: (id: string) => boolean): { program: Program; why: string } | null {
  const all: [string | undefined, string][] = [
    [x.interview ? "ready" : undefined, "You have an interview coming."],
    ...x.issues.map((i) => [FOR_ISSUE[i.id], `You said: “${i.label}”`] as [string | undefined, string]),
    [x.goal && FOR_GOAL[x.goal.id], `Your goal: ${x.goal?.label.toLowerCase()}`],
    [x.low && FOR_SKILL[x.low.id], `${x.low?.label} is your lowest skill right now.`],
  ];
  const hit = all.find(([id]) => id && !skip(id));
  return hit ? { program: programById(hit[0]!)!, why: hit[1] } : null;
}

const plain = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N} ]+/gu, "").toLowerCase();
/** Every word has to be in the title (or, for a program, in what it's about). Programs, then lessons, then videos. */
export function search(text: string, lens: Lens): Session[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const has = (hay: string) => { const h = plain(hay); return words.every((w) => h.includes(w)); };
  const refs = [...PROGRAMS.filter((p) => has(`${p.title} ${p.line}`)).map((p) => `p:${p.id}`), ...Object.keys(LISTED).filter((r) => has(LISTED[r].by?.[lens] ?? LISTED[r].t))];
  const order: Kind[] = ["program", "step", "lesson", "video"];
  return refs.map((r) => sessionOf(r, lens)!).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}
