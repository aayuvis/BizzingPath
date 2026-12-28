import { describe, expect, it } from "vitest";
import { daysOf, finish, fresh, lookAt, nextStep, nudge, phaseOf, PLAN, saidIt, went } from "@/lib/interview";

describe("the interview plan", () => {
  it("everything but the day itself falls before it, in order, however few days are left; what was missed is spread again", () => {
    for (let n = 1; n < 9; n++) {
      const d = Object.values(daysOf({ due: 100 + n, done: [] }, 100));
      expect(d).toHaveLength(5);
      expect([d[0], d[4]]).toEqual([100, 100 + n]);
      expect(Math.max(...d.slice(0, 4))).toBeLessThan(100 + n);
      expect([...d].sort((a, b) => a - b)).toEqual(d);
    }
    expect(new Set(Object.values(daysOf({ due: 100, done: [] }, 100)))).toEqual(new Set([100]));
    expect(daysOf({ due: 104, done: ["ad"] }, 103)).toEqual({ stories: 103, aloud: 103, push: 103, day: 104 });
    expect(daysOf({ due: null, done: [] }, 100)).toEqual({});
  });
  it("prep, then how it went, then the silence, asked again", () => {
    let p = finish(fresh(100), "ad");
    expect(nextStep(p)).toBe("stories");
    expect([phaseOf(p, 100), phaseOf(p, 101)]).toEqual(["prep", "how"]);
    p = went(p, "mixed", 101);
    expect(p.past).toEqual([100]); // it counts, however it went
    expect(fresh(120, p).past).toEqual([100]);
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
