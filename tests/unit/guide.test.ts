import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LENSES } from "@/lib/content/schemas";
import { at, GUIDE, inDanger, reply, SITUATIONS, thing } from "@/lib/coach/guide";
import { readNet } from "@/lib/coach/net";
import { GROUPS, MOMENTS } from "@/lib/coach/moments";
import { searchIndex } from "@/lib/search-index";

const net = readNet(JSON.parse(readFileSync("public/ask/net.json", "utf8")), Uint8Array.from(readFileSync("public/ask/net.bin")).buffer);
const index = searchIndex(), ASKS = JSON.parse(readFileSync("tests/unit/coach-asks.json", "utf8")) as Record<string, string>;

describe("the coach's first question", () => {
  it("every answer leads somewhere that exists, for every country, and says nothing twice", () => {
    for (const n of GUIDE.needs) {
      expect(new Set(n.opts.map((o) => o.id)).size).toBe(6);
      for (const o of n.opts) if ("refs" in o) {
        expect(new Set(o.refs).size).toBe(o.refs.length);
        for (const r of o.refs) for (const l of LENSES) expect(thing(r, l)?.href, `${n.id}/${o.id} ${r}`).toBeTruthy();
      }
    }
    for (const s of SITUATIONS) for (const r of s.refs) for (const l of LENSES) expect(thing(r, l)?.href, `${s.at} ${r}`).toBeTruthy();
    expect(new Set(SITUATIONS.map((s) => s.pill)).size).toBe(SITUATIONS.length);
  });
  it("all the talks can still be reached by tapping", () => {
    expect(GUIDE.needs[0].opts.map((o) => "group" in o && o.group).sort()).toEqual([...GROUPS].sort());
    for (const m of MOMENTS) expect(GROUPS, m.id).toContain(m.group);
  });
  it("an address is a place, and a broken one is the first question", () => {
    expect(at("#grow/money").opt?.label).toBe("I want more money");
    expect(at("#grow").opt).toBeUndefined();
    for (const a of ["#nope/money", "#more", "#more/nope"]) expect(at(a), a).toEqual({ need: undefined, opt: undefined });
    expect(at("#more/no").opt?.label).toBe("I have too much on my plate");
  });
});

describe("saying it in your own words", () => {
  const ref = (q: string) => reply(q, "IN", net, index).list[0]?.ref ?? "";
  it("the right thing is on the screen for everything people really type, and first nine times in ten", () => {
    const all = Object.entries(ASKS);
    for (const [q, want] of all) { const r = reply(q, "IN", net, index), seen = [...r.list.map((x) => x.ref), ...r.near.flatMap((s) => s.refs)]; expect(seen.some((x) => want.split("|").includes(x)), `${q}: ${seen}`).toBe(true); }
    expect(all.filter(([q, want]) => want.split("|").includes(ref(q))).length / all.length).toBeGreaterThan(0.9);
  });
  it("gives a few, never a list; and nothing for nonsense", () => {
    for (const q of Object.keys(ASKS)) { const r = reply(q, "US", net, index); expect(r.list.length, q).toBeLessThanOrEqual(5); expect(r.near.length, q).toBeLessThanOrEqual(5); }
    expect(reply("zzzz qqqq", "US", net, index)).toEqual({ is: undefined, near: [], list: [] });
  });
  it("still finds the main things when neither file can be had", () => {
    for (const [q, want] of [["raise", "t:raise"], ["job interview", "t:interview"]]) expect(reply(q, "US").list.map((x) => x.ref), q).toContain(want);
  });
  it("knows when it isn't about work", () => {
    expect(inDanger("I want to kill myself")).toBe(true);
    for (const q of Object.keys(ASKS)) expect(inDanger(q), q).toBe(false);
  });
});
