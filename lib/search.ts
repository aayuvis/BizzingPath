/** Finding things in the Library: by what they are about, not only by what they are called. Pure.
 *  The index (public/data/search.json, written by scripts/emit-paths.ts) is asked for when a search opens; until it arrives, titles do. */
import TOPICS from "@/data/library/topics.json";
import type { Lens } from "./content/schemas";
import { LISTED, kindOf, PROGRAMS, sessionOf, type Kind, type Session } from "./library";
import { LAWS } from "./what";

/** ref → [what it says it is about, what it keeps coming back to], as word stems. */
export type Index = Record<string, [string, string]>;
export const LAWS_REF = "c:laws";

const SMALL = new Set("a an and are as at be but by can do does for from get how i in is it its me my of on or our so that the their them they this to up us was we what when where who why will with you your about not no if than then have has had all".split(" "));
/** What a sentence is made of and is not about. Only left out when a sentence is being read. */
const TALK = new Set("someone somebody anyone people person thing things work working job office company feel feeling know understand want need keep keeps getting got go going went make made say says said tell told think really very much more now today tomorrow week month next last new always never again help good bad monday tuesday wednesday thursday friday dont cant wont didnt doesnt isnt im ive should could would must just about here there nobody everybody everyone ask asked well time day take am was were been being something nothing like out myself yourself".split(" "));
export const plain = (s: string) => s.replace(/\b(1:1|one[- ]on[- ]one)s?\b/gi, "oneonone").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[’']s?\b/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").toLowerCase().trim();
/** leadership, leaders, leading → lead. The same rough cut on both sides is all a search needs. */
export function stem(w: string): string {
  let s = w;
  for (const end of ["ership", "iest", "ments", "ment", "ations", "ation", "ating", "ated", "ates", "ate", "ions", "ion", "ings", "ing", "ers", "er", "ied", "ies", "ed", "es", "ly", "s", "e"]) {
    if (s.endsWith(end) && !(end === "s" && s.endsWith("ss")) && s.length - end.length >= (end.length > 1 ? 3 : 2)) { s = s.slice(0, -end.length) + (end === "ied" || end === "ies" ? "y" : ""); break; }
  }
  if (s.length > 3 && s.endsWith("e")) s = s.slice(0, -1);
  return /([bdgmnprt])\1$/.test(s) && s.length > 3 ? s.slice(0, -1) : s;
}
export const stems = (text: string) => plain(text).split(" ").filter((w) => w && !SMALL.has(w)).map(stem);

/** topics.json: a word people type → its neighbors, and (with =) the very things it should bring up. */
const topics = Object.entries(TOPICS).map(([name, near]) => { const l = near.split(" "); return { name, stems: stems(name), near: stems(l.filter((x) => x[0] !== "=").join(" ")), refs: l.filter((x) => x[0] === "=").map((x) => x.slice(1)) }; });
export const TOPIC_REFS = topics.flatMap((t) => t.refs);
/** One letter wrong, missing, extra or swapped. */
function close(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

interface Doc { ref: string; name: string; title: Set<string>; strong: Set<string>; weak: Set<string> }
/** Something more to look through, which the Library itself does not hold (the coach's talks). */
export interface More { ref: string; title: string; strong: string }
const docs = (lens: Lens, index?: Index, more: More[] = []): Doc[] => [
  ...more,
  { ref: LAWS_REF, title: LAWS.title, strong: `${LAWS.line} manager team executive` },
  ...PROGRAMS.map((p) => ({ ref: `p:${p.id}`, title: p.title, strong: p.line })),
  ...Object.entries(LISTED).map(([ref, x]) => ({ ref, title: x.by?.[lens] ?? x.t, strong: "" })),
].map(({ ref, title, strong }) => ({ ref, name: ` ${plain(title)}`, title: new Set(stems(title)), strong: new Set([...stems(strong), ...(index?.[ref]?.[0].split(" ") ?? [])]), weak: new Set(index?.[ref]?.[1].split(" ") ?? []) }));

/** ref by ref, the best first. `loose`: a whole sentence was said, so not every word has to be met; the rare ones count the most. */
export function rank(text: string, lens: Lens, index?: Index, more?: More[], loose = false): string[] {
  const typed = plain(text).split(" ").filter(Boolean), asked = typed.filter((w) => !SMALL.has(w)), told = loose ? asked.filter((w) => !TALK.has(w)) : asked, words = told.length ? told : asked.length ? asked : typed;
  if (!words.length) return [];
  const all = docs(lens, index, more), known = new Set(all.flatMap((d) => [...d.title, ...d.strong, ...d.weak]));
  const names = topics.flatMap((t) => plain(t.name).split(" "));
  const asks = words.map((w) => {
    const s = stem(w), is = new Set([s]);
    if (w.length > 2) { // still typing: "leadersh", "negot"
      for (const k of known) if (k.startsWith(w) || (s.length > 3 && k.startsWith(s))) is.add(k);
      for (const n of names) if (n.startsWith(w)) is.add(stem(n));
    }
    if (w.length > 4 && ![...is].some((k) => known.has(k))) { // a slip of the finger
      for (const n of names) if (close(w, n)) is.add(stem(n));
      for (const k of known) if (k.length > 3 && close(s, k)) is.add(k);
    }
    // a topic's neighbors, when its whole name was asked for
    const on = topics.filter((t) => t.stems.some((x) => is.has(x)) && t.stems.every((x) => x === s || is.has(x) || words.some((y) => stem(y) === x)));
    const near = new Set(on.flatMap((t) => t.near).filter((x) => !is.has(x)));
    return { is: [...is], near: [...near], refs: on.flatMap((t) => t.refs) };
  });
  const score = (d: Doc, a: (typeof asks)[number]): number => {
    const has = (x: Set<string>, l: string[]) => l.some((k) => x.has(k));
    return has(d.title, a.is) ? 12 : a.refs.includes(d.ref) ? 9 : has(d.strong, a.is) ? 7 : has(d.title, a.near) ? 5 : has(d.weak, a.is) ? 3 : has(d.strong, a.near) ? 2 : 0;
  };
  const order: Kind[] = ["program", "talk", "step", "lesson", "video"];
  // The title itself, as typed ("how are you" is all small words), comes first.
  const line = ` ${plain(text)}`, named = (d: Doc) => line.length > 3 && d.name.includes(line);
  const rated = all.map((d) => ({ ref: d.ref, each: asks.map((a) => (named(d) ? 14 : score(d, a))) })).filter((r) => r.each.some(Boolean));
  const kind = (ref: string): Kind => (ref === LAWS_REF ? "program" : /^(h:)?t:|^s:/.test(ref) ? "talk" : kindOf(ref.replace(/^h:/, "")));
  const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
  const sorted = (l: { ref: string; n: number }[]) => l.sort((a, b) => b.n - a.n || order.indexOf(kind(a.ref)) - order.indexOf(kind(b.ref))).map((r) => r.ref);
  if (loose) {
    const rare = asks.map((_, i) => Math.log(1 + all.length / (1 + rated.filter((r) => r.each[i] >= 5).length)));
    const l = rated.map((r) => ({ ref: r.ref, n: sum(r.each.map((n, i) => n * rare[i])) * (r.ref.startsWith("t:") ? 1.2 : r.ref.startsWith("h:") ? 1.3 : 1) })), top = Math.max(0, ...l.map((r) => r.n));
    return sorted(l.filter((r) => r.n >= top * 0.45 && r.n >= 8));
  }
  const whole = rated.filter((r) => r.each.every(Boolean)), some = whole.length ? whole : rated.filter((r) => r.each.some((n) => n >= 7));
  // With plenty that is about it, what only mentions it stays out.
  const about = some.filter((r) => r.each.every((n) => n >= 5)), list = about.length >= 8 ? about : some;
  return sorted(list.map((r) => ({ ref: r.ref, n: sum(r.each) + (kind(r.ref) === "program" ? 2 : 0) })));
}
export const search = (text: string, lens: Lens, index?: Index): Session[] => rank(text, lens, index).map((r) => sessionOf(r, lens)!);
