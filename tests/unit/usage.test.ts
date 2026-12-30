import { beforeEach, describe, expect, it } from "vitest";
import { dates, isCount, PAGES, pageOf, sourceOf, visits } from "../../lib/usage";
import { readdirSync } from "node:fs";
import { handle } from "../../server/members/handler";
import { ENV, Fake } from "../members/fake";

const HOME = "https://uprootersclub.com", STUDIO = "https://aayuvis.github.io", NOW = Date.parse("2027-01-05T12:00:00Z");
let f: Fake, t = NOW;
beforeEach(() => { f = new Fake(); t += 120_000; });
async function ask(path: string, body: unknown, o: { origin?: string; land?: string; method?: string; ip?: string; env?: object } = {}) {
  const req = new Request(`https://w.test${path}`, { method: o.method ?? "POST", headers: { origin: o.origin ?? HOME, "cf-connecting-ip": o.ip ?? "9.9.9.9" }, ...(o.method === "OPTIONS" ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) });
  Object.assign(req, { cf: { country: o.land ?? "US" } });
  const r = await handle(req, { ...ENV, ...o.env }, f.fetch, t);
  return { status: r.status, json: JSON.parse((await r.text()) || "{}") };
}

describe("what is counted", () => {
  it("every screen of the app has a name, and a lesson's country is never one of them", () => {
    const dirs = [...readdirSync("app"), ...readdirSync("app/(app)")].filter((d) => /^[a-z-]+$/.test(d) && d !== "admin");
    expect(dirs.filter((d) => !PAGES.includes(d))).toEqual([]);
    expect(pageOf("/lesson/IN-L1-1.4/")).toEqual([["page", "lesson"], ["open", "1.4"]]);
    expect(pageOf("/coach/up/raise")).toEqual([["page", "coach"], ["open", "talk:raise"]]);
    expect(pageOf("/coach/up")).toEqual([["page", "coach"]]);
    expect(pageOf("/me/skills/tone/")).toEqual([["page", "me"], ["open", "skill:tone"]]);
    expect(pageOf("/")).toEqual([["page", "home"]]);
    expect(pageOf("/someone@example.com")).toEqual([]);
  });
  it("only known words get through", () => {
    for (const x of [["page", "today"], ["open", "v:toon-tone"], ["done", "cards:feed"], ["visit", "new"]]) expect(isCount(x), String(x)).toBe(true);
    for (const x of [["page", "x"], ["land", "US"], ["email", "a@b.com"], ["open", "a@b.com"], ["open", "<b>"], ["open", ""], ["open", "a".repeat(60)], ["open"], "open", null, ["visit", 1], ["constructor", "x"]]) expect(isCount(x), String(x)).toBe(false);
  });
  it("a source is one of a dozen words, never the address", () => {
    expect(sourceOf("https://www.youtube.com/watch?v=1", "uprootersclub.com", null)).toBe("youtube");
    expect(sourceOf("https://www.google.co.in/", "uprootersclub.com", null)).toBe("google");
    expect(sourceOf("https://t.co/x", "uprootersclub.com", null)).toBe("x");
    expect(sourceOf("https://mygoogle.example/", "uprootersclub.com", null)).toBe("other");
    expect(sourceOf("", "uprootersclub.com", null)).toBe("direct");
    expect(sourceOf("", "uprootersclub.com", "linkedin")).toBe("linkedin");
    expect(sourceOf("", "uprootersclub.com", "spam")).toBe("direct");
  });
  it("a device counts once a day, a week and a month; the day turns in California", () => {
    expect(dates(Date.parse("2027-01-01T05:00:00Z"))).toEqual({ day: "2026-12-31", week: "2026-12-28", month: "2026-12" });
    const names = (last: string | null, at: string) => visits(last, Date.parse(at)).map((x) => x[1]);
    expect(names(null, "2027-01-05T20:00:00Z")).toEqual(["day", "week", "month", "new"]);
    expect(names("2027-01-05", "2027-01-05T21:00:00Z")).toEqual([]);
    expect(names("2027-01-05", "2027-01-06T20:00:00Z")).toEqual(["day"]);
    expect(names("2027-01-10", "2027-01-11T20:00:00Z")).toEqual(["day", "week"]);
    expect(names("2027-01-31", "2027-02-01T20:00:00Z")).toEqual(["day", "week", "month"]);
    expect(names("rubbish", "2027-02-01T20:00:00Z")).toContain("new");
  });
});

describe("the counter's door", () => {
  it("keeps the good, drops the rest, adds the country once a visit, and stores nothing about the person", async () => {
    expect((await ask("/count", { items: [["visit", "day"], ["page", "today"], ["open", "a@b.com"], ["land", "FR"]] }, { land: "DE" })).status).toBe(200);
    expect(f.counts).toEqual([["visit", "day"], ["page", "today"], ["land", "DE"]]);
    expect(JSON.stringify(f.log)).not.toContain("9.9.9.9");
    await ask("/count", { items: [["page", "path"]] });
    expect(f.counts.at(-1)).toEqual(["page", "path"]);
    for (const bad of ["", "nope", "null", "{}", { items: [] }, { items: "x" }, { items: [["a", "b"]] }]) expect((await ask("/count", bad)).status, JSON.stringify(bad)).toBe(400);
    expect((await ask("/count", "x".repeat(5000))).status).toBe(413);
  });
  it("before the table exists it says so, and signing in is untouched; it needs no Stripe", async () => {
    f.counting = false;
    expect(await ask("/count", { items: [["page", "today"]] })).toMatchObject({ status: 503, json: { error: "setup" } });
    expect((await ask("/plans", {})).status).toBe(200);
    f.counting = true;
    expect((await ask("/count", { items: [["page", "today"]] }, { env: { STRIPE_SECRET_KEY: "" } })).status).toBe(200);
  });
  it("the totals need the code; the Studio may read them and nothing else", async () => {
    const code = "A1".repeat(12);
    expect(await ask("/report", { code, days: 7 }, { origin: STUDIO })).toMatchObject({ status: 200, json: { days: 7 } });
    expect((await ask("/report", { code: ` ${code.toLowerCase()} `, days: 999 }, { origin: STUDIO })).json).toEqual({ days: 30 });
    // copied by eye: a code has only 0–9 and A–F, so an O is a zero and an l is a one
    expect(await ask("/report", { code: "Al".repeat(12), days: 1 }, { origin: STUDIO })).toMatchObject({ status: 200, json: { days: 1 } });
    for (const c of ["", "B1".repeat(12), "x", 5, null]) expect((await ask("/report", { code: c }, { origin: STUDIO })).status).toBe(401);
    expect((await ask("/report", "", { origin: STUDIO, method: "OPTIONS" })).status).toBe(204);
    for (const p of ["/plans", "/me", "/count", "/code"]) expect((await ask(p, {}, { origin: STUDIO })).status, p).toBe(403);
    expect((await ask("/report", { code }, { origin: "https://evil.com" })).status).toBe(403);
  });
  it("a flood from one place stops within the minute", async () => {
    let ok = 0;
    for (let i = 0; i < 80; i++) ok += (await ask("/count", { items: [["page", "today"]] }, { ip: "8.8.4.4" })).status === 200 ? 1 : 0;
    expect(ok).toBe(60);
    expect((await ask("/count", { items: [["page", "today"]] }, { ip: "8.8.4.5" })).status).toBe(200);
  });
});
