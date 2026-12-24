import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadFramework, loadJourneyPacks, loadPath } from "../../lib/content/load";
import { isJourney, JOURNEY_LESSONS, JOURNEYS, journeyOf, journeyPackId, nextIn } from "../../lib/journeys";
import { evidenceSince, itemScore, type Records } from "../../lib/presence";

const packs = loadJourneyPacks();
const none: Records = { lessons: {}, challenges: {}, checks: {}, watched: [], used: {}, toons: {} };

describe("the journeys", () => {
  it("every lesson is in one, exists, has its picture, and builds real skills", () => {
    const items = new Set(loadFramework().items.map((i) => i.id));
    expect(packs).toHaveLength(36);
    expect(new Set(JOURNEYS.journeys.flatMap((j) => j.lessons.map(journeyPackId)))).toEqual(new Set(JOURNEY_LESSONS));
    for (const j of JOURNEYS.journeys) {
      expect(new Set(j.lessons).size).toBe(j.lessons.length);
      expect(existsSync(`public/art/scene-${j.cover}.webp`)).toBe(true);
    }
    for (const p of packs) {
      expect(isJourney(p.itemId)).toBe(true);
      expect(existsSync(`public/art/scene-${p.itemId}.webp`), p.itemId).toBe(true);
      expect(JOURNEYS.builds[p.itemId].length).toBeGreaterThan(0);
      for (const b of JOURNEYS.builds[p.itemId]) expect(items.has(b), `${p.itemId} builds ${b}`).toBe(true);
    }
    expect(loadPath("US").some((p) => isJourney(p.itemId))).toBe(false);
  });
  it("teaches none of the claims the research could not stand behind", () => {
    const all = JSON.stringify(packs).toLowerCase();
    // said once, to answer it
    expect(all.split("women don’t ask")).toHaveLength(2);
    expect(all).toContain('["women don’t ask","they ask. they need the second question"]');
    for (const x of ["power pose", "100% of the", "just be confident", "research on east asian"]) expect(all).not.toContain(x);
  });
  it("the right answer is not given away by its length or its place", () => {
    const qs = packs.flatMap((p) => p.quiz);
    const longest = qs.filter((q) => q.options.every((o, i) => i === q.answerIndex || o.length < q.options[q.answerIndex].length)).length;
    expect(longest / qs.length).toBeLessThan(0.5);
    for (const i of [0, 1, 2]) expect(qs.filter((q) => q.answerIndex === i).length / qs.length).toBeGreaterThan(0.15);
  });
  it("goes on to the next unfinished lesson, round the end, on the road you added", () => {
    const j = JOURNEYS.journeys[0];
    expect(nextIn(j, () => false)).toBe(j.lessons[0]);
    expect(nextIn(j, () => false, j.lessons.at(-1))).toBe(j.lessons[0]);
    expect(nextIn(j, () => true)).toBeNull();
    expect(journeyOf("H2", ["grew"])?.id).toBe("grew");
    expect(journeyOf("H2", [])?.id).toBe("moved");
  });
  it("moves the skills it builds a little, and never far alone", () => {
    const one = evidenceSince({ ...none, lessons: { "US-L2-M1": { completedAt: 5, quizRight: 3, quizTotal: 3 } } }, 0);
    for (const b of JOURNEYS.builds.M1) expect(itemScore(one[b])).toBeCloseTo(0.1);
    const all = evidenceSince({ ...none, lessons: Object.fromEntries(JOURNEY_LESSONS.map((id) => [id, { completedAt: 5 }])) }, 0);
    for (const [id, e] of Object.entries(all)) if (!isJourney(id)) expect(itemScore(e)).toBeLessThanOrEqual(0.2);
    expect(Object.keys(evidenceSince({ ...none, lessons: { "US-L2-M1": { completedAt: 5 } } }, 9))).toEqual([]);
  });
  it("asks nobody who they are: no question, no key but the one tapped", () => {
    const src = ["JourneyCards", "JourneyView"].map((f) => readFileSync(`components/journey/${f}.tsx`, "utf8")).join("");
    expect(src).not.toMatch(/<input|<textarea|gender|visa/i);
  });
  it("says which story is true, and only that one", () => {
    const real = loadJourneyPacks().filter((p) => !p.story.composite);
    expect(real.map((p) => p.itemId)).toEqual(["W8"]);
    expect(real[0].story.title).toBe("Two and a half hours");
  });
});
