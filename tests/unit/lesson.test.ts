import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPath } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";
import { rolesOf } from "../../lib/daily";
import { afterFirst, sentencesOf, shapeOf, wordsOf } from "../../lib/lesson/shape";
import { blocked, buildSteps, movedStep } from "../../lib/lesson/steps";

const all = LENSES.flatMap((l) => loadPath(l));
const flat = (s: string) => s.replace(/\s+/g, " ").trim();

describe("the inside of a lesson", () => {
  it("laying a card out never changes, drops or reorders a word", () => {
    for (const p of all) for (const c of p.cards) expect(wordsOf(shapeOf(c.body)), c.id).toBe(flat(c.body.join(" ")));
  });
  it("numbered rules become steps, a whole spoken line a bubble, and quotes are never cut", () => {
    const five = shapeOf(all.find((p) => p.id === "IN-L3-3.5")!.cards[0].body);
    expect(five.find((x) => x.kind === "steps")).toMatchObject({ marks: ["(1)", "(2)", "(3)", "(4)", "(5)"] });
    expect(sentencesOf("Say this. “That’s on me. Here’s what we’re changing.” Then stop.")).toEqual(["Say this.", "“That’s on me. Here’s what we’re changing.”", "Then stop."]);
    expect(all.flatMap((p) => p.cards).filter((c) => shapeOf(c.body).some((x) => x.kind === "say")).length).toBeGreaterThan(100);
  });
  it("has something to do at least every third screen before the questions, and never by a favourite side", () => {
    for (const p of all.filter((x) => x.beforeAfter.length > 1)) {
      let run = 0;
      for (const s of buildSteps(p)) {
        if (s.kind === "quiz") break;
        run = s.kind === "card" ? run + 1 : 0;
        expect(run, p.id).toBeLessThanOrEqual(3);
      }
      expect(buildSteps(p).filter((s) => s.kind === "beforeAfter")).toHaveLength(p.beforeAfter.length);
    }
    const first = all.flatMap((p) => p.beforeAfter).map((b) => afterFirst(b.before));
    expect(first.filter(Boolean).length / first.length).toBeGreaterThan(0.42);
    expect(first.filter(Boolean).length / first.length).toBeLessThan(0.58);
  });
  it("a place saved in the old order is found again", () => {
    const p = all.find((x) => x.id === "IN-L0-0.3")!; // hook, 7 cards, compare, phrases, pairs, story, questions
    const at = (old: number) => buildSteps(p)[movedStep(p, old)];
    expect(at(0)).toEqual({ kind: "hook" });
    expect(at(3)).toEqual({ kind: "card", i: 2 });
    expect(at(8)).toEqual({ kind: "compare" });
    expect(at(11)).toEqual({ kind: "story" });
    expect(at(13)).toEqual({ kind: "quiz", i: 1 });
    expect(at(99)).toEqual({ kind: "hook" });
  });
  it("a pick waits for a choice", () => {
    const p = all[0];
    expect(blocked({ kind: "beforeAfter", i: 0 }, p, {})).toBe(true);
    expect(blocked({ kind: "beforeAfter", i: 0 }, p, { pair0: 0 })).toBe(false);
  });
  it("every lesson on a path has its scene, and most role-plays have someone to answer", () => {
    for (const p of all) expect(existsSync(`public/art/scene-${p.itemId}.webp`), p.itemId).toBe(true);
    expect(all.filter((p) => rolesOf(p).length).length / all.length).toBeGreaterThan(0.6);
  });
});
