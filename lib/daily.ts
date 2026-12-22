/**
 * The Daily: three rounds cut from the lessons, different every day. Pure.
 *   instinct  — seven lines from the before/after pairs: does it land here, or not?
 *   comeback  — the role-play's curveball, and the strong answer the lesson gives
 *   case      — a composite story, told a beat at a time
 * It SELECTS lesson text and never writes any. Private and legal-review lessons, and
 * lines about visas or politics, stay in their lessons, with their context.
 */
import type { LessonPack } from "./content/schemas";
import { sentencesOf } from "./lesson/shape";

export const LINES = 7;
export interface LineCard { packId: string; topic: string; text: string; lands: boolean; better: string; note: string | null }
export interface Comeback { packId: string; topic: string; scene: string; says: string; good: string; face: string }
export interface Case { packId: string; title: string; beats: string[]; lesson: string }
export interface Daily { lines: LineCard[]; comeback: Comeback | null; story: Case }

/** mulberry32: small, seeded, the same on every device. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled<T>(xs: readonly T[], seed: number): T[] {
  const r = rng(seed);
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** `n` items for a day: walks the whole list, reshuffled each time round, so nothing repeats early. */
function deal<T>(xs: readonly T[], n: number, day: number, salt: number): T[] {
  const out: T[] = [];
  for (let k = day * n; out.length < Math.min(n, xs.length); k++) {
    const x = shuffled(xs, salt + Math.floor(k / xs.length))[k % xs.length];
    if (!out.includes(x)) out.push(x);
  }
  return out;
}

const OFF = /\b(visas?|sponsorship|immigration|trade war|politic\w*|religio\w*)\b/i;
const open = (p: LessonPack) => !p.privateScreens && !p.flags.some((f) => f.kind === "legal_review" && /whole item/.test(f.reason));

export function lineOf(twist: string | null | undefined): string | null {
  const said = [...(twist ?? "").matchAll(/“([^”]+)”/g)].map((m) => m[1]).sort((a, b) => b.length - a.length)[0];
  // a word in quotes (“exceeds”) is not something said
  const isLine = said && (said.includes(" ") || /[?.!]$/.test(said));
  return isLine && !OFF.test(twist!) ? said : null;
}
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Women's and men's portraits follow the lesson's own words (she/he); otherwise either. */
export function faceFor(p: LessonPack): string {
  const r = rng([...p.id].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0), 7)); // the same colleague every time
  const t = `${p.roleplay?.scene} ${p.roleplay?.persona} ${p.roleplay?.twist}`;
  const she = /\b(she|her)\b/i.test(t);
  const he = /\b(he|his|him)\b/i.test(t);
  const sex = she === he ? (r() < 0.5 ? "f" : "m") : she ? "f" : "m";
  return `face-${sex}${1 + Math.floor(r() * 4)}`;
}

export function comebackOf(p: LessonPack): Comeback | null {
  const says = open(p) ? lineOf(p.roleplay?.twist) : null;
  if (!says) return null;
  return {
    packId: p.id,
    topic: p.title,
    scene: cap(p.roleplay!.scene),
    says: cap(says),
    good: cap(p.roleplay!.rubric.find((x) => /twist/i.test(x.area))?.good ?? p.roleplay!.pass ?? ""),
    face: faceFor(p),
  };
}

/** What the other person says in a role-play, in order: the opening line, then the curveball. */
export function rolesOf(p: LessonPack): string[] {
  const open1 = p.roleplay?.openingLine?.replace(/^“|”$/g, "");
  const twist = lineOf(p.roleplay?.twist);
  return [open1, twist && cap(twist)].filter((x): x is string => !!x);
}

/** Sentences, joined into beats short enough to read at a glance. Joining them gives the story back. */
export function beatsOf(body: string[]): string[] {
  const out: string[] = [];
  for (const para of body) {
    const sentences = sentencesOf(para);
    let cur = "";
    for (const s of sentences) {
      if (cur && cur.length + s.length > 150) {
        out.push(cur);
        cur = s;
      } else cur = cur ? `${cur} ${s}` : s;
    }
    if (cur) out.push(cur);
  }
  return out;
}

/** Lines at your own height: Levels 2–4 for people who lead, Levels 0–2 for everyone else. */
export const poolFor = (path: LessonPack[], rung: number) => path.filter((p) => (rung > 2 ? p.level >= "L2" : p.level <= "L2"));

export function buildDaily(path: LessonPack[], day: number): Daily {
  // By id, not by plan: a new plan at the same level must not change today's cards.
  const packs = path.filter(open).sort((a, b) => a.id.localeCompare(b.id));
  const r = rng(day * 7919);
  const pairs = packs.flatMap((p) => p.beforeAfter.map((b) => ({ p, b }))).filter(({ b }) => !OFF.test(`${b.before} ${b.after}`));
  const sides = shuffled([true, true, true, false, false, false, r() < 0.5], day * 104729);
  const lines = deal(pairs, LINES, day, 11).map(({ p, b }, i): LineCard => ({ packId: p.id, topic: p.title, text: sides[i] ? b.after : b.before, lands: sides[i], better: b.after, note: b.note }));
  const said = packs.filter((p) => comebackOf(p));
  const [c] = deal(said, 1, day, 23);
  const comeback = c ? comebackOf(c) : null;
  const [s] = deal(packs.filter((p) => !OFF.test(p.story.body.join(" "))), 1, day, 37);
  return { lines, comeback, story: { packId: s.id, title: s.story.title, beats: beatsOf(s.story.body), lesson: cap(s.story.lesson ?? "") } };
}
