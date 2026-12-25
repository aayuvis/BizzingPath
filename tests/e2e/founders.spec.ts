import { test, expect } from "@playwright/test";
import { FOUNDERS, NOTES } from "../../lib/founders";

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

test("both founders are introduced, and a founder without notes says so", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/notes");
  for (const f of FOUNDERS) {
    await expect(page.getByRole("heading", { name: f.name, exact: true })).toBeVisible();
    await expect(page.getByText(f.places.join(", "), { exact: true })).toBeVisible();
    if (!f.notes.length) await expect(page.getByText(`${f.name}’s notes are coming.`)).toBeVisible();
  }
  await page.getByRole("link", { name: /^Aayush’s \d+ notes$/ }).click();
  await expect(page.getByRole("heading", { name: "Aayush’s notes" })).toBeInViewport();
});
