import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { AXES, GOALS, ISSUES, ROLES } from "../../lib/onboarding/config";
import { scenesFor } from "../../lib/onboarding/scenes";
import { buildPlan, place, type Answers } from "../../lib/onboarding/placement";
import { levelNow, nowShape, startShape } from "../../lib/presence";
import { upgrade } from "../../lib/profile";
import { buildSteps } from "../../lib/lesson/steps";

const fw = JSON.parse(readFileSync("content/framework.json", "utf8"));
const items: string[] = fw.items.filter((i: { levelKey: string }) => i.levelKey !== "AD").map((i: { id: string }) => i.id);
const A = (x: Partial<Answers> = {}): Answers => ({ time: "6to24", role: "ic", issues: [], goal: "land", scenarios: { "0.3": true, "0.6": true, "1.1": true }, ...x });

it("someone who grew up here and leads nobody starts with the Contributor level, not the Manager one", () => {
  const us = items.filter((i) => /^[013]\./.test(i));
  const right = Object.fromEntries(scenesFor("ic").map((s) => [s.item, true]));
  const order = buildPlan(A({ time: "always", role: "ic", issues: ["ramble"], goal: "promoted", scenarios: right }), us).order;
  expect(order).toHaveLength(us.length);
  expect(order.slice(0, 10).filter((i) => i.startsWith("1.")).length).toBeGreaterThanOrEqual(7);
  expect(order.slice(0, 10).filter((i) => i.startsWith("3.")).length).toBeLessThanOrEqual(1);
});

it("a path with some levels missing starts at the nearest one below, and nobody who leads no one gets the Manager level first", () => {
  const us = items.filter((i) => /^[03]\./.test(i));
  const plan = (role: Answers["role"], time: Answers["time"]) => {
    const right = Object.fromEntries(scenesFor(role).map((s) => [s.item, true]));
    return buildPlan(A({ time, role, issues: ["ramble"], goal: "promoted", scenarios: right }), us).order;
  };
  for (const t of ["lt6m", "2plus", "always"] as const) {
    const ic = plan("ic", t);
    expect(ic.slice(0, 10).filter((i) => i.startsWith("3.")).length, t).toBeLessThanOrEqual(1); // only one they asked for
    expect(ic).toHaveLength(us.length);
  }
  for (const r of ["director", "exec"] as const) {
    const top = plan(r, "always");
    expect(top.slice(-8).every((i) => i.startsWith("0.")), r).toBe(true);
  }
  expect(plan("exec", "lt6m").slice(8, 14).map((i) => i[0]).sort().join("")).toBe("000333");
});

it("a path with only the ground rules still answers what was picked, and drops nothing", () => {
  const ground = items.filter((i) => i.startsWith("0."));
  const right = Object.fromEntries(scenesFor("director").map((s) => [s.item, true]));
  const p = buildPlan(A({ time: "always", role: "director", issues: ["ramble", "credit"], goal: "pay", scenarios: right }), ground);
  expect(p.order.slice(0, 3)).toEqual(["0.9", "0.2", "0.10"]);
  expect(Object.keys(p.reasons)).toHaveLength(3);
  expect([...p.order].sort()).toEqual([...ground].sort());
});

describe("config points at real content", () => {
  it("every mapped item exists; the six skills cover each item exactly once", () => {
    for (const x of [...ISSUES, ...GOALS]) for (const id of [...x.items, ...x.lead]) expect(items, id).toContain(id);
    expect(AXES.flatMap((a) => [...a.items]).sort()).toEqual([...items].sort());
  });
  it("every situation stands on its own and leads to a real lesson", () => {
    for (const r of ROLES) {
      const scenes = scenesFor(r.id);
      expect(scenes).toHaveLength(3);
      // the best answer never sits in the same place three times: a pattern would answer for people
      expect(new Set(scenes.map((s) => s.best)).size).toBe(3);
      for (const s of scenes) {
        expect(items, s.item).toContain(s.item);
        expect(s.setup.split(" ").length, s.setup).toBeGreaterThan(9);
        expect(s.options).toHaveLength(3);
        for (const o of s.options) expect(o.read.length).toBeGreaterThan(10);
      }
    }
  });
  it("a leader who misses a situation gets a leader's lesson, not a beginner's", () => {
    const o = buildPlan(A({ time: "2plus", role: "director", scenarios: Object.fromEntries(scenesFor("director").map((s) => [s.item, false])) }), items).order;
    expect(o.slice(0, 3)).toEqual(["3.3", "3.4", "4.3"]);
  });
});

describe("placement (§6.3), every row", () => {
  const rows: [string, Partial<Answers>, number][] = [
    ["not yet, IC", { time: "none" }, 0],
    ["<6m, manager", { time: "lt6m", role: "manager" }, 3],
    ["not yet, director", { time: "none", role: "director" }, 3],
    ["6–24m, IC", {}, 0],
    ["6–24m, manager", { role: "manager" }, 3],
    ["6–24m, director", { role: "director" }, 3],
    ["2y+, IC", { time: "2plus" }, 1],
    ["2y+, IC, promotion", { time: "2plus", goal: "promoted" }, 2],
    ["2y+, IC, pay", { time: "2plus", goal: "pay" }, 2],
    ["10y+, IC", { time: "10plus" }, 1],
    ["grew up here, IC, promotion", { time: "always", goal: "promoted" }, 2],
    ["grew up here, director", { time: "always", role: "director" }, 3],
    ["2y+, manager", { time: "2plus", role: "manager" }, 3],
    ["2y+, director", { time: "2plus", role: "director" }, 3],
    ["any, exec", { time: "none", role: "exec" }, 4],
  ];
  it.each(rows)("%s", (_n, x, level) => {
    expect(place(A(x)).level).toBe(level);
  });
  it("newcomers start at 0.1; a 6–24 month IC at the weakest Level 0 item", () => {
    expect(buildPlan(A({ time: "none" }), items).order[0]).toBe("0.1");
    expect(buildPlan(A({ scenarios: { "0.3": true, "0.6": false, "1.1": false } }), items).order[0]).toBe("0.6");
  });
  it("a leader new to the US keeps their level and gets the ground rules early", () => {
    const o = buildPlan(A({ time: "lt6m", role: "director" }), items).order;
    expect(o.indexOf("0.1")).toBeLessThan(o.indexOf("2.9"));
    expect(o[0]).toBe("3.1"); // opens on a leader's lesson
    for (let i = 0; i + 4 <= 24; i += 4) expect(o.slice(i, i + 4).some((id) => id >= "3"), `lessons ${i + 1}–${i + 4}`).toBe(true); // and never drifts far from them
  });
  it("two Level 0 gaps bring refreshers forward whatever the role", () => {
    const s = { "0.3": false, "0.6": false, "1.3": true };
    const a = A({ time: "2plus", role: "director", scenarios: s });
    expect(place(a).refreshers).toBe(true);
    const o = buildPlan(a, items).order;
    expect(o.indexOf("0.1")).toBeLessThan(o.indexOf("2.9"));
  });
});

describe("the plan", () => {
  it("is always the whole path, once, with a reason on each focus lesson", () => {
    for (const r of ROLES) for (const g of GOALS) for (const i of ISSUES) {
      const p = buildPlan(A({ role: r.id, goal: g.id, issues: [i.id] }), items);
      expect([...p.order].sort()).toEqual([...items].sort());
      expect(p.reasons[p.order[0]]).toBeTruthy();
    }
  });
  it("answers what the person said: the email problem brings the email lesson to the front", () => {
    const p = buildPlan(A({ issues: ["emails"] }), items);
    expect(p.order[0]).toBe("0.9");
    expect(p.reasons["0.9"]).toContain("emails");
  });
});

describe("presence map", () => {
  const a = A({ issues: ["speak-up"], scenarios: { "0.3": true, "0.6": false } });
  const start = startShape(a);
  it("reads the start from the taps and never moves without evidence", () => {
    expect(start.voice).toBeLessThan(start.clarity);
    expect(nowShape(start, {}, items)).toEqual(start);
  });
  it("a finished lesson moves its own skill only; everything proved reaches 100", () => {
    const one = nowShape(start, { "0.6": { learned: true, quiz: 1, applied: false, proved: false } }, items);
    expect(one.voice).toBeGreaterThan(start.voice);
    expect({ ...one, voice: 0 }).toEqual({ ...start, voice: 0 });
    const all = Object.fromEntries(items.map((i) => [i, { learned: true, quiz: 1, applied: true, proved: true }]));
    expect(Object.values(nowShape(start, all, items)).every((v) => v === 100)).toBe(true);
  });
  it("a contributor's map is measured on Levels 0–2, and held lessons never keep anyone from 100", () => {
    const upTo2 = Object.fromEntries(items.filter((i) => i < "3").map((i) => [i, { learned: true, quiz: 1, applied: true, proved: true }]));
    expect(Object.values(nowShape(start, upTo2, items, 2)).every((v) => v === 100)).toBe(true);
    expect(Object.values(nowShape(start, upTo2, items, 4)).some((v) => v < 100)).toBe(true);
    const open = items.filter((i) => !["3.10", "4.9", "4.12"].includes(i));
    const all = Object.fromEntries(open.map((i) => [i, { learned: true, quiz: 1, applied: true, proved: true }]));
    expect(Object.values(nowShape(start, all, open)).every((v) => v === 100)).toBe(true);
  });
  it("older plans gain the new levels: leaders the app stopped at 2 move up, a chosen level stays", () => {
    const old = (v: 1 | 2, startLevel: 0 | 1 | 2, x: Partial<Answers>) => upgrade({ v, answers: A(x), start, startLevel, order: items.filter((i) => i < "3"), reasons: {}, createdAt: 7 });
    expect(old(2, 2, { role: "director" })).toMatchObject({ v: 3, startLevel: 3, createdAt: 7 });
    expect(old(1, 0, { role: "director", time: "lt6m" }).startLevel).toBe(3);
    expect(old(2, 1, { role: "exec" }).startLevel).toBe(1);
    expect(old(2, 1, {})).toMatchObject({ startLevel: 1 });
    expect(old(2, 1, {}).order).toHaveLength(items.length);
  });
  it("levels up at 80% applied, not on lessons read", () => {
    const l0 = items.filter((i) => i.startsWith("0."));
    const ev = (n: number, applied: boolean) => Object.fromEntries(l0.slice(0, n).map((i) => [i, { learned: true, quiz: 1, applied, proved: false }]));
    expect(levelNow(0, ev(10, false), items)).toBe(0);
    expect(levelNow(0, ev(7, true), items)).toBe(0);
    expect(levelNow(0, ev(8, true), items)).toBe(1);
  });
});

describe("lesson steps", () => {
  const load = (f: string) => JSON.parse(readFileSync(`content/packs/${f}.json`, "utf8"));
  it("cover every section of the two acceptance packs, in order", () => {
    const k = (f: string) => buildSteps(load(f)).map((s) => s.kind);
    expect([...new Set(k("IN/L0/IN-L0-0.3"))]).toEqual(["hook", "card", "beforeAfter", "compare", "phrases", "story", "quiz", "practice", "drills", "assignment", "checkpoint"]);
    expect(k("JP/L1/JP-L1-1.4").filter((x) => x === "quiz")).toHaveLength(5);
  });
  it("private packs open with the private screen", () => expect(buildSteps(load("KR/L0/KR-L0-0.7"))[0].kind).toBe("private"));
});
