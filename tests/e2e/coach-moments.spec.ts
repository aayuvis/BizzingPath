import { expect, test, type Page } from "@playwright/test";

const noSideways = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

test("The raise: three taps, a plan, the pocket card, and the next day it asks", async ({ page }) => {
  const bad: string[] = [];
  page.on("response", (r) => r.status() >= 400 && bad.push(r.url()));
  await page.clock.setFixedTime(new Date("2027-01-05T09:00:00")); // a Tuesday
  await page.addInitScript(() => { localStorage.setItem("bp_skip", "1"); localStorage.setItem("bp_lens", "IN"); });
  await page.goto("/coach/up");
  await page.getByRole("link", { name: "Ask for a raise" }).click();
  await page.getByRole("button", { name: "A strong year" }).click();
  await page.getByRole("button", { name: "They’ll say no" }).click();
  await page.getByRole("button", { name: "Thursday" }).click();
  await expect(page.getByRole("heading", { name: /Can we talk about my pay/ })).toBeVisible();
  await expect(page.getByText("Your raise talk, Thursday")).toBeVisible();
  // their line first, yours after a tap
  const line = page.getByRole("button", { name: "There’s no budget this year." });
  await expect(page.getByText(/When is the next budget set/)).toHaveCount(0);
  await line.click();
  await expect(page.getByText(/When is the next budget set/)).toBeVisible();
  await expect(page.getByRole("region", { name: "How it’s read here" })).toContainText("Ask after a clear win");
  await expect(page.getByRole("link", { name: /Rehearse it/ })).toHaveAttribute("href", /\/lesson\/IN-L2-2\.5\/?\?at=practice/);
  await noSideways(page);
  await page.reload();
  await expect(page.getByText("Your raise talk, Thursday")).toBeVisible();
  await page.getByRole("button", { name: "Show my pocket card" }).click();
  const card = page.getByRole("dialog", { name: "Pocket card" });
  await expect(card.getByText("A number, a day or a name.")).toBeVisible();
  expect(await card.evaluate((d) => d.firstElementChild!.scrollHeight - d.firstElementChild!.clientHeight), "the card fits one screen").toBeLessThanOrEqual(1);
  await card.getByRole("button", { name: "I’m ready" }).click();
  await expect(page.getByRole("link", { name: /Thursday.*Ask for a raise/ })).toBeVisible();
  await noSideways(page);

  await page.clock.setFixedTime(new Date("2027-01-08T09:00:00"));
  await page.reload();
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
  await page.getByRole("button", { name: "Prepare it again" }).click();
  await expect(page.getByRole("button", { name: "A strong year" })).toBeVisible();
  expect(bad).toEqual([]);
});

for (const half of [0, 1]) test(`All twenty open, half ${half + 1}, and none is wider than the screen; the card fits`, async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/coach/up");
  const tiles = page.getByRole("main").locator("li a");
  await expect(tiles).toHaveCount(20);
  const hrefs = await tiles.evaluateAll((a) => a.map((x) => x.getAttribute("href")!));
  for (const h of hrefs.filter((_, i) => i % 2 === half)) {
    await page.goto(h);
    for (let i = 0; i < 2; i++) await page.getByRole("region").getByRole("button").first().click();
    await page.getByRole("button", { name: "No day yet" }).click();
    await expect(page.getByRole("region", { name: "Your first line" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Get it on the calendar" })).toBeVisible();
    await noSideways(page);
    await page.getByRole("button", { name: "Show my pocket card" }).click();
    const over = await page.getByRole("dialog").evaluate((d) => d.firstElementChild!.scrollHeight - d.firstElementChild!.clientHeight);
    expect(over, h).toBeLessThanOrEqual(1);
  }
});
