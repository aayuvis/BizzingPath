/** The tools the lessons send you to (data/tools/tools.json). Rules and lists, no AI: nothing you type leaves the page's own device. Pure. */
import { z } from "zod";
import DATA from "../data/tools/tools.json";

const s = z.string().min(1);
export const Tool = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    title: s,
    line: s,
    group: z.enum(["Decode", "Write", "You", "Career", "Lead", "Hard days"]),
    /** the lessons it belongs to, the one it was made for first */
    items: z.array(z.string()).min(1),
    /** say → means → next: the decoders */
    entries: z.array(z.object({ say: s, means: s, next: s })).min(3).optional(),
    /** the heading when the entries are a worked example under the fields */
    example: s.optional(),
    /** the middle line is something to copy */
    copy: z.boolean().optional(),
    steps: z.array(z.object({ do: s, words: s.optional() })).min(3).optional(),
    fields: z.array(z.object({ label: s, eg: s })).min(3).optional(),
    /** the heading over what the fields make */
    out: z.string().optional(),
    log: z.object({ ask: s, eg: s }).optional(),
    calc: z.array(z.object({ id: s, label: s, start: z.number().optional() })).optional(),
    checks: z.array(z.object({ find: s, kind: z.enum(["smaller", "longer", "colder"]), instead: s })).optional(),
    /** a week, sorted by hand into three piles; `sort` and `hour` are the cards of its lesson that ask for it */
    piles: z.object({
      sort: z.number().int(), hour: z.number().int(), ask: s, eg: s, start: z.array(s).min(8),
      names: z.array(z.object({ title: s, button: s })).length(3),
      verdicts: z.array(s).length(4),
    }).optional(),
    note: z.string().optional(),
    /** hard days: what is typed is never kept, not even here */
    private: z.boolean().optional(),
  })
  .refine((t) => t.entries || t.steps || t.fields || t.log || t.calc || t.checks || t.piles, { message: "an empty tool" });
export type Tool = z.infer<typeof Tool>;

export const TOOLS = DATA as Tool[];
export const GROUPS = Tool.shape.group.options;
/** The ones worth having without a lesson: what the Tools page shows. Each of the others is inside the lessons in its `items` (the owner, 26 Dec 2026). */
export const SHOWN = ["decoder", "feedback", "rewrite", "one-on-one", "brag", "comp", "negotiate", "first-warning", "incident", "ten-days"].map((id) => TOOLS.find((t) => t.id === id)!);
export const toolById = (id: string) => TOOLS.find((t) => t.id === id);

/** The tools for a lesson: the one made for it first. */
export const toolsFor = (item: string): Tool[] =>
  TOOLS.filter((t) => t.items.includes(item)).sort((a, b) => a.items.indexOf(item) - b.items.indexOf(item));

/** Which line the finished piles get: the tallest pile, or 3 when none is. */
export function pileVerdict(items: { p?: number }[]): number {
  const n = [0, 1, 2].map((p) => items.filter((x) => x.p === p).length);
  const top = Math.max(...n);
  return n.filter((x) => x === top).length > 1 ? 3 : n.indexOf(top);
}
export const hourLine = (p: { from?: string; to?: string }) => (p.from && p.to ? `One hour a week: from “${p.from}” to “${p.to}”.` : null);
/** The sorter a lesson card asks for, if it does. */
export const pilesAt = (item: string, card: number) => TOOLS.find((t) => t.items[0] === item && t.piles && (t.piles.sort === card || t.piles.hour === card));

/** What the fields make, as text to paste anywhere. Empty lines are left out. */
export const assemble = (t: Tool, typed: string[]) =>
  [t.out ?? t.title, ...(t.fields ?? []).flatMap((f, i) => (typed[i]?.trim() ? [`${f.label}:\n${typed[i].trim()}`] : []))].join("\n\n");

export interface Comp { year: number; first: number; parts: { label: string; value: number }[] }
/** What an offer is worth in a normal year, and in the first one. */
export function compOf(v: Record<string, number>): Comp {
  const n = (k: string) => (Number.isFinite(v[k]) ? v[k] : 0);
  const parts = [
    { label: "Base pay", value: n("base") },
    { label: "Bonus, if it pays like last year", value: (n("base") * n("bonus") * n("paid")) / 10000 },
    { label: "Stock, a year", value: n("years") > 0 ? n("equity") / n("years") : 0 },
    { label: "Retirement match", value: n("match") },
    { label: "Health insurance", value: -n("health") },
  ].map((p) => ({ ...p, value: Math.round(p.value) }));
  const year = parts.reduce((a, p) => a + p.value, 0);
  return { year, first: year + n("sign"), parts };
}

export interface Hit { at: number; end: number; check: NonNullable<Tool["checks"]>[number] }
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/’/g, "[’']");
/** Every place a word on the list appears; the longest phrase wins where two overlap. */
export function findWords(text: string, checks: NonNullable<Tool["checks"]>): Hit[] {
  const all = checks.flatMap((check) =>
    [...text.matchAll(new RegExp(`(?<![\\p{L}’'])${esc(check.find)}(?![\\p{L}’'])`, "giu"))].map((m) => ({ at: m.index, end: m.index + m[0].length, check })),
  );
  all.sort((a, b) => a.at - b.at || b.end - a.end);
  return all.filter((h, i) => !all.slice(0, i).some((x) => x.at <= h.at && x.end > h.at));
}
export const wordCount = (text: string) => (text.match(/[\p{L}\p{N}’'$%.,-]*[\p{L}\p{N}]+[\p{L}\p{N}’'%-]*/gu) ?? []).length;
