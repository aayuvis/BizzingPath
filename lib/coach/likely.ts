/**
 * Which situations this person most likely needs, the likeliest first. Plain sums over what they told us and what they open here,
 * on the device: nothing is sent, and nothing is guessed about who they are. The words behind `for` are in data/coach/guide.json:
 * e: what is coming · i: what is in the way · k: a skill · w: a work style · r: leads people · l: worked abroad first · t: new here. Pure.
 */
import { SITUATIONS, type Situation } from "./guide";
import type { Next } from "./next";

export type Taps = Record<string, { n: number; day: number }>;
export interface Me {
  today: number; next: Next[]; issues: readonly string[];
  leads?: boolean; away?: boolean; fresh?: boolean;
  /** the lowest skill, once it is known */ low?: string;
  /** "say.a": which way they lean, and whether it is clear */ style: Record<string, boolean>;
  taps: Taps; done: (ref: string) => boolean;
}
/** Sooner counts more. A day that has passed still says something, for a while. */
const soon = (due: number | null, today: number) => (due === null ? 0.9 : due < today - 60 ? 0 : due < today ? 0.6 : due - today <= 31 ? 1.5 : due - today <= 92 ? 1.2 : due - today <= 184 ? 1 : 0.8);

export function points(s: Situation, me: Me): number {
  let n = 0, place = 0;
  for (const tag of s.for.split(" ").filter(Boolean)) {
    const [k, v] = [tag[0], tag.slice(2)], first = place++ === 0 ? 1.5 : 1;
    if (k === "e") n += Math.max(0, ...me.next.filter((x) => x.id === v).map((x) => 5 * soon(x.due, me.today))) * (first > 1 ? 1.5 : 0.6); // what it is about, or only near it
    if (k === "i" && me.issues.includes(v)) n += 4 * first;
    if (k === "k" && me.low === v) n += 1.5;
    if (k === "w" && v in me.style) n += me.style[v] ? 1.5 : 0.5;
    if (k === "r" && me.leads !== undefined) n += me.leads ? 2 * first : first > 1 ? -4 : 0;
    if (k === "l" && me.away !== undefined) n += me.away ? 0.5 : -1.5;
    if (k === "t" && me.fresh !== undefined) n += me.fresh ? 2 * first : -1;
  }
  const age = (d: number) => 0.5 ** ((me.today - d) / 21), tap = me.taps[s.at], area = s.at.split("/")[0];
  if (tap) n += (4 + Math.min(3, tap.n)) * age(tap.day); // once, lately, keeps it on the first screen
  if (area !== "more") n += Math.min(2, Object.entries(me.taps).filter(([a]) => a !== s.at && a.startsWith(`${area}/`)).reduce((t, [, x]) => t + 0.7 * age(x.day), 0));
  if (s.refs.every(me.done)) n -= 5; // done all of it: make room
  return n;
}
/** Our own guess at where to begin when we know nothing yet; and the order among equals. */
const USUAL = ["grow/money", "meetings/gap", "english/repeat", "job/interview", "english/smalltalk", "grow/title", "trouble/badnews", "more/no", "lead/feedback", "culture/feedback", "english/emails", "job/start"];
const usual = (at: string) => { const i = USUAL.indexOf(at); return i < 0 ? 0 : 1 - i * 0.05; };

export interface Ranked extends Situation { /** something they told us or opened speaks for it */ strong: boolean }
export const likely = (me: Me): Ranked[] => SITUATIONS.map((s, i) => { const p = points(s, me); return { s: { ...s, strong: p >= 4 }, p: p + usual(s.at), i }; }).sort((a, b) => b.p - a.p || a.i - b.i).map((x) => x.s);
