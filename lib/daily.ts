/**
 * Cut from the lessons for quick play: a colleague's comeback and the strong answer, a story in
 * beats, the lessons at a person's height. It SELECTS lesson text and never writes any.
 * The feed (lib/feed.ts), the rehearsals and the recorder all ask here.
 */
import type { LessonPack } from "./content/schemas";
import { sentencesOf } from "./lesson/shape";

export interface Comeback { packId: string; topic: string; scene: string; says: string; good: string; face: string }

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
    // the docs write "your AI manager" for a practice partner; on a card there is no partner, just the moment
    scene: cap(p.roleplay!.scene.replace(/\b(an) AI (?=[aeiou])/gi, "$1 ").replace(/\b(a)n AI (?=\w)/gi, "$1 ").replace(/\bAI (?=\w)/g, "")),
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
export const poolFor = (path: LessonPack[], rung: number) => {
  const mine = path.filter((p) => (rung > 2 ? p.level >= "L2" : p.level <= "L2"));
  return mine.length ? mine : path; // a lens whose higher levels aren't written yet
};
