import { statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ASK_AFTER_MS, dueLine } from "@/lib/lesson/state";
import asks from "../../tools/watch/asks.json";
import { film, films } from "@/lib/films";

describe("what would you say?", () => {
  const all = Object.entries(asks);
  it("every Crossed Wires film asks, and its file carries the same words", () => {
    expect(films().filter((f) => f.chapter === "Crossed Wires" && !(f.id in asks))).toEqual([]);
    for (const [id, a] of all) {
      const f = film(id);
      expect(f.ask).toMatchObject({ q: a.q, opts: a.opts, ans: a.ans });
      expect(a.opts).toHaveLength(3);
      // it stops in the gap before the answer, after the last word of the line before
      expect(f.ask!.s).toBeGreaterThan(f.beats[a.beat - 1].s + f.beats[a.beat - 1].d);
      expect(f.ask!.s).toBeLessThan(f.beats[a.beat].s);
    }
  });
  it("the best line has no favourite place, and nobody is told they are wrong", () => {
    for (const k of [0, 1, 2]) expect(all.filter(([, a]) => a.ans === k).length).toBeGreaterThan(5);
    expect(all.filter(([, a]) => a.opts.some(([, read]) => /\byou(’re| are) wrong\b|incorrect/i.test(read)))).toEqual([]);
  });
});

describe("did you use it?", () => {
  const now = 1e12, ago = (d: number) => now - d * 86_400_000;
  it("waits two days, takes the latest film, and asks twice at most", () => {
    expect(dueLine({ a: { at: now - ASK_AFTER_MS + 1 } }, now)).toBeNull();
    expect(dueLine({ a: { at: ago(9) }, b: { at: ago(3) } }, now)).toBe("b");
    expect(dueLine({ a: { at: ago(3), said: "not-yet", asked: 1 } }, now)).toBe("a");
    expect(dueLine({ a: { at: ago(3), said: "not-yet", asked: 2 }, b: { at: ago(9), said: "used", asked: 1 }, c: { at: ago(9), said: "no", asked: 1 } }, now)).toBeNull();
  });
});


it("every Crossed Wires film has a clip to share, small enough to send", () => {
  for (const f of films().filter((x) => x.chapter === "Crossed Wires")) {
    expect(f.clip, f.id).toBe(true);
    expect(statSync(`public/watch/clip/${f.id}.mp4`).size).toBeLessThan(5_000_000);
  }
});
