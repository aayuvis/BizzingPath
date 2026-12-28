import { expect, test, type Page } from "@playwright/test";

test.use({ launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }, permissions: ["microphone"] });
const seed = (page: Page, more: Record<string, string> = {}) => page.addInitScript((m) => { if (localStorage.bp_skip) return; localStorage.bp_skip = "1"; localStorage.bp_lens = "IN"; for (const [k, v] of Object.entries(m)) localStorage[k] = v; }, more);
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

test("pronounce better, day 1: at home and here, hear it, five words, one line; then it is day 2", async ({ page }) => {
  await seed(page);
  await page.goto("/accent");
  await expect(page.getByText("Day 1 of 30")).toBeVisible();
  await fits(page);
  await page.getByRole("button", { name: "Start day 1 · 5 min" }).click();
  const d = page.getByRole("dialog");
  await expect(d.getByRole("heading", { name: "R at the start" })).toBeVisible();
  await expect(d.getByText("Where you learned it: India")).toBeVisible();
  await d.getByRole("button", { name: "Can you hear it?" }).click();
  for (let i = 0; i < 6; i++) {
    await expect(d.getByText(`${i + 1}/6`)).toBeVisible();
    await d.locator(".grid-cols-2 button").first().click();
    await d.getByRole("button", { name: "Next" }).click();
  }
  await d.getByRole("button", { name: "Now say it" }).click();
  for (let i = 0; i < 5; i++) {
    await d.getByRole("button", { name: "Say it", exact: true }).click();
    await page.waitForTimeout(700);
    await d.getByRole("button", { name: /Tap when/ }).click();
    await d.getByRole("button", { name: "Got it" }).click();
  }
  await expect(d.getByText("Say this one today")).toBeVisible();
  await d.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Day 2 of 30 · today is done")).toBeVisible();
  expect(await page.evaluate(() => [Object.keys(JSON.parse(localStorage.bp_course).accent), !!localStorage.bp_ring])).toEqual([["r1"], true]);
});

test("speak like it's from here: eight things, one at a time, and a program opens its own day", async ({ page }) => {
  await seed(page);
  await page.goto("/americanisms?step=melt");
  const d = page.getByRole("dialog", { name: "Words that melt" });
  for (let i = 0; i < 8; i++) {
    const open = d.getByRole("button", { name: "How they say it here" }), next = d.getByRole("button", { name: i < 7 ? "Next" : "Finish", exact: true });
    await expect(d.getByRole("progressbar")).toHaveAttribute("aria-valuenow", String(i));
    if (await open.count()) await open.click();
    else await d.locator("[aria-live=polite] button").first().click();
    await fits(page);
    await next.click();
  }
  await expect(d.getByText("Say this one today")).toBeVisible();
  await d.getByRole("button", { name: "Done" }).click();
  await page.goto("/journeys/fromhere");
  await expect(page.getByText(/1 of 30 done/)).toBeVisible();
});

test("your work style: twenty taps, four words, somebody else, and a page to send; the score stays put", async ({ page }) => {
  await seed(page);
  const sent: string[] = [];
  page.on("request", (r) => { if (!["GET", "HEAD"].includes(r.method())) sent.push(r.url()); });
  await page.goto("/me");
  await page.getByRole("link", { name: "Find out" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  for (let i = 0; i < 20; i++) { await expect(page.getByText(`${i + 1}/20`)).toBeVisible(); await page.keyboard.press("2"); }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Straight\s*Fast\s*The work\s*Planned/i);
  await fits(page);
  await page.getByRole("button", { name: /Read the other person/ }).click();
  for (let i = 0; i < 4; i++) await page.locator("main .grid button").nth(i === 1 ? 0 : 1).click();
  await expect(page.getByRole("heading", { name: "You differ on one thing" })).toBeVisible();
  await expect(page.locator("main section").first()).toContainText("When it’s solid");
  await fits(page);
  await page.getByRole("button", { name: "Your work style" }).click();
  await page.getByRole("button", { name: /How to work with me/ }).click();
  await expect(page.getByRole("button", { name: "Copy it" })).toBeVisible();
  const kept = await page.evaluate(() => localStorage.bp_style);
  expect(JSON.parse(kept).done).toEqual(["you", "them", "page"]);
  expect(Object.keys(JSON.parse(kept))).toEqual(["a", "done"]);
  expect(await page.evaluate(() => localStorage.bp_answers ?? null)).toBeNull();
  expect(sent).toEqual([]);
});
