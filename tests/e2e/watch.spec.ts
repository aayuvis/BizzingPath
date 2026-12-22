import { test, expect } from "@playwright/test";
import films from "../../public/watch/films.json" with { type: "json" };

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.getItem("bp_skip") ?? localStorage.setItem("bp_skip", "1"));
});

test("a film plays, skips, ends on its law, and the next one is offered after it", async ({ page }) => {
  await page.goto("/today");
  await page.getByRole("link", { name: new RegExp(films[0].title) }).click();
  await expect(page).toHaveURL(/\/watch\/?$/);
  await expect(page.locator("main li")).toHaveCount(films.length);
  await page.getByRole("button", { name: "Play Law 1" }).click();
  const at = () => page.evaluate(() => document.querySelector("audio")!.currentTime);
  await expect.poll(at).toBeGreaterThan(0.3);
  await page.getByRole("slider", { name: "Position" }).fill((films[0].dur - 2).toFixed(1));
  await expect.poll(at).toBeGreaterThan(films[0].dur - 3);
  await expect(page.getByRole("button", { name: `Law 2: ${films[1].title}` })).toBeVisible({ timeout: 8000 });
  await page.getByRole("button", { name: "All films" }).click();
  await expect(page.getByRole("button", { name: "Play Law 2" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Play Law 2" })).toBeVisible();
});
