import { test, expect } from "@playwright/test";
import { FOUNDERS } from "../../lib/founders";

test("a founder's note on Me opens that note, and it leads to a lesson", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/me");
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

test("a founder's story is in the first twelve, with their face, and opens the whole note", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/daily");
  const at = page.locator("section[data-now]");
  for (let n = 1; n < 6; n++) {
    await expect(at).toHaveAttribute("aria-label", `Card ${n} of 12`);
    await page.waitForTimeout(400); // the scroll comes to rest
    await page.keyboard.press("ArrowDown");
  }
  await expect(at).toHaveAttribute("data-kind", "note");
  await expect.poll(() => at.locator("img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(600);
  const words = (await at.locator("blockquote").innerText()).replace(/^“|”$/g, "");
  await at.getByRole("link", { name: "The whole story" }).click();
  await page.waitForURL(/\/notes\/?#/);
  await expect(page.locator("blockquote p", { hasText: words })).toBeInViewport();
});
