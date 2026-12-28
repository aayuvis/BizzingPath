import { describe, expect, it } from "vitest";
import { daysOf, finish, fresh, lookAt, nextStep, nudge, phaseOf, PLAN, saidIt } from "@/lib/interview";

describe("the interview plan", () => {
  it("everything but the day itself is done the night before, in order, however few days are left", () => {
    for (let n = 1; n < 9; n++) {
      const d = daysOf(100 + n, 100) as number[];
      expect(d[4]).toBe(100 + n);
      expect(d[0]).toBe(100);
      expect(Math.max(...d.slice(0, 4))).toBeLessThan(100 + n);
      expect([...d].sort((a, b) => a - b)).toEqual(d);
    }
    expect(daysOf(100, 100)).toEqual([100, 100, 100, 100, 100]);
  });
  it("prep, then how it went, then the silence, asked again", () => {
    let p = finish(fresh(100), "ad");
    expect(nextStep(p)).toBe("stories");
    expect([phaseOf(p, 100), phaseOf(p, 101)]).toEqual(["prep", "how"]);
    p = { ...p, how: "well" };
    expect(phaseOf(p, 101)).toBe("thanks");
    p = { ...p, hear: 108 };
    expect([phaseOf(p, 107), phaseOf(p, 108)]).toEqual(["wait", "heard"]);
    expect(phaseOf(nudge(p, 108), 109)).toBe("wait");
  });
  it("keeps the first time and the last", () => expect(saidIt(saidIt(fresh(null), "about", 160), "about", 80).said.about).toEqual({ first: 160, last: 80, n: 2 }));
  it("its own examples pass its own checks; a story full of “we” with no number does not", () => {
    for (const s of PLAN.stories.list) expect(lookAt(s.eg).filter((x) => !x.ok), s.id).toEqual([]);
    expect(lookAt(["We had a project.", "", "We worked hard and we did our best.", "It went well."]).filter((x) => !x.ok)).toHaveLength(2);
  });
});
