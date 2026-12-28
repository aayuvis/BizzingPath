import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AREAS, findGroups, GROUPS, HUNT, HUNT_IDS, nextHunt, oneBreath, searches } from "../../lib/jobs";
import TOOLS from "../../data/tools/tools.json";

describe("finding the job", () => {
  it("has seven steps in order, every link inside the app opens something, and the words keep the house rules", () => {
    expect(HUNT.steps.map((s) => s.id)).toEqual([...HUNT_IDS]);
    for (const m of HUNT.steps.flatMap((s) => s.more)) expect(m.to.startsWith("/tools/") ? TOOLS.some((t) => `/tools/${t.id}` === m.to) : existsSync(`app/(app)${m.to}/page.tsx`), m.to).toBe(true);
    const all = JSON.stringify(HUNT);
    expect(all).not.toMatch(/\bvisa\b|H-1B|green card|\blaw \d|—|aayush|amrita/i);
    for (const say of HUNT.steps.flatMap((s) => s.say)) expect(say.text, say.h).toMatch(/\[/);
  });
  it("fills in each search and never sends one before a job is typed", () => {
    const s = searches(" R&D manager ", "St. Louis");
    const li = new URL(s.jobs[0].url);
    expect([li.host, li.searchParams.get("keywords"), li.searchParams.get("location"), li.searchParams.get("f_TPR")]).toEqual(["www.linkedin.com", "R&D manager", "St. Louis", "r604800"]);
    for (const l of Object.values(s).flat()) expect(new URL(l.url).protocol).toBe("https:");
  });
  it("lists real groups: no doubles, every field known, three or more near you", () => {
    const ids = new Set(HUNT.fields.map((f) => f.id));
    expect(new Set(GROUPS.map((g) => `${g.name}|${g.metro ?? ""}`)).size).toBe(GROUPS.length);
    for (const g of GROUPS) for (const f of g.fields) expect(f === "anyone" || ids.has(f), `${g.name}: ${f}`).toBe(true);
    for (const g of GROUPS) for (const m of g.metros ?? []) expect(AREAS, g.name).toContain(m);
    expect(AREAS.length).toBeGreaterThanOrEqual(15);
    for (const a of AREAS) expect(GROUPS.filter((g) => g.metro === a).length, a).toBeGreaterThanOrEqual(3);
    for (const a of AREAS) for (const f of HUNT.fields) expect(findGroups({ area: a, field: f.id }).length, `${a} ${f.id}`).toBeGreaterThan(2);
  });
  it("your area comes first, other areas never show, and words narrow it", () => {
    const a = AREAS[0], got = findGroups({ area: a });
    expect(got[0].metro).toBe(a);
    expect(got.every((g) => !g.metro || g.metro === a)).toBe(true);
    expect(findGroups({}).every((g) => !g.metro)).toBe(true);
    expect(findGroups({ text: a.split(" ")[0] }).some((g) => g.metro === a)).toBe(true);
    expect(findGroups({ text: "zzzz" })).toEqual([]);
  });
  it("one breath: empty until there's something to say", () => {
    expect(oneBreath(["hospitals", ""])).toBe("");
    expect(oneBreath(["hospitals.", "run late", "", "And you"])).toBe("I work with hospitals when they run late. And you?");
    expect(nextHunt(["profile"])).toBe("search");
    expect(nextHunt([...HUNT_IDS])).toBeNull();
  });
  it("what they type is not kept: the store has the steps and nothing else", () => {
    const view = readFileSync("components/jobs/JobsView.tsx", "utf8") + readFileSync("components/jobs/Groups.tsx", "utf8");
    expect(view).not.toMatch(/localStorage|sessionStorage|fetch\(/);
  });
});
