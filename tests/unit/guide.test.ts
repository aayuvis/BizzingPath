import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DRESS } from "@/lib/dress/data";
import { extraOf, Guide, GUIDE, judge, MAN, outfits, shopping, SLOTS, swap, wear, worn } from "@/lib/dress/guide";

describe.each(["men", "women"] as const)("The styling guide: %s", (who) => {
  const g = GUIDE[who];
  it("has a photograph of every piece, and at least four to a slot", () => {
    expect(g.pieces.filter((p) => !existsSync(`public/dress/wear/${who}-${p.id}.webp`))).toEqual([]);
    expect(g.extras.filter((x) => !existsSync(`public/dress/wear/${who}-${x.id}.webp`) || !existsSync(`public/dress/fit/${who}-x-${x.id}.webp`))).toEqual([]);
    expect(existsSync(`public/dress/fit-${who}.webp`)).toBe(true);
    expect(g.lookbook.filter((l) => !existsSync(`public/dress/look/${l.id}.webp`))).toEqual([]);
    for (const s of SLOTS) expect(g.pieces.filter((p) => p.slot === s).length).toBeGreaterThanOrEqual(4);
  });
  it("has the model in every upper and lower half", () => {
    const id = (s: string) => g.pieces.filter((p) => p.slot === s).map((p) => p.id);
    const need = [...["none", ...id("layer")].flatMap((l) => id("top").map((t) => `up-${l}-${t}`)), ...[...id("bottom"), ...(who === "women" ? ["legs"] : [])].flatMap((b) => id("shoes").map((x) => `low-${b}-${x}`))];
    expect(need.filter((k) => !existsSync(`public/dress/fit/${who}-${k}.webp`))).toEqual([]);
  });
  it("dresses you for every occasion, more than one way", () => { for (const o of DRESS.occasions) expect(outfits(who).filter((x) => judge(x).for.includes(o.id)).length, o.name).toBeGreaterThan(1); });
  it("uses every piece in something that works", () => { const all = outfits(who); for (const p of g.pieces) expect(all.some((o) => o[p.slot]?.id === p.id), p.name).toBe(true); });
  it("has fifteen ready-made looks: all different, all work, one print at most, and every new one is in the shop", () => {
    const looks = g.styles.flatMap((s) => s.looks);
    expect(new Set(looks.map((l) => [...l].sort().join())).size).toBe(15);
    for (const ids of looks) {
      const o = wear(who, ids), x = extraOf(who, ids);
      expect(worn(o).length + (x ? 1 : 0), ids.join()).toBe(ids.length); // every id is known, and one to a place
      expect(o.shoes && (o.bottom || o.top?.whole), ids.join()).toBeTruthy();
      expect(judge(o).ok, ids.join()).toBe(true);
      expect([...worn(o), ...(x ? [x] : [])].filter((p) => p.print).length, ids.join()).toBeLessThanOrEqual(1);
    }
  });
  it("shuffles only through outfits with one strong color", () => { for (const o of outfits(who)) expect(new Set(worn(o).flatMap((p) => p.hue ?? [])).size).toBeLessThan(2); });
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
it("two prints, or three strong colors, are told apart from two different days", () => {
  expect(judge(wear("women", ["tweed-jacket", "striped-knit", "black-trousers", "flats"])).why).toBe("print");
  expect(judge(wear("women", ["cobalt-blazer", "coral-blouse", "pleated-skirt", "flats"])).why).toBe("color");
  expect(judge(wear("women", ["cobalt-blazer", "coral-blouse", "black-trousers", "flats"])).ok).toBe(true);
  expect(judge(wear("women", ["black-blazer", "ivory-blouse", "jeans", "red-pumps"])).ok).toBe(true);
  expect(judge(wear("women", ["suit-jacket", "ivory-blouse", "jeans", "flats"])).why).toBe("day");
});
it("is about the clothes, never the body or where somebody is from", () => expect(JSON.stringify(GUIDE)).not.toMatch(/\b(wrong|ugly|fat|slim|thin|flatter\w*|figure|your age|body type|foreign)\b/i));
