/** The styling guide: sixteen pieces each, what goes with what, how it fits (data/dress/guide.json; photographs: tools/art/style.py). */
import raw from "@/data/dress/guide.json";
import { z } from "zod";

export const SLOTS = ["layer", "top", "bottom", "shoes"] as const;
export type Slot = (typeof SLOTS)[number];
/** min and max: the levels a piece can go to, 1 relaxed to 4 formal. with: a suit jacket needs its trousers. whole: a dress, no bottom needed. */
const Piece = z.object({ id: z.string(), slot: z.enum(SLOTS), name: z.string(), min: z.number().int().min(1), max: z.number().int().max(4), with: z.string().optional(), whole: z.boolean().optional() });
const Side = z.object({
  pieces: z.array(Piece).length(16),
  start: z.array(z.string()),
  week: z.array(z.tuple([z.string(), z.string(), z.array(z.string())])).length(5),
  /** x, y: where on the photograph, in percent. */
  fit: z.array(z.object({ name: z.string(), x: z.number().min(5).max(95), y: z.number().min(5).max(98), right: z.string(), off: z.string(), tailor: z.boolean() })),
  details: z.array(z.tuple([z.string(), z.string()])),
});
export const Guide = z.object({
  levels: z.array(z.object({ at: z.number(), name: z.string(), for: z.array(z.string()) })).length(4),
  men: Side, women: Side,
  colors: z.array(z.object({ name: z.string(), hex: z.array(z.string()).length(3), say: z.string() })),
});
export type Piece = z.infer<typeof Piece>;
export type Who = "men" | "women";
export const GUIDE = raw as unknown as z.infer<typeof Guide>;
/** Which picture of each occasion in Dress Sharp is the man; the other one is the woman. */
export const MAN: Record<string, "a" | "b"> = { first: "a", interview: "b", client: "a", board: "b", dinner: "a", conference: "b", video: "a", friday: "b" };

/** What is on: one piece per slot. No layer is allowed; a dress leaves the bottom out. */
export type Outfit = Partial<Record<Slot, Piece>>;
export const wear = (who: Who, ids: string[]): Outfit => Object.fromEntries(ids.map((id) => { const p = GUIDE[who].pieces.find((x) => x.id === id)!; return [p.slot, p]; }));
export const worn = (o: Outfit): Piece[] => SLOTS.flatMap((s) => (o[s] && !(s === "bottom" && o.top?.whole) ? [o[s]] : []));

export interface Verdict { ok: boolean; /** occasions it works for */ for: string[]; name?: string; /** the two that pull apart: [sharper, softer] */ apart?: [Piece, Piece] }
/** An outfit works when one level suits every piece. Without a layer it goes up to Everyday. */
export function judge(o: Outfit): Verdict {
  const on = worn(o);
  const mate = on.find((p) => p.with && !on.some((q) => q.id === p.with));
  if (mate) return { ok: false, for: [], apart: [mate, o.top?.whole ? o.top : (o.bottom ?? mate)] };
  const sharp = on.reduce((a, b) => (b.min > a.min ? b : a)), soft = on.reduce((a, b) => (b.max < a.max ? b : a));
  const top = Math.min(soft.max, o.layer ? 4 : 2);
  if (sharp.min > top) return { ok: false, for: [], apart: [sharp, sharp.min > soft.max ? soft : sharp] };
  const levels = GUIDE.levels.filter((l) => l.at >= sharp.min && l.at <= top);
  return { ok: true, for: levels.flatMap((l) => l.for), name: levels.at(-1)!.name };
}
/** The one change that makes it work, if one is enough. Shoes first: they are the easiest to change. */
export function swap(who: Who, o: Outfit): Piece | undefined {
  for (const s of ["shoes", "layer", "bottom", "top"] as const) for (const p of GUIDE[who].pieces) if (p.slot === s && !p.whole && p.id !== o[s]?.id && judge({ ...o, [s]: p }).ok) return p;
}
/** Every outfit the sixteen pieces can make that works. */
export function outfits(who: Who): Outfit[] {
  const of = (s: Slot) => GUIDE[who].pieces.filter((p) => p.slot === s);
  const out: Outfit[] = [];
  for (const layer of [undefined, ...of("layer")]) for (const top of of("top")) for (const bottom of top.whole ? [undefined] : of("bottom")) for (const shoes of of("shoes")) { const o = { layer, top, bottom, shoes }; if (judge(o).ok) out.push(o); }
  return out;
}
/** The pieces of the week, the most worn first: the shopping list. */
export function shopping(who: Who): [Piece, number][] {
  const days = GUIDE[who].week.flatMap((d) => d[2]);
  return GUIDE[who].pieces.map((p): [Piece, number] => [p, days.filter((d) => d === p.id).length]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
}
