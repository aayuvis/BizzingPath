import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { ASKS } from "../../lib/check";

const DAY = 86_400_000;
const store = (page: Page, k: string) => page.evaluate((x) => JSON.parse(localStorage.getItem(x) ?? "null"), k);
async function fits(page: Page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw, "horizontal overflow").toBeLessThanOrEqual(cw);
}
const PROFILE = { v: 3, answers: { time: "2plus", role: "director", issues: [], goal: "land", scenarios: {} }, startLevel: 3, reasons: {}, createdAt: 1, start: { clarity: 50, voice: 50, ownership: 50, tone: 50, visibility: 50, career: 50 }, order: ["0.3", "0.1"] };
const seed = (page: Page, data: Record<string, unknown>) => page.addInitScript((d) => { for (const [k, v] of Object.entries(d)) if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); }, { bp_skip: 1, ...data });
const taps = (n: (i: number) => number) => Object.fromEntries(ASKS.map((x, i) => [x.key, n(i)]));

test("the full check: optional, stops half way and carries on, then shows every skill and puts lessons on the path", async ({ page }) => {
  await page.goto("/me"); // nobody is asked for it before day 21
  await seed(page, { bp_profile: PROFILE, bp_feed: { seen: [], missed: {}, days: Object.fromEntries(Array.from({ length: 21 }, (_, i) => [20000 + i, { rounds: [[]], marks: {}, at: 12 }])) } });
  await page.goto("/me");
  await expect(page.getByText("You don’t have to.")).toBeVisible();
  await page.getByRole("link", { name: "Take the full check" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("heading", { name: ASKS[0].q })).toBeVisible();
  await page.getByRole("button", { name: "Never" }).click();
  await page.getByRole("button", { name: "Usually" }).click();
  await expect(page.getByRole("heading", { name: ASKS[2].q })).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: "Usually" })).toHaveAttribute("aria-pressed", "true");
  await fits(page);
  await page.getByRole("link", { name: "Finish later" }).click();
  await expect(page.getByText(`You’re 2 of ${ASKS.length} in.`)).toBeVisible();
  await page.getByRole("link", { name: "Carry on" }).click();
  await page.getByRole("button", { name: "Carry on from 3" }).click();
  for (let i = 2; i < ASKS.length; i++) {
    await expect(page.getByRole("heading", { name: ASKS[i].q })).toBeVisible();
    await page.keyboard.press(String((i % 5) + 1));
  }
  await page.waitForURL(/\/me\/skills/);
  await expect(page.getByLabel(/^Overall \d+ of 100$/)).toBeVisible();
  await expect(page.locator("details li")).toHaveCount(ASKS.length / 2);
  await fits(page);
  await page.getByRole("button", { name: /on my path$/ }).click();
  await expect(page.getByRole("button", { name: "They’re next on your path" })).toBeDisabled();
  const plan = await store(page, "bp_profile");
  expect(plan.reasons[plan.order[0]]).toMatch(/^From your check: /);
  await page.goto("/path");
  await expect(page.getByText(/^From your check: /).first()).toBeVisible();
  await page.goto("/me");
  await expect(page.getByText("First check", { exact: true })).toBeVisible();
  await expect(page.getByText(/^Next check: /)).toBeVisible();
});

test("a lesson and a video after the check move the rating; time alone does not", async ({ page }) => {
  const at = Date.now() - 10 * DAY;
  await seed(page, { bp_profile: PROFILE, bp_check: { v: 1, checks: [{ at, a: taps(() => 2) }] } });
  await page.goto("/me/skills");
  const bar = page.getByRole("img", { name: /^Answer first:/ });
  await expect(bar).toHaveAccessibleName("Answer first: 50 of 100");
  await page.evaluate(() => localStorage.setItem("bp_toons", JSON.stringify({ "toon-slides": Date.now() })));
  await page.reload();
  await expect(bar).toHaveAccessibleName(/^Answer first: 53 of 100, first check 50$/);
  await page.evaluate(() => localStorage.setItem("bp_lessons", JSON.stringify({ "IN-L1-1.1": { step: 0, steps: 1, answers: {}, done: true, completedAt: Date.now(), quizRight: 3, quizTotal: 3 } })));
  await page.reload();
  await expect(bar).toHaveAccessibleName(/^Answer first: 75 of 100/);
});

test("thirty days on, Today asks once, quietly, and the new check sits beside the first", async ({ page }) => {
  const at = Date.now() - 31 * DAY;
  await seed(page, { bp_profile: PROFILE, bp_check: { v: 1, checks: [{ at, a: taps(() => 2) }] } });
  await page.goto("/today");
  await expect(page.getByText("What has changed at work?")).toBeVisible();
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByText("What has changed at work?")).toHaveCount(0);
  await page.goto("/me");
  await expect(page.getByRole("link", { name: "Take it again" })).toBeVisible();
  await page.evaluate((a) => { const l = JSON.parse(localStorage.getItem("bp_check")!); localStorage.setItem("bp_check", JSON.stringify({ ...l, draft: a })); }, Object.fromEntries(Object.entries(taps(() => 3)).slice(0, -1)));
  await page.goto("/check");
  await page.getByRole("button", { name: `Carry on from ${ASKS.length}` }).click();
  await page.getByRole("button", { name: "Usually" }).click();
  await page.waitForURL(/\/me\/skills/);
  await expect(page.getByText("Check 2")).toBeVisible();
  expect((await store(page, "bp_check")).checks).toHaveLength(2);
});

test("a lesson shows its videos and their question; a film plays inside it and its keys stay its own", async ({ page }) => {
  const pack = (JSON.parse(readFileSync("public/data/path-IN.json", "utf8")) as { id: string; beforeAfter: unknown[] }[]).find((p) => p.id === "IN-L1-1.1")!;
  await seed(page, { bp_lessons: { "IN-L1-1.1": { step: 0, steps: 1, order: 3, answers: Object.fromEntries(pack.beforeAfter.map((_, i) => [`pair${i}`, 1])), beats: 99, revealed: 99 } } });
  await page.goto("/lesson/IN-L1-1.1");
  const see = page.getByRole("heading", { name: "See it happen" });
  for (let i = 0; i < 30 && !(await see.isVisible()); i++) await page.getByRole("button", { name: /^(Continue|Next row|Go on)$/ }).click();
  await expect(see).toBeVisible();
  await fits(page);
  await expect(page.getByRole("region", { name: "Your turn" })).toBeVisible();
  await page.getByRole("button", { name: /^Answer First/i }).click();
  const film = page.getByRole("dialog", { name: "Answer First" });
  await expect(film).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(film).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.querySelector("audio")?.readyState ?? 0)).toBeGreaterThan(0);
  await page.evaluate(() => { const a = document.querySelector("audio")!; a.currentTime = a.duration - 0.5; return a.play().catch(() => {}); });
  await film.getByRole("button", { name: "Back to the lesson" }).click();
  await expect(see).toBeVisible();
  await expect(page.getByRole("button", { name: /^Answer First/i }).getByLabel("Seen")).toBeVisible();
});

test("a real life plays inside its lesson, beside the funny one", async ({ page }) => {
  const pack = (JSON.parse(readFileSync("public/data/path-IN.json", "utf8")) as { id: string; beforeAfter: unknown[] }[]).find((p) => p.id === "IN-L1-1.6")!;
  await seed(page, { bp_lessons: { "IN-L1-1.6": { step: 0, steps: 1, order: 3, answers: Object.fromEntries(pack.beforeAfter.map((_, i) => [`pair${i}`, 1])), beats: 99, revealed: 99 } } });
  await page.goto("/lesson/IN-L1-1.6");
  const see = page.getByRole("heading", { name: "See it happen" });
  for (let i = 0; i < 30 && !(await see.isVisible()); i++) await page.getByRole("button", { name: /^(Continue|Next row|Go on)$/ }).click();
  await page.getByRole("button", { name: /^The other half of the credit/i }).click();
  const film = page.getByRole("dialog", { name: "The other half of the credit" });
  await expect(film.locator("video")).toHaveAttribute("src", /up-subbarow\.mp4$/);
  await film.getByRole("button", { name: "Back to the lesson" }).click();
  await expect(see).toBeVisible();
});
