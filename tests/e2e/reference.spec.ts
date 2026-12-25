import { test, expect } from "@playwright/test";

test("Get the reference: found in Speak; guess a saying, answer the small talk, follow a game, get the joke", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  const bad: string[] = [];
  page.on("response", (r) => r.status() >= 400 && bad.push(r.url()));
  await page.goto("/accent");
  await page.getByRole("navigation", { name: "Speak" }).getByRole("link", { name: "Sayings" }).click();
  const game = page.getByRole("region", { name: "What did they mean?" });
  const first = await game.getByRole("heading").textContent();
  await game.getByRole("button").first().click();
  await expect(game.getByText(/You got it|Not that one/)).toBeVisible();
  await game.getByRole("button", { name: "Next one" }).click();
  await expect(game.getByRole("heading")).not.toHaveText(first!);
  await page.getByRole("button", { name: /^Skip it/ }).click();
  await page.getByText("Open the kimono").click();
  await expect(page.getByText("“Let me show you the full numbers.”")).toBeVisible();
  await page.getByRole("button", { name: "Small talk" }).click();
  await page.getByRole("button", { name: "Show me a good one" }).click();
  await expect(page.getByText("How about you? Do anything fun?")).toBeVisible();
  await page.getByRole("button", { name: "Next moment" }).click();
  await expect(page.getByText("Walking past in the hallway")).toBeVisible();
  await page.getByRole("button", { name: "Sports" }).click();
  await page.getByRole("button", { name: "Baseball" }).click();
  await expect(page.getByText(/the pitcher is your bowler/)).toBeVisible();
  await page.getByRole("button", { name: "Pop culture" }).click();
  await page.getByText("bigger boat").click();
  await expect(page.getByText("The problem is bigger than we thought.")).toBeVisible();
  await page.getByRole("button", { name: "Don’t ask" }).click();
  await expect(page.getByRole("heading", { name: "What’s your salary?" })).toBeVisible();
  await page.getByRole("button", { name: "Age and looks" }).click();
  await expect(page.getByText("How long have you been doing this?")).toBeVisible();
  await page.getByRole("searchbox").fill("mary hail");
  await expect(page.getByText("Hail Mary", { exact: false }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(bad).toEqual([]);
});

test("the reference cards: a round of twelve by keyboard and thumb, the place is kept, then twelve more", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  const bad: string[] = [];
  page.on("response", (r) => r.status() >= 400 && bad.push(r.url()));
  await page.goto("/reference");
  await page.getByRole("link", { name: /Swipe.*12 cards/ }).click();
  const card = page.locator("section[data-now]"), at = page.getByRole("progressbar", { name: "Cards" });
  for (let i = 0; i < 12; i++) {
    await expect(at).toHaveAttribute("aria-valuenow", String(i + 1));
    const kind = await card.getAttribute("data-kind");
    if (kind === "flip") { await card.getByRole("button", { name: /Turn it over/ }).click(); await card.getByRole("button", { name: i % 2 ? "Knew it" : "New to me" }).click(); }
    else { await page.keyboard.press(kind === "push" ? "ArrowRight" : "1"); await expect(card.getByRole("status")).toBeVisible(); await card.getByRole("button", { name: "Next" }).click(); }
    if (i === 3) { await expect(at).toHaveAttribute("aria-valuenow", "5"); await page.reload(); }
  }
  await expect(card.getByText(/of 12 read right/)).toBeVisible();
  await card.getByRole("button", { name: "12 more" }).click();
  await expect(at).toHaveAttribute("aria-valuenow", "1");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/reference\/?$/);
  expect(bad).toEqual([]);
});
