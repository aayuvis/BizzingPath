import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPack } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";
import { countIn, doneIn, LISTED, minutesIn, nextSession, pickFor, programById, programFor, PROGRAMS, search, sessionOf, time, upNext } from "../../lib/library";
import { titles } from "../../lib/library-titles";
import { ALL_ITEMS } from "../../lib/onboarding/config";
import { doNext, drop, fromJourneys, NO_PLAN, saveLater, whereIs, type Plan } from "../../lib/plan";

const none = () => false;

describe("Use AI for", () => {
  const AI = JSON.parse(readFileSync("data/library/ai.json", "utf8")) as Record<string, { keep: string; prompts: [string, string][] }>;
  it("every course has its prompts: each asks for the person's own facts, and none asks for advice that needs an attorney", () => {
    expect(Object.keys(AI).sort()).toEqual(PROGRAMS.map((p) => p.id).sort());
    for (const [id, a] of Object.entries(AI)) {
      expect(a.keep.length, id).toBeGreaterThan(40);
      expect(a.prompts.length, id).toBeGreaterThanOrEqual(4);
      for (const [t, p] of a.prompts) { expect(p.length, t).toBeLessThan(430); expect(p.split(" ").length, t).toBeGreaterThan(30); }
    }
    const all = JSON.stringify(AI), own = Object.values(AI).flatMap((a) => a.prompts.filter(([, p]) => p.includes("["))).length;
    expect(own).toBeGreaterThan(40);
    expect(new Set(Object.values(AI).flatMap((a) => a.prompts.map(([t]) => t))).size).toBe(Object.values(AI).flatMap((a) => a.prompts).length);
    expect(all).not.toMatch(/visa|\blaw \d|—|streak|cartoon|ChatGPT|Claude|Gemini|Copilot|is (this|it) legal/i);
  });
});
describe("the Library", () => {
  it("titles.json says what the lessons, films and steps say today (npx tsx scripts/emit-paths.ts)", () => {
    expect(LISTED).toEqual(titles());
    for (const i of ALL_ITEMS) expect(LISTED[i], i).toBeTruthy();
  });
  it("every program is 4 to 12 real sessions (30 short days for the two daily ones), each once, with its own picture", () => {
    expect(PROGRAMS).toHaveLength(12);
    expect(new Set(PROGRAMS.map((p) => p.cover)).size).toBe(PROGRAMS.length);
    for (const p of PROGRAMS) {
      expect(p.sessions.length, p.id).toBeGreaterThanOrEqual(4);
      expect(p.sessions.length, p.id).toBeLessThanOrEqual(["pronounce", "fromhere"].includes(p.id) ? 30 : 12);
      expect(new Set(p.sessions).size, p.id).toBe(p.sessions.length);
      expect(existsSync(`public/art/scene-${p.cover}.webp`), p.id).toBe(true);
      for (const r of p.sessions) expect(sessionOf(r, "US"), `${p.id}: ${r}`).not.toBeNull();
    }
  });
  it("every card says how long and for whom: minutes from its own rows, a level no lower than its highest lesson", () => {
    const names = ["Landing", "Contributor", "Career", "Manager", "Executive"];
    for (const p of PROGRAMS) {
      for (const r of p.sessions) expect(LISTED[r].min, `${p.id}: ${r}`).toBeGreaterThan(0);
      expect(minutesIn(p)).toBe(p.sessions.reduce((n, r) => n + sessionOf(r, "US")!.min!, 0));
      expect(["Any level", ...names]).toContain(p.level);
      const own = p.sessions.filter((r) => /^\d\./.test(r)).map((r) => Number(r[0]));
      if (own.length) expect(p.level, p.id).toBe(names[Math.max(...own)]);
    }
    expect([time(45), time(60), time(140)]).toEqual(["45 min", "1 hr", "2 hr 20 min"]);
  });
  it("everything listed opens, from every country, and has its picture", () => {
    for (const r of Object.keys(LISTED)) for (const lens of LENSES) {
      const s = sessionOf(r, lens)!;
      if (s.kind === "lesson") { const pack = loadPack(s.href.replace("/lesson/", "")); expect(pack?.title, `${lens} ${r}`).toBe(s.title); }
      if (s.kind === "step") expect(existsSync(`app/(app)${s.href.split("?")[0]}/page.tsx`), r).toBe(true);
      expect(existsSync(`public${s.img}`), s.img).toBe(true);
    }
  });
  it("keeps the house rules in its own words", () => {
    expect(readFileSync("data/library/programs.json", "utf8")).not.toMatch(/visa|\blaw \d|—|streak|cartoon/i);
  });
  it("knows what is done, in whichever country it was read, and where to go on", () => {
    const done = doneIn({ lessons: { "IN-L0-0.6": { completedAt: 1 }, "US-L2-W1": { completedAt: 1 }, "IN-L1-1.1": {} }, watched: ["ill-try"], toons: { "toon-interrupt": 1 }, jobs: ["profile"], interview: ["stories"] });
    expect(["0.6", "W1", "1.1", "v:ill-try", "v:toon-interrupt", "jobs:profile", "interview:stories", "jobs:search"].map(done)).toEqual([true, true, false, true, true, true, true, false]);
    const p = programById("speak")!;
    expect(countIn(p, done)).toBe(2);
    expect(nextSession(p, done)).toBe("1.1");
    expect(nextSession(p, done, p.sessions.at(-1))).toBe("1.1");
    expect(nextSession(p, () => true)).toBeNull();
  });
  it("a lesson goes on in the program that's on; one that lives only in programs, in its own", () => {
    expect(programFor("1.4", "no")?.id).toBe("no");
    expect(programFor("1.4", null)).toBeUndefined();
    expect(programFor("H2", "grew")?.id).toBe("grew");
    expect(programFor("W2", "no")?.id).toBe("ai");
  });
  it("finds things by any word, accents and capitals aside", () => {
    expect(search("RESUME", "US").some((s) => s.ref === "v:same-resume-twice")).toBe(true);
    expect(search("promoted", "US")[0].ref).toBe("p:promoted");
    expect(search("  ", "US")).toEqual([]);
    expect(search("zzzz", "US")).toEqual([]);
  });
});

describe("do next, save for later", () => {
  const on: Plan = { on: "ai", next: null, later: ["2.3"] };
  it("one program at a time: the one it replaces waits first in line, unless it's finished", () => {
    expect(doNext(on, "p:no")).toEqual({ on: "no", next: null, later: ["p:ai", "2.3"] });
    expect(doNext(on, "p:no", true)).toEqual({ on: "no", next: null, later: ["2.3"] });
    expect(doNext(on, "p:ai")).toBe(on);
  });
  it("one thing from the list goes before the program and does not stop it", () => {
    const p = doNext(on, "2.3");
    expect(p).toEqual({ on: "ai", next: "2.3", later: [] });
    expect(upNext(p, none)).toEqual({ ref: "2.3" });
    expect(upNext(drop(p, "2.3"), none)?.program?.id).toBe("ai");
    expect(doNext(p, "v:ill-try").later).toEqual(["2.3"]);
  });
  it("saved is saved once, wherever it was", () => {
    expect(saveLater(on, "p:ai")).toEqual({ on: null, next: null, later: ["2.3", "p:ai"] });
    expect(saveLater(on, "2.3")).toBe(on);
    expect(drop(NO_PLAN, "2.3")).toBe(NO_PLAN);
    expect(whereIs(on, "p:ai")).toBe("on");
  });
  it("journeys added before the Library keep their place", () => {
    expect(fromJourneys(["calls", "ai"])).toEqual({ on: "calls", next: null, later: ["p:ai"] });
    expect(fromJourneys([])).toEqual(NO_PLAN);
  });
  it("a finished or unknown program leaves Today to the lesson", () => {
    expect(upNext(on, () => true)).toBeNull();
    expect(upNext({ ...on, on: "gone" }, none)).toBeNull();
  });
});

describe("picked for you", () => {
  const no = { interview: false, issues: [] };
  it("an interview first, then what they said, their goal, their lowest skill", () => {
    const issues = [{ id: "yes", label: "They heard yes. I meant maybe" }], goal = { id: "promoted", label: "Get promoted" }, low = { id: "voice", label: "Voice" } as const;
    expect(pickFor({ interview: true, issues, goal, low }, none)?.program.id).toBe("ready");
    expect(pickFor({ interview: false, issues, goal, low }, none)).toMatchObject({ program: { id: "no" }, why: "You said: “They heard yes. I meant maybe”" });
    expect(pickFor({ ...no, goal, low }, none)?.program.id).toBe("promoted");
    expect(pickFor({ ...no, low }, none)?.program.id).toBe("speak");
    expect(pickFor({ ...no, goal, low }, (id) => id === "promoted")?.program.id).toBe("speak");
    expect(pickFor(no, none)).toBeNull();
  });
  it("never guesses who anyone is", () => {
    const src = readFileSync("lib/library.ts", "utf8").match(/const FOR_ISSUE[\s\S]*?const FOR_SKILL.*/)![0];
    expect(src).not.toMatch(/moved|grew|life/);
  });
});
