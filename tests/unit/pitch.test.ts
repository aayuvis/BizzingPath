import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import accent from "@/data/accent/days.json";
import { MOMENTS } from "@/lib/coach/moments";
import { MINUTES } from "@/lib/course";
import { AGAIN, due, PITCH, WAIT } from "@/lib/members/pitch";

const at = { path: "/today/", secs: WAIT, here: 5, shown: null, member: false, busy: false, now: 1e12 };
describe("the invitation", () => {
  it("promises only what the app has", () => {
    const [acc, coach, work] = PITCH.points.map((p) => p.text);
    expect(acc).toContain(`${Object.keys(accent).length} days, five minutes`);
    expect(MINUTES).toBe(5);
    expect(coach).toContain(`${MOMENTS.length} situations`);
    expect(MOMENTS.map((m) => m.id)).toEqual(expect.arrayContaining(["raise", "no"]));
    const least = Math.min(...["IN", "CN", "DE", "JP", "KR", "US"].map((l) => readdirSync(`content/packs/${l}`, { recursive: true }).filter((f) => String(f).endsWith(".json")).length)) + readdirSync("content/journeys").length;
    expect(work).toContain("60+ lessons");
    expect(least).toBeGreaterThanOrEqual(60);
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
