import { test, expect, type Page } from "@playwright/test";

/** Only for a build with the pilot on: npm run e2e:coach. The coach's replies are played by the test. */
const COACH = process.env.NEXT_PUBLIC_COACH_URL ?? "";
test.skip(!COACH, "the coach is off in this build");
test.use({ launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }, permissions: ["microphone"] });

const card = (overall: number, better: string | null) => ({
  status: "ok", overall, transcript: ["secret words"], wpm: 140, fillers: 1, refer: false,
  rows: ["Speed", "Options", "Blame", "Twist"].map((area) => ({ area, quote: "x", why: "Heard early.", score: overall })),
  landed: { quote: "Friday is at risk.", why: "Clear." },
  change: better && { original: "Maybe Monday.", better, why: "Firmer." },
});
async function play(page: Page, replies: { status: number; body: object }[]) {
  const sent: { url: string; body: { code: string; pack: string; answers: { audio: string; secs: number }[] } }[] = [];
  await page.route(COACH, (r) => {
    sent.push({ url: r.request().url(), body: r.request().postDataJSON() });
    const n = replies[Math.min(sent.length, replies.length) - 1];
    return r.fulfill({ status: n.status, json: n.body, headers: { "access-control-allow-origin": "*" } });
  });
  await page.addInitScript(() => {
    localStorage.setItem("bp_skip", "1");
    const w = window as unknown as { tracks: MediaStreamTrack[] };
    w.tracks = [];
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => { const s = await real(c); w.tracks.push(...s.getTracks()); return s; };
  });
  await page.goto("/lesson/IN-L1-1.3?at=practice");
  return sent;
}
const open = (page: Page) => page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.filter((t) => t.readyState === "live").length);
const turnOn = async (page: Page) => { await page.getByLabel("Pilot code").fill("blue"); await page.getByRole("button", { name: "Turn on the coach" }).click(); };
const say = async (page: Page) => {
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "Answer", exact: true }).click();
    await page.waitForTimeout(1300);
    await page.getByRole("button", { name: "I’ve answered" }).click();
  }
};

test("asks first, scores both answers, shows one change, and the second go shows the gain", async ({ page }) => {
  const sent = await play(page, [{ status: 200, body: card(3, "I recommend Monday.") }, { status: 200, body: card(4.5, null) }]);
  await expect(page.getByText(/recording goes to our server/)).toBeVisible();
  expect([sent.length, await open(page)]).toEqual([0, 0]);
  await turnOn(page);
  await say(page);
  await expect(page.getByText("I recommend Monday.")).toBeVisible();
  expect(await open(page)).toBe(0);
  expect(sent[0].body).toMatchObject({ code: "blue", pack: "IN-L1-1.3" });
  expect(sent[0].body.answers).toHaveLength(2);
  expect(Buffer.from(sent[0].body.answers[0].audio, "base64").toString("latin1", 0, 4)).toBe("RIFF");
  expect(Object.keys(sent[0].body).sort()).toEqual(["answers", "code", "pack"]);
  await page.getByRole("button", { name: "Say it again" }).click();
  await say(page);
  await expect(page.getByText("+1.5")).toBeVisible();
  // nothing said, and no score, is kept on the device
  const kept = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(kept).not.toMatch(/secret words|I recommend Monday|Friday is at risk/);
});

test("a wrong code asks again; a used-up day says so and lets you rehearse without it", async ({ page }) => {
  await play(page, [{ status: 401, body: { error: "code" } }, { status: 429, body: { error: "today" } }]);
  await turnOn(page);
  await say(page);
  await expect(page.getByText(/That code isn’t in the pilot/)).toBeVisible();
  await turnOn(page);
  await say(page);
  await expect(page.getByText(/resets tomorrow/)).toBeVisible();
  await page.getByRole("button", { name: "Rehearse without it" }).click();
  await expect(page.getByText(/recording goes to our server/)).toHaveCount(0);
});

test("leaving while recording closes the microphone and sends nothing", async ({ page }) => {
  const sent = await play(page, [{ status: 200, body: card(3, null) }]);
  await turnOn(page);
  await page.getByRole("button", { name: "Answer", exact: true }).click();
  await expect(page.getByRole("button", { name: "I’ve answered" })).toBeVisible();
  expect(await open(page)).toBe(1);
  await page.getByRole("link", { name: /^Leave/ }).click();
  await expect(page.getByRole("button", { name: "I’ve answered" })).toHaveCount(0);
  await expect.poll(() => open(page)).toBe(0);
  expect(sent).toHaveLength(0);
});

test("someone in distress gets people, not a score", async ({ page }) => {
  await play(page, [{ status: 200, body: { ...card(3, null), status: "distress", overall: null, rows: [], landed: null } }]);
  await turnOn(page);
  await say(page);
  await expect(page.getByText(/call or text 988/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Say it again" })).toHaveCount(0);
});
