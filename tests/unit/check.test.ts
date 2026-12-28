import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ASKS, canFix, EMPTY_CHECK, finish, gapOf, isDue, lessonFor, nextAsk, nextDue, NOT_YET, overall, rate, remind, rough, saidOf, SUBS, weakest, type CheckLog, type Taps } from "../../lib/check";
import { ALL_ITEMS, AXES } from "../../lib/onboarding/config";
import { evidenceSince, itemScore, type Records } from "../../lib/presence";
import { LINKED, videosFor } from "../../lib/watch";

const DAY = 86_400_000, T = 1_800_000_000_000;
const none: Records = { lessons: {}, challenges: {}, checks: {}, watched: [], used: {}, toons: {} };
const all = (f: (rev: boolean, key: string) => number): Taps => Object.fromEntries(ASKS.map((x) => [x.key, f(x.rev, x.key)]));
const best = all((rev) => (rev ? 0 : 4)), worst = all((rev) => (rev ? 4 : 0)), middle = all(() => 2);
const log = (...checks: CheckLog["checks"]): CheckLog => ({ v: 1, checks });
const go = (l: CheckLog, records = none, open = ALL_ITEMS) => rate({ estimate: null, log: l, records, open, top: 4 });

describe("the full check", () => {
  it("covers every lesson, every skill at least four ways, and asks each thing once", () => {
    expect(new Set(SUBS.flatMap((s) => s.items))).toEqual(new Set(ALL_ITEMS));
    for (const a of AXES) expect(SUBS.filter((s) => s.axis === a.id).length, a.id).toBeGreaterThanOrEqual(4);
    expect(new Set(ASKS.map((x) => x.q)).size).toBe(ASKS.length);
    expect(new Set(SUBS.map((s) => s.id)).size).toBe(SUBS.length);
    for (const x of ASKS) expect(x.q.split(" ").length, x.q).toBeLessThanOrEqual(16);
  });
  it("asks nothing private and judges no one (§9)", () => {
    expect(JSON.stringify(SUBS)).not.toMatch(/visa|immigra|religio|caste|health|\bage\b|pregnan|children|married|accent|back home|\bwrong\b/i);
  });
  it("runs from 0 to 100, and one answer all the way through is no high score", () => {
    expect(overall(go(log({ at: T, a: best })).now)).toBe(100);
    expect(overall(go(log({ at: T, a: worst })).now)).toBe(0);
    const yes = all(() => 4);
    expect(overall(go(log({ at: T, a: yes })).now)).toBeLessThan(80);
    expect(rough(yes)).toBe("same");
    expect(rough(all((_, k) => (k.charCodeAt(0) + k.length) % 5))).toBeNull();
    expect(rough(all(() => NOT_YET))).toBe("thin");
  });
  it("never counts “it hasn't come up” against you, and keeps the last answer there was", () => {
    expect(saidOf({ ...best, "answer.do": NOT_YET }).answer).toEqual({ do: null, back: 100, said: 100 });
    const gone = { ...best, "stage.do": NOT_YET, "stage.back": NOT_YET };
    const st = (l: CheckLog) => go(l).subs!.find((s) => s.sub.id === "stage")!;
    expect(st(log({ at: T, a: gone })).now).toBeNull();
    expect(st(log({ at: T, a: middle }, { at: T + 30 * DAY, a: gone }))).toMatchObject({ first: 50, now: 50 });
    expect(overall(go(log({ at: T, a: all(() => NOT_YET) })).now)).toBe(50); // nothing said: the estimate stands
  });
  it("counts only what happened after the check, and a new check starts again", () => {
    const at = (t: number): Records => ({ ...none, lessons: { "IN-L1-1.1": { completedAt: t, quizRight: 3, quizTotal: 3 } } });
    const up = (l: CheckLog, r: Records) => go(l, r).subs!.find((s) => s.sub.id === "answer")!.up;
    expect(up(log({ at: T, a: middle }), at(T - DAY))).toBe(0);
    expect(up(log({ at: T, a: middle }), at(T + DAY))).toBeCloseTo(25); // one of its two lessons, of the 50 left
    expect(up(log({ at: T, a: middle }, { at: T + 30 * DAY, a: middle }), at(T + DAY))).toBe(0);
    const two = go(log({ at: T, a: middle }, { at: T + 30 * DAY, a: best }));
    expect([overall(two.start), overall(two.now)]).toEqual([50, 100]);
    expect(overall(go(log({ at: T, a: best }, { at: T + 30 * DAY, a: middle })).now)).toBe(50); // it can go down
  });
  it("offers another at 30, 60 and 90 days, then every 90; a fix within the week keeps its day", () => {
    let l = finish({ ...EMPTY_CHECK, draft: middle }, middle, T);
    expect(l.draft).toBeUndefined();
    expect(canFix(l, T + 6 * DAY)).toBe(true);
    expect(finish(l, best, T + 6 * DAY).checks).toEqual([{ at: T, a: best }]);
    expect(isDue(l, T + 29 * DAY)).toBe(false);
    for (const d of [30, 60, 90]) { expect(nextDue(l)).toBe(T + d * DAY); l = finish(l, best, T + d * DAY); }
    expect(nextDue(l)).toBe(T + 180 * DAY);
    const due = log({ at: T, a: middle });
    expect(remind(due, T + 31 * DAY)).toBe(true);
    expect(remind({ ...due, later: T + 31 * DAY }, T + 40 * DAY)).toBe(false);
    expect(remind({ ...due, later: T + 31 * DAY }, T + 46 * DAY)).toBe(true);
  });
  it("resumes at the first open statement, names the gap, and finds the next lesson", () => {
    expect(nextAsk({})).toBe(0);
    expect(nextAsk({ [ASKS[0].key]: NOT_YET })).toBe(1);
    expect(nextAsk(best)).toBe(-1);
    expect(gapOf({ do: 100, back: 25, said: 62 })).toBe("not-landing");
    expect(gapOf({ do: 25, back: 100, said: 62 })).toBe("better-than-you-think");
    expect(gapOf({ do: 50, back: 75, said: 62 })).toBeNull();
    const focus = SUBS.find((s) => s.id === "focus")!;
    expect(lessonFor(focus, {}, ALL_ITEMS, 2)).toBe("1.12");
    expect(lessonFor(focus, { "1.12": { learned: true, quiz: 1, applied: false, proved: false } }, ALL_ITEMS, 2)).toBe("3.9");
    expect(weakest(go(log({ at: T, a: { ...best, "ask.do": 0, "ask.back": 0 } })).subs!)[0].sub.id).toBe("ask");
  });
});

describe("videos", () => {
  const list = (f: string) => JSON.parse(readFileSync(`public/watch/${f}.json`, "utf8")) as { id: string; dur: number }[];
  const vids = [...list("films"), ...list("toons")];
  it("each one belongs to a lesson, and every lesson has one", () => {
    expect(new Set(Object.keys(LINKED))).toEqual(new Set(vids.map((v) => v.id)));
    for (const [id, items] of Object.entries(LINKED)) for (const i of items) expect(ALL_ITEMS, id).toContain(i);
    for (const i of ALL_ITEMS) expect(videosFor(i, vids).length, i).toBeGreaterThan(0);
    expect(videosFor("1.1", vids)[0].id).toBe("answer-first");
    for (const f of list("films")) expect(existsSync(`public/watch/film/${f.id}.json`), f.id).toBe(true);
  });
  it("move the rating a little, once each, and never far alone", () => {
    const ev = evidenceSince({ ...none, watched: ["answer-first"], used: { "answer-first": { at: T } }, toons: { "toon-slides": T } }, T - 1);
    expect(itemScore(ev["1.1"])).toBeCloseTo(0.2);
    expect(itemScore({ learned: false, quiz: 0, applied: false, proved: false, seen: 9 })).toBeCloseTo(0.2);
    expect(itemScore({ learned: true, quiz: 1, applied: true, proved: true, seen: 9, used: true })).toBe(1);
    expect(evidenceSince({ ...none, watched: ["answer-first"], used: { "answer-first": { at: T } } }, T)["1.1"]).toBeUndefined();
    const at = { ...none, watched: ["answer-first"], used: { "answer-first": { at: T, said: "used" } } };
    expect(itemScore(evidenceSince(at, 0)["1.1"])).toBeCloseTo(0.1); // "I used it" is a tap nobody can check
  });
  it("someone who starts at the top of a checkpoint can still prove it", () => {
    const c = (rating: number, first?: number) => evidenceSince({ ...none, checks: { "IN-L1-1.1": { rating, of: 4, askedAt: T, first } } }, 0)["1.1"]?.proved ?? false;
    expect([c(3, 3), c(2, 2), c(2, 1), c(3)]).toEqual([true, false, true, false]);
  });
});
