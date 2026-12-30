import { describe, expect, it } from "vitest";
import accent from "@/data/accent/days.json";
import { MOMENTS } from "@/lib/coach/moments";
import { MINUTES } from "@/lib/course";
import { PROGRAMS } from "@/lib/library";
import { NOTES } from "@/lib/founders";
import { WHAT } from "@/lib/what";
import { AGAIN, due, PITCH, WAIT } from "@/lib/members/pitch";

const at = { path: "/today/", secs: WAIT, here: 5, shown: null, member: false, busy: false, now: 1e12 };
describe("the invitation", () => {
  it("promises only what the app has", () => {
    const [acc, coach, work] = PITCH.points.map((p) => p.text);
    expect(acc).toContain("five minutes a day");
    expect([Object.keys(accent).length, MINUTES]).toEqual([30, 5]);
    expect(coach).toContain(`${MOMENTS.length} hard talks`);
    expect(MOMENTS.map((m) => m.id)).toEqual(expect.arrayContaining(["raise", "no"]));
    for (const t of [PITCH.points[2].title, WHAT.career.text]) expect(t).toContain(`${PROGRAMS.length} tailor-made courses`);
    for (const t of [work, WHAT.career.text]) expect(t).toContain("140+ chapters");
    expect(new Set(PROGRAMS.flatMap((p) => p.sessions)).size).toBeGreaterThanOrEqual(140);
    expect(coach).toContain("interviews and promotions");
    expect(PROGRAMS.map((p) => p.id)).toEqual(expect.arrayContaining(["ready", "promoted"]));
    expect(NOTES.length).toBeGreaterThan(10); // the real stories: our own notes, and history in the films
    expect(new Set(PROGRAMS.map((p) => p.level)).size).toBeGreaterThanOrEqual(3); // "every level"
  });
  it("comes after 20 seconds, once a week", () => {
    expect(WAIT).toBe(20);
    expect(due(at)).toBe(true);
    expect(due({ ...at, secs: WAIT - 1 })).toBe(false);
    expect(due({ ...at, shown: at.now - AGAIN + 1 })).toBe(false);
    expect(due({ ...at, shown: at.now - AGAIN })).toBe(true);
  });
  it("never to a member, never on top of something, never as a page opens", () => {
    for (const o of [{ member: true }, { busy: true }, { here: 0.5 }, { path: "/" }, { path: "/lesson/IN-L0-0.1/" }, { path: "/join/" }, { path: "/start/" }, { path: "/terms/" }]) expect(due({ ...at, ...o }), JSON.stringify(o)).toBe(false);
    for (const path of ["/library/", "/watch/", "/coach/", "/me/"]) expect(due({ ...at, path }), path).toBe(true);
  });
});
