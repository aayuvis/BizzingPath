import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DRESS } from "@/lib/dress/data";
import { Guide, GUIDE, judge, MAN, outfits, shopping, SLOTS, swap, wear } from "@/lib/dress/guide";

describe.each(["men", "women"] as const)("The styling guide: %s", (who) => {
  const g = GUIDE[who];
  it("has a photograph of every piece, and four pieces to a slot", () => {
    expect(g.pieces.filter((p) => !existsSync(`public/dress/wear/${who}-${p.id}.webp`))).toEqual([]);
    expect(existsSync(`public/dress/fit-${who}.webp`)).toBe(true);
    for (const s of SLOTS) expect(g.pieces.filter((p) => p.slot === s)).toHaveLength(4);
  });
  it("has the model in every upper and lower half", () => {
    const id = (s: string) => g.pieces.filter((p) => p.slot === s).map((p) => p.id);
    const need = [...["none", ...id("layer")].flatMap((l) => id("top").map((t) => `up-${l}-${t}`)), ...[...id("bottom"), ...(who === "women" ? ["legs"] : [])].flatMap((b) => id("shoes").map((x) => `low-${b}-${x}`))];
    expect(need.filter((k) => !existsSync(`public/dress/fit/${who}-${k}.webp`))).toEqual([]);
  });
  it("dresses you for every occasion, more than one way", () => { for (const o of DRESS.occasions) expect(outfits(who).filter((x) => judge(x).for.includes(o.id)).length, o.name).toBeGreaterThan(1); });
  it("uses every piece in something that works", () => { const all = outfits(who); for (const p of g.pieces) expect(all.some((o) => o[p.slot]?.id === p.id), p.name).toBe(true); });
  it("plans five days that work, for the day they are for", () => {
    const need = ["conference", "client", "first", "dinner", "friday"];
    g.week.forEach(([day, , ids], i) => expect(judge(wear(who, ids)).for, day).toContain(need[i]));
    expect(judge(wear(who, g.start)).ok).toBe(true);
    expect(shopping(who).length).toBeLessThanOrEqual(8);
  });
  it("never leaves an outfit that does not work without a reason, and its one change always works", () => {
    const of = (s: (typeof SLOTS)[number]) => g.pieces.filter((p) => p.slot === s);
    for (const layer of [undefined, ...of("layer")]) for (const top of of("top")) for (const bottom of of("bottom")) for (const shoes of of("shoes")) {
      const o = { layer, top, bottom, shoes }, v = judge(o);
      if (v.ok) { expect(v.for.length).toBeGreaterThan(0); continue; }
      expect(v.apart).toHaveLength(2);
      const fix = swap(who, o);
      if (fix) expect(judge({ ...o, [fix.slot]: fix }).ok).toBe(true);
    }
  });
});
it("holds its shape, and knows who is in each picture", () => { expect(() => Guide.parse(GUIDE)).not.toThrow(); expect(Object.keys(MAN).sort()).toEqual(DRESS.occasions.map((o) => o.id).sort()); });
it("a T-shirt does not go to the board, and a suit jacket needs its trousers", () => {
  expect(judge(wear("men", ["tee", "suit-trousers", "oxfords"])).ok).toBe(false);
  expect(judge(wear("men", ["suit-jacket", "white-shirt", "jeans", "oxfords"])).ok).toBe(false);
  expect(judge(wear("men", ["suit-jacket", "white-shirt", "suit-trousers", "oxfords"])).for).toContain("board");
});
it("is about the clothes, never the body or where somebody is from", () => expect(JSON.stringify(GUIDE)).not.toMatch(/\b(wrong|ugly|fat|slim|thin|flatter\w*|figure|your age|body type|foreign)\b/i));
