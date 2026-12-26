import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EMPTY_CHECK, rate } from "../../lib/check";
import { loadPath } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";
import { poolFor } from "../../lib/daily";
import { deal, EMPTY_FEED, indexOf, poolsAt, poolsOf } from "../../lib/feed";
import { feedFilms } from "../../lib/films";
import { askedToday, challengeToAsk } from "../../lib/lesson/state";
import { ALL_ITEMS, AXES } from "../../lib/onboarding/config";
import { recordsBefore, type Records, type Shape } from "../../lib/presence";
import { AGAIN_AFTER, answer, axisOf, heightOf, lately, lessonItem, moved, moveToAsk, NEED, NO_LOOP, sayMove, steer, takeMove, wins, type Answers } from "../../lib/skills";

const none: Records = { lessons: {}, challenges: {}, checks: {}, watched: [], used: {}, toons: {} };
const flat = Object.fromEntries(AXES.map((a) => [a.id, 50])) as Shape;
const films = feedFilms();

describe("six skills from the cards", () => {
  it("every lesson question belongs to a skill; words, sayings and videos to none", () => {
    for (const l of LENSES) {
      const p = poolsOf(loadPath(l), films);
      for (const c of [...p.pair, ...p.quiz]) expect(axisOf(lessonItem(c.id)), c.id).not.toBeNull();
      for (const c of [...p.word, ...p.saying, ...p.clip, ...p.ask, ...p.us]) expect(lessonItem(c.id), c.id).toBeNull();
    }
    expect([lessonItem("quiz:IN-L1-1.10-q2"), lessonItem("pair:US-L0-0.1:3"), lessonItem("talk:DE-L4-4.12")]).toEqual(["1.10", "0.1", "4.12"]);
  });
  it("the first answer counts; the same card again only two weeks later", () => {
    const id = "quiz:IN-L0-0.3-q1";
    const a = answer({}, 10, id, 0);
    expect(answer(a, 13, id, 1)).toBe(a);
    expect(answer(a, 10 + AGAIN_AFTER, id, 1)[id]).toEqual([24, 1]);
    expect(answer(a, 11, "word:schedule", 1)).toBe(a);
  });
  it("a number waits for four answers, then moves both ways, and never past what the answers say", () => {
    expect(moved(50, [1, 1, 1])).toBe(50);
    expect(moved(50, [1, 1, 1, 1])).toBeGreaterThan(55);
    expect(moved(80, [0, 0, 1, 0])).toBeLessThan(75);
    expect(moved(50, Array(20).fill(1))).toBe(75);
    const log: Answers = Object.fromEntries([1, 2, 3, 4].map((n) => [`quiz:IN-L0-0.3-q${n}`, [n, 1]]));
    const at = (before?: number) => rate({ estimate: flat, log: EMPTY_CHECK, records: none, open: ALL_ITEMS, top: 4, answers: log, before });
    expect(at().now.clarity).toBeGreaterThan(50);
    expect(at(4).now.clarity).toBe(50); // the day before the fourth
    expect(at().now.voice).toBe(50);
    expect(at().start).toEqual(flat);
  });
  it("records can be read as they stood on another day", () => {
    const r = { ...none, lessons: { a: { completedAt: 5 }, b: { completedAt: 9 } }, watched: ["x"], used: { x: { at: 8 } } };
    expect(recordsBefore(r, 8)).toEqual({ ...none, lessons: { a: { completedAt: 5 } } });
  });
  it("a week of one round a day measures all six, for everyone", () => {
    for (const l of LENSES) for (const rung of [0, 1, 3]) {
      const pools = poolsAt(loadPath(l), rung, films), by = indexOf(pools);
      let log = EMPTY_FEED, a: Answers = {};
      for (let d = 1; d <= 7; d++) {
        log = deal(log, d, pools, undefined, steer(a, flat, rung));
        for (const id of log.days[d].rounds[0]) if (["pair", "quiz"].includes(by.get(id)!.kind)) a = answer(a, d, id, 1);
      }
      for (const [ax, had] of Object.entries(lately(a))) expect(had.length, `${l} rung ${rung} ${ax}`).toBeGreaterThanOrEqual(NEED);
    }
  });
  it("the line of the day is for the lowest skill", () => {
    const pools = poolsOf(poolFor(loadPath("IN"), 1), films);
    const id = deal(EMPTY_FEED, 1, pools, undefined, steer({}, { ...flat, visibility: 20 }, 1)).days[1].rounds[0][11];
    expect(axisOf(id.split("-")[2].split(":")[0])).toBe("visibility");
  });
});

describe("two taps", () => {
  it("asks about the last line taken, on another day, once; what was used is kept", () => {
    const m = { day: 5, id: "line:x", text: "I’ll have it by Friday." };
    const l = takeMove(NO_LOOP, m);
    expect(moveToAsk(l, 5)).toBeNull();
    expect(moveToAsk(l, 9)).toEqual(m);
    expect(moveToAsk(l, 30)).toBeNull();
    const done = sayMove(l, 5, "did");
    expect(moveToAsk(done, 9)).toBeNull();
    expect(wins(done)).toHaveLength(1);
    expect(wins(sayMove(l, 5, "skip"))).toHaveLength(0);
  });
  it("too easy or too hard changes tomorrow, not today, and stays on the ladder", () => {
    expect(heightOf(1, { 5: 1 }, 5)).toBe(1);
    expect(heightOf(1, { 5: 1 }, 6)).toBe(2);
    expect(heightOf(4, { 5: 1, 6: -1 }, 7)).toBe(3);
    expect(heightOf(0, { 5: -1, 6: null }, 7)).toBe(0);
  });
});

it("a lesson's challenge: asked from the next day, again after three, never once done", () => {
  const at = (d: number) => d * 86_400_000 + 43_200_000;
  expect(challengeToAsk({ a: { committedAt: at(10) } }, 10)).toBeNull();
  expect(challengeToAsk({ a: { committedAt: at(10) } }, 11)).toBe("a");
  const no = { a: { committedAt: at(10), outcome: "not-yet" as const, outcomeAt: at(11) } };
  expect([askedToday(no, 11), challengeToAsk(no, 13), challengeToAsk(no, 14)]).toEqual([true, null, "a"]);
  expect(challengeToAsk({ a: { ...no.a, outcome: "done" } }, 20)).toBeNull();
});

it("the reminder is a plain calendar file", () => {
  const f = readFileSync("public/remind.ics", "utf8");
  expect(f.split("\r\n").every((x) => x.length <= 75)).toBe(true);
  expect(f).toMatch(/^BEGIN:VCALENDAR\r\n[\s\S]*RRULE:FREQ=DAILY\r\n[\s\S]*END:VCALENDAR\r\n$/);
});
