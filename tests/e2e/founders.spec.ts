import { test, expect } from "@playwright/test";
import { NOTES } from "../../lib/founders";

test("a founder's note on Today opens that note, and it leads to a lesson", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/today");
  const card = page.getByRole("link", { name: /Founder’s note/ });
  const id = (await card.getAttribute("href"))!.split("#")[1];
  await card.click();
  await page.waitForURL(/\/notes/);
  await expect(page.locator(`[id="${id}"]`)).toBeInViewport();
  await expect(page.locator("blockquote")).toHaveCount(NOTES.length);
  await page.locator("#outcome-first").getByRole("link", { name: /^Lesson: / }).click();
  await page.waitForURL(/\/lesson\/[A-Z]{2}-L1-1\.1/);
});
