import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPath } from "@/lib/content/load";
import { forSkill, PROGRAMS, sessionOf, SHELVES, SHORTS } from "@/lib/library";
import { ALL_ITEMS, AXES } from "@/lib/onboarding/config";
import { evidenceSince, itemScore, type Records } from "@/lib/presence";
import { missed, nextTen, SKILLS, withLesson, withVideo } from "@/lib/score";

const none: Records = { lessons: {}, challenges: {}, checks: {}, watched: [], used: {}, toons: {} };

describe("a score nobody can tap up", () => {
  it("only finishing, right answers and videos seen count; saying so does not", () => {
    expect(itemScore({ learned: true, quiz: 0, applied: false, proved: false })).toBe(0.5);
    expect(itemScore({ learned: true, quiz: 0, applied: true, proved: true, used: true })).toBe(0.5);
    expect(itemScore({ learned: true, quiz: 1, applied: false, proved: false })).toBe(1);
    expect(itemScore({ learned: false, quiz: 0, applied: true, proved: true, used: true })).toBe(0);
  });
  it("the score card and the skill page save nothing", () => {
    for (const f of ["ScoreCard", "SkillView", "Ring"]) expect(readFileSync(`components/score/${f}.tsx`, "utf8")).not.toMatch(/\bsave[A-Z]|<input/);
  });
  it("what a lesson would add is what finishing it with every question right adds", () => {
    expect(evidenceSince(withLesson(none, "1.5", 9), 5)["1.5"]).toMatchObject({ learned: true, quiz: 1 });
    expect(evidenceSince(withVideo(none, "answer-first", 9), 5)["1.1"].seen).toBe(1);
    expect(none.lessons).toEqual({});
  });
  it("goes for the next round number", () => expect([54, 60, 99, 100].map(nextTen)).toEqual([60, 70, 100, null]));
});

describe("a skill, and how to raise it", () => {
  it("has its words, and no more than the house allows", () => {
    expect(Object.keys(SKILLS).sort()).toEqual(AXES.map((a) => a.id).sort());
    expect(readFileSync("data/skills.json", "utf8")).not.toMatch(/visa|\blaw \d|—|streak|wrong/i);
  });
  it("its shelf has every lesson of its own, in their order, and what is done goes last", () => {
    for (const a of AXES) {
      const refs = forSkill(a.id, ALL_ITEMS, ALL_ITEMS, () => false);
      for (const i of a.items) expect(refs, a.id).toContain(i);
      expect(new Set(refs).size).toBe(refs.length);
      for (const r of refs) expect(sessionOf(r, "US"), r).not.toBeNull();
      expect(refs.some((r) => r.startsWith("v:")), a.id).toBe(true);
    }
    expect(forSkill("voice", ["1.5"], ALL_ITEMS, () => false)[0]).toBe("1.5");
    expect(forSkill("voice", ["1.5"], ALL_ITEMS, (r) => r === "1.5").at(-1)).toBe("1.5");
  });
  it("shows what they missed, with the answer that works, from the cards and the lessons", () => {
    const path = loadPath("US"), p = path.find((x) => x.itemId === "1.4")!, [a, b, c] = p.quiz;
    const answers = { [`quiz:${a.id}`]: [100, 0], [`quiz:${b.id}`]: [101, 1] } as Record<string, [number, 0 | 1]>;
    const lessons = { [p.id]: { step: 1, steps: 9, answers: { [b.id]: (b.answerIndex + 1) % 3, [c.id]: (c.answerIndex + 1) % 3 } } };
    const m = missed("voice", path, answers, lessons);
    expect(m.map((x) => x.id)).toEqual([a.id, c.id]); // b was right the last time
    expect(m[0].a).toBe(a.options[a.answerIndex]);
    expect(missed("tone", path, answers, lessons)).toEqual([]);
  });
});

describe("the shelves", () => {
  it("every program is on one shelf, once", () => {
    expect(SHELVES.flatMap((s) => s.programs.map((p) => p.id)).sort()).toEqual(PROGRAMS.map((p) => p.id).sort());
    expect(SHORTS.length).toBeGreaterThan(10);
  });
});
