import { describe, expect, it } from "vitest";
import { inWeek, mondayOf, repsOf, weeks, type Sources } from "@/lib/reps";
import { NO_LOOP } from "@/lib/skills";

const none: Sources = { taps: [], moments: [], loop: NO_LOOP, challenges: {}, interview: null };
describe("reps", () => {
  it("a week starts on Monday", () => {
    for (let d = 20800; d < 20830; d++) expect(new Date(mondayOf(d) * 86_400_000).getUTCDay()).toBe(1);
  });
  it("counts what was done, however it went, and nothing that was only planned", () => {
    const e = { id: "raise", picks: ["year", "no"] as [string, string], at: 98 };
    const all = repsOf({
      taps: [{ day: 100, k: "no" }],
      moments: [{ ...e, due: 101, how: "mixed" }, { ...e, id: "offer", due: 102 }],
      loop: { feel: {}, moves: [{ day: 99, id: "a", text: "By Friday?", said: "did" }, { day: 100, id: "b", text: "No.", said: "no-chance" }] },
      challenges: { x: { committedAt: 1, outcome: "not-yet", outcomeAt: 100 * 86_400_000 } },
      interview: { due: 110, done: [], said: {}, past: [97] },
    });
    expect(all.map((r) => [r.day, r.what])).toEqual([[101, "Ask for a raise"], [100, "Said no"], [99, "By Friday?"], [97, "Did an interview"]]);
    expect(all.filter((r) => r.tap !== undefined)).toHaveLength(1);
  });
  it("the last eight weeks, this one last", () => {
    const today = 20820, reps = repsOf({ ...none, taps: [{ day: today, k: "no" }, { day: mondayOf(today) - 1, k: "no" }] });
    expect(weeks(reps, today).map((w) => w.n)).toEqual([0, 0, 0, 0, 0, 0, 1, 1]);
    expect(inWeek(reps, mondayOf(today))).toBe(1);
  });
});
