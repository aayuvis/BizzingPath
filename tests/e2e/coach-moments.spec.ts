import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const noSideways = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

const IDS = (JSON.parse(readFileSync("data/coach/moments.json", "utf8")) as { id: string }[]).map((m) => m.id);
const tap = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).click();
const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

test("The raise, as a chat: you pick, they push back, the coach answers, and the next day it asks", async ({ page }) => {
  const bad: string[] = [];
  page.on("response", (r) => r.status() >= 400 && bad.push(r.url()));
  await page.clock.setFixedTime(new Date("2027-01-05T09:00:00")); // a Tuesday
  await page.addInitScript(() => { localStorage.setItem("bp_skip", "1"); localStorage.setItem("bp_lens", "IN"); });
  await page.goto("/coach");
  await tap(page, "A hard talk is coming");
  await tap(page, "My boss");
  await page.getByRole("link", { name: "Ask for a raise" }).click();
  const log = page.getByRole("log");
  await tap(page, "A strong year");
  await tap(page, "They’ll say no");
  await tap(page, "Thursday");
  await expect(log.getByText(/Can we talk about my pay/)).toBeVisible();
  // the first one badly: the coach says how it's taken, and gives the better line
  await expect(log.getByText("There’s no budget this year.")).toBeVisible();
  await expect(log.getByText(/When is the next budget set/)).toHaveCount(0);
  await tap(page, /Maybe next year/);
  await expect(log.getByText(/You just closed it yourself/)).toBeVisible();
  await expect(log.getByText(/When is the next budget set/)).toBeVisible();
  // the newest is on the screen, above the tab bar
  await expect(page.getByRole("group", { name: "Pick one" }).getByRole("button").last()).toBeInViewport();
  for (let i = 0; i < 2; i++) await page.getByRole("group", { name: "Pick one" }).getByRole("button").first().click();
  await tap(page, "No, I’m ready");
  await expect(log.getByText("Ask after a clear win")).toBeVisible();
  await expect(log.getByText("I’ll ask you how it went.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Rehearse it out loud" })).toHaveAttribute("href", /\/lesson\/IN-L2-2\.5\/?\?at=practice/);
  await noSideways(page);
  // coming back: it knows the day
  await page.reload();
  await expect(log.getByText(/Your raise talk, Thursday/)).toBeVisible();
  await tap(page, "Show my pocket card");
  const card = page.getByRole("dialog", { name: "Pocket card" });
  await expect(card.getByText("A number, a day or a name.")).toBeVisible();
  await card.getByRole("button", { name: "I’m ready" }).click();
  await expect(page.getByRole("link", { name: /Thursday.*Ask for a raise/ })).toBeVisible();
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /Your raise talk.*Thursday/ })).toHaveAttribute("href", /\/coach\/up\/raise/);
  await noSideways(page);

  await page.clock.setFixedTime(new Date("2027-01-08T09:00:00"));
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /How did it go\?.*Your raise talk/ })).toBeVisible();
  await page.goto("/coach");
  const ask = page.getByRole("region", { name: "How did it go?" });
  await ask.getByRole("button", { name: "It hasn’t happened yet" }).click();
  await page.clock.setFixedTime(new Date("2027-01-11T09:00:00"));
  await page.goto("/coach/up/raise");
  await ask.getByRole("button", { name: "It went well" }).click();
  await ask.getByRole("button", { name: "A date and a number" }).click();
  await expect(ask.getByText(/Send two lines tonight/)).toBeVisible();
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem("bp_moments")!));
  expect(kept).toHaveLength(1);
  expect(kept[0]).toMatchObject({ id: "raise", picks: ["year", "no"], how: "well", what: "date" });
  await tap(page, "Prepare it again");
  await expect(page.getByRole("button", { name: "A strong year" })).toBeVisible();
  expect(bad).toEqual([]);
});

test("the job plan and the interview plan are two taps from Coach", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/coach");
  for (const [say, to] of [["Just starting", /\/jobs/], ["I have an interview", /\/interview/]] as const) {
    await tap(page, "I’m looking for a job");
    await tap(page, say);
    const hrefs = await page.getByRole("region", { name: "For you" }).getByRole("link").evaluateAll((a) => a.map((x) => x.getAttribute("href")!));
    expect(hrefs.some((h) => to.test(h)), hrefs.join()).toBe(true);
    await tap(page, "Something else");
  }
});

test("The six rooms open on every talk", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/coach");
  const found: string[] = [];
  for (let i = 0; i < 6; i++) {
    await tap(page, "A hard talk is coming");
    await page.getByRole("group", { name: "Pick one" }).getByRole("button").nth(i).click();
    await noSideways(page);
    found.push(...(await page.getByRole("main").locator("li a").evaluateAll((a) => a.map((x) => x.getAttribute("href")!.split("/")[3] || "interview"))));
    await tap(page, "Something else");
  }
  expect(found.sort()).toEqual([...IDS].sort());
});

for (const part of [0, 1, 2, 3]) test(`Every talk runs to the end, part ${part + 1} of 4; nothing is wider than the screen and the card fits`, async ({ page }) => {
  await calm(page);
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  for (const id of IDS.filter((_, i) => i % 4 === part)) {
    await page.goto(`/coach/up/${id}`);
    const picks = page.getByRole("group", { name: "Pick one" }).getByRole("button");
    await picks.first().click();
    await picks.first().click();
    await tap(page, "No day yet");
    const card = page.getByRole("button", { name: "Show my pocket card" });
    for (let i = 0; i < 14; i++) {
      await expect(picks.first()).toBeVisible();
      if (await card.isVisible()) break;
      await picks.nth(i % 2 && !(await page.getByRole("button", { name: "Yes, keep going" }).isVisible()) ? 1 : 0).click();
    }
    await expect(page.getByRole("log").getByText("That’s everything I’d expect them to say.")).toBeVisible();
    await noSideways(page);
    await card.click();
    const over = await page.getByRole("dialog").evaluate((d) => d.firstElementChild!.scrollHeight - d.firstElementChild!.clientHeight);
    expect(over, id).toBeLessThanOrEqual(1);
  }
});
