import { describe, expect, it } from "vitest";
import DATA from "../../data/tools/tools.json";
import { loadFramework, loadJourneyPacks, loadPath } from "../../lib/content/load";
import { LENSES } from "../../lib/content/schemas";
import { KEYS } from "../../lib/lesson/state";
import { assemble, compOf, findWords, hourLine, pilesAt, pileVerdict, SHOWN, Tool, toolById, TOOLS, toolsFor, wordCount } from "../../lib/tools";

const checks = toolById("rewrite")!.checks!;
const found = (t: string) => findWords(t, checks).map((h) => h.check.find);

describe("the tools", () => {
  it("are well formed, and every tool a lesson of Levels 0 to 4 names is there", () => {
    for (const t of DATA) expect(Tool.safeParse(t).success, t.id).toBe(true);
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length);
    const items = new Set([...loadFramework().items.map((i) => i.id), ...loadJourneyPacks().map((p) => p.itemId)]);
    for (const t of TOOLS) for (const i of t.items) expect(items.has(i), `${t.id}: ${i}`).toBe(true);
    const missing = loadFramework().items.filter((i) => i.tool && !i.id.startsWith("A") && !toolsFor(i.id).length).map((i) => `${i.id} ${i.tool}`);
    expect(missing).toEqual([]);
  });
  it("the page shows ten; every other one is inside an open lesson, for every country", () => {
    expect(SHOWN).toHaveLength(10);
    expect(SHOWN.every(Boolean)).toBe(true);
    const journeys = loadJourneyPacks().map((p) => p.itemId);
    for (const lens of LENSES) {
      const open = [...loadPath(lens).map((p) => p.itemId), ...journeys];
      const lost = TOOLS.filter((t) => !SHOWN.includes(t) && !open.some((i) => toolsFor(i).slice(0, 3).includes(t))).map((t) => t.id);
      expect(lost, lens).toEqual([]);
    }
  });
  it("the ones for hard days keep nothing and send you to someone who can help", () => {
    const hard = TOOLS.filter((t) => t.group === "Hard days");
    expect(hard.length).toBeGreaterThan(1);
    for (const t of hard) {
      expect(t.private, t.id).toBe(true);
      expect(t.note).toMatch(/not legal advice/i);
      expect(t.log).toBeUndefined();
    }
    expect(KEYS as readonly string[]).not.toContain("bp_tools"); // notes never travel in the move link
  });
  it("finds the words, whole words only, the longest phrase first", () => {
    expect(found("I just wanted to check. Justin agrees.")).toEqual(["just"]);
    expect(found("Please revert back at the earliest.")).toEqual(["revert back", "at the earliest"]);
    expect(found("If it's not too much trouble, does that make sense?")).toEqual(["if it’s not too much trouble", "does that make sense"]);
    expect(found("Hi Jake, the report is ready. Can you sign it by noon?")).toEqual([]);
    expect(wordCount("I’ll send $40K by 9 a.m., okay?")).toBe(7);
  });
  it("reads the three piles, and opens on the two cards that ask for them", () => {
    const of = (...p: number[]) => pileVerdict(p.map((x) => ({ p: x })));
    expect([of(0, 0, 1), of(1, 1, 2), of(2, 2, 0), of(0, 1, 2), of(0, 0, 2, 2)]).toEqual([0, 1, 2, 3, 3]);
    expect(hourLine({ from: "a" })).toBeNull();
    const w1 = loadJourneyPacks().find((p) => p.itemId === "W1")!;
    const { sort, hour } = toolById("job-map")!.piles!;
    expect(w1.cards[sort].title).toBe("Make three piles.");
    expect(w1.cards[hour].title).toBe("Move one hour.");
    expect(pilesAt("W1", 0)).toBeUndefined();
  });
  it("the worked example gives every step to a person, and names no company", () => {
    const t = toolById("who-does-what")!;
    expect(t.example && t.fields && t.entries).toBeTruthy();
    for (const e of t.entries!) expect(e.next, e.say).toMatch(/rep|director|president|nobody/i);
    expect(JSON.stringify(t)).not.toMatch(/bromic|hubspot|infratech/i);
  });
  it("adds up an offer", () => {
    const c = compOf({ base: 120000, bonus: 10, paid: 50, equity: 40000, years: 4, match: 4000, sign: 5000, health: 3000 });
    expect(c.year).toBe(120000 + 6000 + 10000 + 4000 - 3000);
    expect(c.first).toBe(c.year + 5000);
    expect(compOf({}).year).toBe(0);
  });
  it("puts what was typed together and leaves out the empty lines", () => {
    const t = toolById("update")!;
    expect(assemble(t, ["Returns are down", " ", ""])).toBe("Friday update\n\nWhat changed this week:\nReturns are down");
  });
});
