import { expect, test, type Page } from "@playwright/test";

const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
const PROFILE = { v: 3, answers: { time: "2plus", role: "ic", issues: ["speak-up"], goal: "promoted", scenarios: {} }, start: { clarity: 60, voice: 35, ownership: 50, tone: 50, visibility: 50, career: 50 }, startLevel: 1, order: ["1.5", "1.4", "1.1"], reasons: {}, createdAt: 1 };

test("the score, a skill, what raises it, and it goes up by what it said", async ({ page }) => {
  await page.addInitScript((p) => { if (!localStorage.bp_profile) { localStorage.bp_profile = JSON.stringify(p); localStorage.bp_lens = "US"; } }, PROFILE);
  await page.goto("/today");
  const card = page.getByRole("region", { name: "Your score" });
  const ring = page.getByRole("region", { name: "Today’s ring" });
  await expect(ring).toContainText("0/2");
  await expect(ring).toContainText("12 cards");
  await expect(card.getByText("to reach 50")).toBeVisible();
  await fits(page);
  await card.getByRole("link", { name: /^Voice 35/ }).click();
  await page.waitForURL(/\/me\/skills\/voice/);
  await expect(page.getByRole("heading", { level: 1, name: "Voice" })).toBeVisible();
  const first = page.getByRole("region", { name: "Raise it" }).getByRole("listitem").first();
  const n = Number((await first.locator(".stat").innerText()).replace("+", ""));
  expect(n).toBeGreaterThan(2);
  await fits(page);
  // the lesson, done in full, with one question missed in the cards
  const href = (await first.getByRole("link").getAttribute("href"))!, id = href.match(/US-L\d-[\d.]+/)![0];
  await page.evaluate((id) => {
    const d = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 864e5);
    localStorage.bp_lessons = JSON.stringify({ [id]: { step: 9, steps: 10, answers: {}, done: true, completedAt: Date.now(), quizRight: 3, quizTotal: 3 } });
    localStorage.bp_ring = JSON.stringify(d);
    localStorage.bp_feed = JSON.stringify({ seen: [], missed: {}, days: { [d]: { rounds: [[]], marks: {}, at: 12 } } });
  }, id);
  await page.reload();
  await expect(page.getByLabel(`Voice: ${35 + n} of 100`)).toBeVisible();
  await expect(page.getByText(`+${n} this week`)).toBeVisible();
  await page.goto("/today");
  await expect(page.getByText("Ring closed")).toBeVisible();
  await expect(ring).toContainText("2/2");
  await page.evaluate((id) => { localStorage.bp_answers = JSON.stringify({ [`quiz:${id}-q1`]: [20000, 0] }); }, id);
  await page.goto("/me/skills/voice");
  await expect(page.getByRole("region", { name: "You missed this" }).getByText("What works here")).toBeVisible();
  await fits(page);
});

test("each skill has its own minute: it plays on the skill's page and in Videos", async ({ page }) => {
  await page.addInitScript((p) => { localStorage.bp_profile = JSON.stringify(p); localStorage.bp_lens = "US"; }, PROFILE);
  await page.goto("/me/skills/tone");
  await page.getByRole("button", { name: /Tone in a minute/ }).click();
  const film = page.getByRole("dialog", { name: "Tone" });
  await expect(film.locator("video")).toHaveAttribute("src", /toon-tone\.mp4/);
  await film.locator("video").dispatchEvent("ended");
  await film.getByRole("button", { name: "Done" }).click();
  await expect(page.getByLabel("Watched")).toBeVisible();
  await fits(page);
  await page.goto("/watch");
  await expect(page.getByRole("region", { name: "The Six Skills" }).getByRole("listitem")).toHaveCount(6);
});
