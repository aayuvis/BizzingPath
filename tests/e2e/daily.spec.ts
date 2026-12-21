import { readdirSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";

const log = (page: Page) => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("bp_daily") ?? "{}"))[0] as { picks: boolean[]; comeback?: number; done?: boolean });
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.getItem("bp_skip") ?? localStorage.setItem("bp_skip", "1"));
});

test("the Daily starts on Today, plays through, keeps its place, and is done once", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/today");
  await page.getByRole("button", { name: "Lands", exact: true }).click();
  await page.waitForURL(/\/daily/);
  await expect(page.getByText(/^(Good read|Not here)\.$/)).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Falls flat", exact: true }).click();
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeVisible();
  // Leaving loses nothing.
  await page.goto("/today");
  await page.getByRole("link", { name: "Carry on" }).click();
  for (let i = 2; i < 7; i++) {
    await page.getByRole("button", { name: i % 2 ? "Lands" : "Falls flat", exact: true }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
  }
  await page.getByRole("button", { name: /Answer out loud/ }).click();
  await page.getByRole("button", { name: "I’ve answered" }).click();
  await expect(page.getByText("What lands")).toBeVisible();
  await page.getByRole("button", { name: "Nearly" }).click();
  for (let i = 0; i < 20 && !(await page.getByRole("button", { name: "Finish" }).isVisible()); i++) await page.getByRole("button", { name: /^(Go on|So\?)$/ }).click();
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByText("Done for today")).toBeVisible();
  const d = await log(page);
  expect(d.picks).toHaveLength(7);
  expect(d).toMatchObject({ comeback: 1, done: true });
  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "Done for today" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("a card can be swiped", async ({ page }) => {
  await page.goto("/daily");
  const card = page.locator(".cursor-grab");
  const b = (await card.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + 60);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 30, b.y + 60); // a nudge is not a choice
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeHidden();
  await page.mouse.move(b.x + b.width / 2, b.y + 60);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 150, b.y + 60, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeVisible();
  expect((await log(page)).picks).toHaveLength(1);
});

test("Listen plays the recording, from this site only", async ({ page }) => {
  test.skip(readdirSync("public/audio").filter((f) => f.endsWith(".mp3")).length < 3000, "clips not recorded yet");
  const got: string[] = [];
  page.on("request", (r) => r.url().includes("/audio/") && got.push(r.url()));
  await page.goto("/lesson/IN-L1-1.1");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Listen to this card" }).click();
  await expect.poll(() => got.some((u) => /localhost.*\/audio\/[a-z0-9]+\.mp3$/.test(u))).toBe(true);
  await expect(page.getByRole("button", { name: "Listen to this card" })).toHaveAttribute("aria-pressed", "true");
});
