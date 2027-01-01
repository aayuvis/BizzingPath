import { describe, expect, it } from "vitest";
import { SITUATIONS } from "@/lib/coach/guide";
import { likely, type Me } from "@/lib/coach/likely";
import { byWhen, inOrder, sound } from "@/lib/coach/next";
import { AXES, GOALS, ISSUES } from "@/lib/onboarding/config";
import { lately } from "@/lib/skills";
import { STYLE } from "@/lib/style";

const me = (x: Partial<Me> = {}): Me => ({ today: 20454, next: [], issues: [], style: {}, taps: {}, done: () => false, ...x });
const top = (x: Partial<Me>, n = 8) => likely(me(x)).slice(0, n).map((s) => s.at);

describe("what this person most likely needs", () => {
  it("is every situation, once, whoever asks", () => {
    for (const x of [{}, { leads: true }, { leads: false, away: true, fresh: true }]) expect(new Set(top(x, 999)).size).toBe(SITUATIONS.length);
  });
  it("listens to words that exist", () => {
    const ok = { e: GOALS.map((g) => g.id), i: ISSUES.map((i) => i.id), k: AXES.map((a) => a.id), w: STYLE.scales.flatMap((s) => [`${s.id}.a`, `${s.id}.b`]), r: ["lead"], l: ["away"], t: ["new"] } as Record<string, string[]>;
    for (const s of SITUATIONS) for (const t of s.for.split(" ").filter(Boolean)) expect(ok[t[0]], `${s.at} ${t}`).toContain(t.slice(2));
    for (const g of GOALS) expect(top({ next: [{ id: g.id, due: null }], leads: g.id === "lead" }, 3).some((a) => SITUATIONS.find((s) => s.at === a)!.for.includes(`e:${g.id}`)), g.id).toBe(true);
  });
  it("puts the goal first, and the sooner one before the later one", () => {
    expect(top({ next: [{ id: "promoted", due: 20454 + 170 }] }, 1)).toEqual(["grow/title"]);
    const soon = { id: "interview" as const, due: 20454 + 10 }, later = { id: "pay" as const, due: 20454 + 360 };
    expect(top({ next: [later, soon] }, 1)).toEqual(["job/interview"]);
    expect(top({ next: [{ ...later, due: 20454 + 10 }, { ...soon, due: 20454 + 360 }] }, 1)).toEqual(["grow/money"]);
  });
  it("a day long gone stops counting", () => expect(likely(me({ next: [{ id: "interview", due: 20454 - 90 }] })).some((s) => s.strong)).toBe(false));
  it("uses what is in the way, the role, where they worked before, and the work style", () => {
    expect(top({ issues: ["credit"] }, 1)).toEqual(["meetings/credit"]);
    expect(top({ leads: false }, 40)).not.toContain("lead/letgo");
    expect(top({ leads: true })).toContain("lead/feedback");
    expect(top({ away: false }, 30)).not.toContain("trouble/remark");
    expect(top({ style: { "say.b": true }, low: "tone" })).toContain("english/blunt");
  });
  it("what they open moves up, its neighbors a little, and it fades; what is finished makes room", () => {
    const rank = (x: Partial<Me>, at: string) => top(x, 999).indexOf(at);
    const now = { "trouble/fight": { n: 2, day: 20454 } }, old = { "trouble/fight": { n: 2, day: 20454 - 200 } };
    expect(rank({ taps: now }, "trouble/fight")).toBe(0);
    expect(rank({ taps: now }, "trouble/warning")).toBeLessThan(rank({}, "trouble/warning"));
    expect(rank({ taps: old }, "trouble/fight")).toBeGreaterThan(5);
    expect(rank({ done: () => true, issues: ["credit"] }, "meetings/credit")).toBeGreaterThanOrEqual(0);
    const refs = SITUATIONS.find((s) => s.at === "grow/money")!.refs;
    expect(rank({ done: (r) => refs.includes(r) }, "grow/money")).toBeGreaterThan(20);
  });
});

describe("what is next, and by when", () => {
  it("is said the way people say it", () => {
    const d = Date.UTC(2027, 0, 1) / 86_400_000;
    expect([byWhen(d + 20, d), byWhen(d + 160, d), byWhen(d + 365, d), byWhen(d - 5, d), byWhen(null, d)]).toEqual(["in the next month", "by June", "by January 2028", "was for December", ""]);
    expect(inOrder([{ id: "pay", due: null }, { id: "lead", due: 9 }, { id: "stage", due: 3 }]).map((x) => x.id)).toEqual(["stage", "lead", "pay"]);
  });
  it("a damaged value counts as none", () => expect([sound("x"), sound([{ id: "visa", due: 3 }, null, { id: "pay", due: "soon" }])]).toEqual([[], []]));
  it("never asks about life outside work", () => { for (const g of GOALS) expect(g.label).not.toMatch(/visa|green card|marri|baby|child|family|health|pregnan|age\b|church/i); });
});

it("a damaged answer is left out, not a crash", () => {
  expect(Object.values(lately({ secret: 1, "quiz:IN-L1-1.4-q2": [3, 1] } as never)).flat()).toEqual([1]);
});
