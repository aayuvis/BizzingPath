import { expect, test } from "@playwright/test";
import dress from "../../data/dress/dress.json" with { type: "json" };

test("Dress Sharp: found from Practice, the dial changes the clothes", async ({ page }) => {
  await page.goto("/dress");
  await expect(page.getByRole("heading", { level: 1, name: "Dress sharp" })).toBeVisible();
  const o = dress.occasions[2];
  await page.getByRole("button", { name: o.name, exact: true }).click();
  await expect(page.getByRole("heading", { name: o.rule })).toBeVisible();
  await page.getByRole("button", { name: "Too much" }).click();
  await expect(page.getByText(o.over.say)).toBeVisible();
  await expect(page.getByRole("img", { name: `${o.name}, too much` })).toBeVisible();
  await page.getByRole("button", { name: "Dallas" }).click();
  await expect(page.getByText(/pressed shirt, a blazer/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test("Read the room: eight rooms, then the best score is kept", async ({ page }) => {
  await page.goto("/dress");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  const box = page.getByRole("dialog", { name: "Read the room" });
  for (let i = 0; i < dress.occasions.length; i++) {
    const right = box.locator('button:has(img[src$="-a.webp"])');
    await (i ? right : box.locator('button:has(img[src$="-over.webp"])')).click();
    if (!i) await expect(right).toHaveClass(/ring-accent/);
    await box.getByRole("button", { name: "Next" }).click();
  }
  await box.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Your best: 7 of 8.")).toBeVisible();
});

test("The styling guide: a day dresses you, a clash is explained and mended, the fit answers a tap", async ({ page }) => {
  await page.goto("/dress");
  await page.getByRole("link", { name: "Women", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "The styling guide" })).toBeVisible();
  const build = page.getByRole("region", { name: "Build an outfit" });
  await build.getByRole("button", { name: "Board meeting" }).click();
  await expect(build.getByRole("listitem").filter({ hasText: "Board meeting" })).toBeVisible();
  await page.getByRole("navigation", { name: "Whose clothes" }).getByRole("link", { name: "Men", exact: true }).click();
  await expect(page).toHaveURL(/guide\/men/);
  await expect(build.getByRole("img", { name: "Navy blazer" })).toBeVisible();
  await build.getByRole("button", { name: "Next shoes" }).click(); // derbies → black oxfords: still fine
  await build.getByRole("button", { name: "Next shoes" }).click(); // → sneakers, under a blazer and wool trousers
  await expect(build.getByRole("listitem").filter({ hasText: "Conference" })).toBeVisible();
  await build.getByRole("button", { name: "Previous shoes" }).click();
  await build.getByRole("button", { name: "Previous bottom" }).click();
  await build.getByRole("button", { name: "Previous bottom" }).click(); // jeans with black oxfords
  await expect(build.getByRole("heading", { name: "Two different days." })).toBeVisible();
  await build.getByRole("button", { name: /Try the/ }).click();
  await expect(build.getByRole("heading", { name: /It works/ })).toBeVisible();
  await page.getByRole("button", { name: "Show hem" }).click();
  await expect(page.getByText("The trousers touch the shoe and fold once, or not at all.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
