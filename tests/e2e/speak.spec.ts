import { expect, test } from "@playwright/test";

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem("bp_skip", "1")));
const wide = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;

test("Speak: a sentence from home, fast talk, a number", async ({ page }) => {
  await page.goto("/accent");
  await page.getByRole("navigation", { name: "Speak" }).getByRole("link", { name: "Say it better" }).click();
  await page.getByRole("button", { name: "How they say it here" }).click();
  await expect(page.getByText("Here you’d say")).toBeVisible();
  await page.getByText("Please do the needful.").last().click();
  await expect(page.getByText("“Can you take care of this by Friday?”").last()).toBeVisible();
  await page.getByRole("button", { name: "Numbers and dates" }).click();
  await page.getByRole("region", { name: "Numbers" }).getByRole("button").first().click();
  await expect(page.getByText(/You got it|Not that one/)).toBeVisible();
  await page.getByRole("button", { name: "Fast talk" }).click();
  const game = page.getByRole("region", { name: "Fast talk" });
  await expect(game.getByRole("heading")).toHaveText("Tap. What did they say?");
  await game.getByRole("button").last().click();
  await expect(game.getByRole("heading")).toHaveText(/^“/);
  expect(await page.evaluate(wide)).toBeLessThanOrEqual(0);
});

test("Coach: rehearsals folded by room, one opens its lesson; the old address still works", async ({ page }) => {
  await page.goto("/practice");
  await expect(page).toHaveURL(/\/coach\/?$/);
  await expect(page.getByRole("heading", { name: "What do you need?" })).toBeVisible();
  await page.getByRole("navigation", { name: "Coach" }).getByRole("link", { name: "Rehearsals" }).click();
  await expect(page).toHaveURL(/\/coach\/rehearsals\/?$/);
  await expect(page.getByRole("heading", { name: "What do you need?" })).toHaveCount(0);
  await page.getByText("With your boss").click();
  await page.locator("details[open] a").first().click();
  await expect(page).toHaveURL(/\/lesson\/.*at=practice/);
});

test("Watch and Coach have no cards of their own: Today and Speak do", async ({ page }) => {
  for (const tab of ["/watch", "/coach/rehearsals", "/reference"]) {
    await page.goto(tab);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.getByRole("link", { name: /12 cards/ })).toHaveCount(0);
  }
});

for (const [tab, deck] of [["/americanisms", "speak"]] as const)
  test(`Swipe inside ${tab}: its own twelve, and the way back`, async ({ page }) => {
    await page.goto(tab);
    await page.getByRole("link", { name: /Swipe.*12 cards/ }).click();
    await expect(page).toHaveURL(new RegExp(`/swipe/${deck}`));
    await expect(page.getByRole("progressbar", { name: "Cards" })).toHaveAttribute("aria-valuenow", "1");
    await page.getByRole("link", { name: /Leave/ }).click();
    await expect(page).toHaveURL(new RegExp(`${tab}/?$`));
  });
