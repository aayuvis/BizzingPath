import { test, expect } from "@playwright/test";

test("the map and the chips open a region; the basics open; nothing leaves the site", async ({ page }) => {
  const away: string[] = [];
  page.on("request", (r) => void (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== "localhost" && new URL(r.url()).hostname !== "127.0.0.1" && away.push(r.url())));
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/coach/ready");
  await page.getByRole("link", { name: /Understand\s*the US/ }).click();
  await page.waitForURL(/\/usa/);
  // Texas fills the middle of its own shape
  await page.locator('path[data-region="texas"]').click();
  await expect(page.getByRole("heading", { name: "Texas & the Gulf" })).toBeInViewport();
  await page.getByRole("button", { name: "New England" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "New England" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Texas & the Gulf" })).toHaveCount(0);
  await page.getByRole("button", { name: "At work" }).click();
  await expect(page.getByText("How they say no")).toBeVisible();
  await page.getByRole("button", { name: /cities$/ }).click();
  await expect(page.getByText("Providence")).toBeVisible();
  await page.getByRole("button", { name: "Someone owes you work" }).click();
  await expect(page.getByText("Quick nudge on the numbers!")).toBeVisible();
  await page.getByRole("button", { name: "The year" }).click();
  await page.getByRole("button", { name: "October" }).click();
  await expect(page.getByRole("heading", { name: "October" })).toBeVisible();
  await page.getByRole("button", { name: "Industries" }).click();
  await page.getByText("Banking & finance").click();
  await expect(page.getByText("is a middle job in a bank")).toBeVisible();
  await page.getByRole("button", { name: "Business" }).click();
  await page.getByText("Four clocks").click();
  await expect(page.getByText("2 pm ET / 11 am PT")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.goto("/usa?region=midwest");
  await expect(page.getByRole("heading", { name: "The Midwest" })).toBeVisible();
  expect(away).toEqual([]);
});
