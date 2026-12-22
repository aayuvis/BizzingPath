import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PILOT, turnsOf } from "@/lib/coach/pilot";
import { wavOf } from "@/lib/coach/client";
import type { LessonPack } from "@/lib/content/schemas";
import { EMPTY, handle, settleIn, takeFrom, type Config, type Meter } from "@/server/coach/handler";
import { check, madeUp, saidIt, score, systemFor, type Listen } from "@/server/coach/score";

const pack = (id: string) => JSON.parse(readFileSync(`content/packs/IN/${id.slice(3, 5)}/${id}.json`, "utf8")) as LessonPack;
const P = pack("IN-L1-1.3");
const said = ["Friday is at risk. The data came late. I say Monday.", "I saw it this morning."];
const draft = (over: object = {}) => ({
  transcript: said, status: "ok", refer: false,
  rows: P.roleplay!.rubric.map((r) => ({ area: r.area, quote: "Friday is at risk", why: "You led with it.", score: 3 })),
  landed: { quote: "Friday is at risk.", why: "Clear." },
  change: { original: "I say Monday.", better: "I recommend Monday.", why: "Firmer." }, ...over,
});

describe("what a scorecard may show", () => {
  it("shows a clean draft", () => {
    const { card, lost } = check(P, draft(), [6, 4]);
    expect([card.overall, lost, card.change?.better]).toEqual([3, 0, "I recommend Monday."]);
    expect(card.wpm).toBe(96);
  });
  it("drops a quote they never said, and a good score that rests on one", () => {
    const { card, lost } = check(P, draft({ rows: P.roleplay!.rubric.map((r) => ({ area: r.area, quote: "I own this fully", why: "x", score: 5 })), landed: { quote: "I own this", why: "x" } }), [6, 4]);
    expect(card.rows.every((r) => r.score === null && r.quote === null)).toBe(true);
    expect([card.overall, card.landed]).toEqual([null, null]);
    expect(lost).toBeGreaterThan(4);
  });
  it("never passes the other person's line off as theirs", () => {
    const twist = turnsOf(P)[1]!;
    expect(check(P, draft({ transcript: [said[0], `${twist} I saw it this morning.`], change: { original: twist, better: "x y", why: "x" } }), [6, 4]).card.change).toBeNull();
  });
  it("drops a rewrite with a made-up day, number or month", () => {
    expect(check(P, draft({ change: { original: "I say Monday.", better: "I recommend Tuesday.", why: "x" } }), [6, 4]).card.change).toBeNull();
    expect(madeUp("We cut 40% by March 3 with [number] people", "we cut costs")).toEqual(["40", "march", "3"]);
    expect(madeUp("We cut 25% on the 15th", "cut it twenty five percent, 25, on the fifteenth")).toEqual([]);
  });
  it("leaves a strong answer alone", () => {
    expect(check(P, draft({ rows: P.roleplay!.rubric.map((r) => ({ area: r.area, quote: "Friday is at risk", why: "x", score: 4 })) }), [6, 4]).card.change).toBeNull();
  });
  it("gives no score for silence, distress or another subject", () => {
    expect(check(P, draft({ transcript: ["", "um"] }), [6, 4]).card.status).toBe("unclear");
    for (const status of ["distress", "offtopic"]) expect(check(P, draft({ status }), [6, 4]).card).toMatchObject({ status, overall: null, rows: [], change: null });
  });
  it("matches words, not punctuation, and not parts of words", () => {
    expect(saidIt("friday’s at-risk", ["Friday's at risk!"])).toBe(true);
    expect(saidIt("risk", ["risky"])).toBe(false);
    expect(saidIt("", ["x"])).toBe(false);
  });
  it("asks once more when the first draft broke the rules, and gives up after two failures", async () => {
    const reply = (o: object) => ({ text: JSON.stringify(o), tokensIn: 10, tokensOut: 5 });
    let n = 0;
    const flaky: Listen = async () => (n++ ? reply(draft()) : reply(draft({ landed: { quote: "never said", why: "x" } })));
    const r = await score(P, [{ audio: "", secs: 6 }, { audio: "", secs: 4 }], flaky);
    expect([n, r.tokensIn, r.card.landed?.quote]).toEqual([2, 20, "Friday is at risk."]);
    await expect(score(P, [{ audio: "", secs: 1 }, { audio: "", secs: 1 }], async () => ({ text: "not json", tokensIn: 1, tokensOut: 1 }))).rejects.toThrow();
  });
  it("tells the model every scoring line of the lesson", () => {
    for (const id of PILOT) for (const r of pack(id).roleplay!.rubric) expect(systemFor(pack(id))).toContain(`- ${r.area}: ${r.good}`);
  });
});

describe("the door", () => {
  const cfg: Config = { origins: ["https://app.test"], codes: ["blue"], priceIn: 1, priceOut: 10 };
  const wav = Buffer.from(wavOf(new Float32Array(1600))).toString("base64");
  const good = { code: "blue", pack: P.id, answers: [{ audio: wav, secs: 6 }, { audio: wav, secs: 4 }] };
  let spent = 0;
  const free: Meter = { take: async () => "ok", settle: async (_, usd) => void (spent += usd) };
  const listen: Listen = async () => ({ text: JSON.stringify(draft()), tokensIn: 1000, tokensOut: 500 });
  const post = (body: unknown, o: { origin?: string; meter?: Meter; listen?: Listen } = {}) => handle(new Request("https://coach.test/", { method: "POST", headers: { origin: o.origin ?? "https://app.test" }, body: JSON.stringify(body) }), { [P.id]: P }, cfg, o.meter ?? free, o.listen ?? listen);

  it("answers the app, and only the app, with a pilot code and a pilot rehearsal", async () => {
    const r = await post(good);
    expect([r.status, r.headers.get("cache-control")]).toEqual([200, "no-store"]);
    expect(spent).toBeCloseTo(0.006);
    expect((await post(good, { origin: "https://evil.test" })).status).toBe(403);
    expect((await post({ ...good, code: "red" })).status).toBe(401);
    expect((await post({ ...good, pack: "IN-L2-2.5" })).status).toBe(400);
    expect((await post({ ...good, pack: "constructor" })).status).toBe(400);
    expect((await post({ ...good, answers: good.answers.slice(1) })).status).toBe(400);
    expect((await post({ ...good, answers: [{ audio: "aGVsbG8=", secs: 1 }, good.answers[1]] })).status).toBe(400);
  });
  it("does not call the model once a limit is reached", async () => {
    let calls = 0;
    const r = await post(good, { meter: { ...free, take: async () => "today" }, listen: async (...a) => (calls++, listen(...a)) });
    expect([r.status, await r.json(), calls]).toEqual([429, { error: "today" }, 0]);
  });
  it("says nothing about what was said when scoring fails", async () => {
    const r = await post(good, { listen: async () => { throw new Error("secret words"); } });
    expect([r.status, await r.text()]).toEqual([502, '{"error":"noscore"}']);
  });
  it("holds the daily and monthly limits, even with many calls at once", () => {
    let t = EMPTY;
    let r = "";
    for (let i = 0; i < 4; i++) [t, r] = takeFrom(t, "blue", "2027-01-05", "2027-01", 4, 1, 0.05);
    expect(r).toBe("ok");
    expect(takeFrom(t, "blue", "2027-01-05", "2027-01", 4, 1, 0.05)[1]).toBe("today");
    expect(takeFrom(t, "green", "2027-01-05", "2027-01", 4, 0.2, 0.05)[1]).toBe("month"); // four still held
    t = settleIn(t, "2027-01", 0.01, 0.05);
    expect(t.usd).toBeCloseTo(0.01);
    expect(takeFrom(t, "blue", "2027-01-06", "2027-01", 4, 1, 0.05)[1]).toBe("ok");
    expect(takeFrom({ ...t, usd: 99 }, "blue", "2027-02-01", "2027-02", 4, 1, 0.05)[1]).toBe("ok");
  });
});

it("has a line or an opening for every turn of the five", () => {
  expect(PILOT.map((id) => turnsOf(pack(id)).length)).toEqual([1, 2, 2, 2, 2]);
  expect(turnsOf(pack("IN-L1-1.1"))[0]).toMatch(/Where are we/);
  expect(turnsOf(pack("IN-L2-2.4"))[0]).toBeNull(); // “exceeds” is a rating, not a line
});
