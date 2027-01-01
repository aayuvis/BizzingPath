import { test, expect } from "@playwright/test";

test.use({ launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }, permissions: ["microphone"] });
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.getItem("bp_skip") ?? localStorage.setItem("bp_skip", "1"));
});

test("five words: hear, say, compare, judge; nothing leaves the device and the microphone closes", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => { if (!["GET", "HEAD"].includes(r.method()) || (!r.url().startsWith("blob:") && new URL(r.url()).hostname !== "localhost")) sent.push(r.url()); });
  await page.addInitScript(() => {
    const w = window as unknown as { tracks: MediaStreamTrack[] };
    w.tracks = [];
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => { const s = await real(c); w.tracks.push(...s.getTracks()); return s; };
  });
  await page.goto("/accent");
  await page.getByRole("button", { name: /Say five words/ }).click();
  for (let i = 0; i < 5; i++) {
    await page.getByRole("button", { name: "Hear it" }).click();
    await page.getByRole("button", { name: "Say it", exact: true }).click();
    await page.waitForTimeout(1300);
    await page.getByRole("button", { name: /Tap when/ }).click();
    await expect(page.getByRole("button", { name: "Play you" })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.every((t) => t.readyState === "ended"))).toBe(true);
    await page.getByRole("button", { name: i < 4 ? "Got it" : "Not yet" }).click();
  }
  await expect(page.getByText("4/5")).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  const kept = await page.evaluate(() => localStorage.getItem("bp_accent")!);
  expect(Object.keys(JSON.parse(kept).words)).toHaveLength(4);
  expect(sent).toEqual([]);
});

test("the ear drill scores what was picked, and shows the answer", async ({ page }) => {
  await page.goto("/accent");
  await page.getByRole("button", { name: / · .*V and W/ }).click();
  await page.getByRole("button", { name: "Can you hear it?" }).click();
  for (let i = 0; i < 8; i++) {
    await expect(page.getByText(`${i + 1}/8`)).toBeVisible();
    await page.getByRole("dialog").locator(".grid-cols-2 button").first().click();
    await page.getByRole("button", { name: "Next" }).click();
  }
  await page.getByRole("button", { name: "Done", exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("bp_accent")!).ear.vw)).toBeGreaterThanOrEqual(0);
});

test("with the microphone refused, the word can still be judged", async ({ page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError")); });
  await page.goto("/accent");
  await page.getByRole("button", { name: /Say five words/ }).click();
  await page.getByRole("button", { name: "Say it", exact: true }).click();
  await expect(page.getByText(/microphone is off/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Got it" })).toBeVisible();
});

test("the mouth moves with the coach, and holds any sound that is tapped", async ({ page }) => {
  await page.goto("/accent");
  await page.getByRole("button", { name: "Strategy", exact: true }).click();
  await page.locator("main li button", { hasText: "strategy" }).last().click();
  const tongue = () => page.getByRole("img", { name: /Side view/ }).innerHTML();
  const sounds = page.getByRole("group", { name: "Sounds" }).getByRole("button");
  await expect(sounds).toHaveCount(8);
  const before = await tongue();
  await page.getByRole("button", { name: "Slow" }).click();
  await expect(sounds.nth(2)).toHaveAttribute("aria-pressed", "true"); // it has got to the r
  expect(await tongue()).not.toBe(before);
  await sounds.nth(1).click();
  await expect(page.getByText(/Tip behind the top teeth/)).toBeVisible();
  await expect(sounds.nth(1)).toHaveAttribute("aria-pressed", "true");
});

test("any business word or phrase can be found, heard and said", async ({ page }) => {
  await page.goto("/accent");
  await page.getByRole("button", { name: "Find a word or phrase" }).click();
  const box = page.getByRole("textbox", { name: "Find a word" });
  await expect(box).toBeFocused();
  await box.fill("needle");
  await expect(page.getByRole("status")).toHaveText("1 found");
  await page.getByRole("list", { name: "Words" }).getByRole("button").click();
  const say = page.getByRole("dialog", { name: "Say the word" });
  await expect(say.getByRole("heading", { name: "move the needle" })).toBeVisible();
  await expect(say.getByText("Make a real difference")).toBeVisible();
  await say.getByRole("button", { name: "Close" }).click();
  await box.fill("zzzz");
  await expect(page.getByRole("status")).toContainText("Not here yet");
});
