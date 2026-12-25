import { test, expect } from "@playwright/test";
import { FOUNDERS } from "../../lib/founders";

test("a founder's note on Today opens that note, and it leads to a lesson", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/today");
  const card = page.getByRole("link", { name: /Founder’s note/ });
  const id = (await card.getAttribute("href"))!.split("#")[1];
  await card.click();
  await page.waitForURL(/\/notes/);
  await expect(page.locator(`[id="${id}"]`)).toBeInViewport();
  await expect(page.locator("blockquote")).toHaveCount(FOUNDERS.find((f) => f.notes.some((n) => n.id === id))!.notes.length);
  await page.locator("#outcome-first").getByRole("link", { name: /^Lesson: / }).click();
  await page.waitForURL(/\/lesson\/[A-Z]{2}-L1-1\.1/);
});

test("one founder at a time: the names switch the notes", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/notes");
  const who = page.getByRole("group", { name: "Whose notes" });
  for (const f of [...FOUNDERS].reverse()) {
    await who.getByRole("button", { name: f.name }).click();
    await expect(who.getByRole("button", { name: f.name })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { name: f.name, exact: true })).toBeVisible();
    if (f.photo) await expect.poll(() => page.locator(`img[src$="${f.photo}"]`).first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByText(f.places.join(", "), { exact: true })).toBeVisible();
    await expect(page.locator("blockquote")).toHaveCount(f.notes.length);
    await expect(page.getByText(`${f.name}’s notes are coming.`)).toHaveCount(f.notes.length ? 0 : 1);
  }
});
