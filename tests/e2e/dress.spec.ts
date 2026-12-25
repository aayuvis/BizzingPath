import { expect, test } from "@playwright/test";
import dress from "../../data/dress/dress.json" with { type: "json" };

test("Dress Sharp: found in Coach, the dial changes the clothes", async ({ page }) => {
  await page.goto("/coach/ready");
  await page.getByRole("link", { name: "Dress sharp" }).click();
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

test("The styling guide: a day dresses the model, a clash is explained and mended, the fit answers a tap", async ({ page }) => {
  const bad: string[] = [];
  page.on("response", (r) => r.status() >= 400 && bad.push(r.url()));
  await page.goto("/dress");
  await page.getByRole("link", { name: "Women", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "The styling guide" })).toBeVisible();
  const room = page.getByRole("region", { name: "Fitting room" });
  const tab = async (name: string) => { const t = room.getByRole("tab", { name }); if (await t.isVisible()) await t.click(); };
  const wears = (x: RegExp) => expect(room.locator("[data-look]")).toHaveAttribute("data-look", x);
  await room.getByRole("button", { name: "Board meeting" }).click();
  await expect(room.getByText(/Board meeting$/).last()).toBeVisible();
  await tab("Top");
  await room.getByRole("button", { name: "Plain green dress" }).click();
  await wears(/women-low-legs-.*dress\.webp/);
  await tab("Bottom");
  await room.getByRole("button", { name: "Dark straight jeans" }).click(); // out of the dress again
  await wears(/women-low-jeans-/);
  await page.getByRole("navigation", { name: "Whose clothes" }).getByRole("link", { name: "Men", exact: true }).click();
  await expect(page).toHaveURL(/guide\/men/);
  await wears(/men-low-gray-trousers-derbies.*men-up-navy-blazer-white-shirt/);
  await tab("Bottom");
  await room.getByRole("button", { name: "Dark jeans" }).click();
  await tab("Shoes");
  await room.getByRole("button", { name: "Black oxfords" }).click();
  await expect(room.getByRole("heading", { name: "Two different days." })).toBeVisible();
  await room.getByRole("button", { name: /Try the/ }).click();
  await expect(room.getByRole("heading", { name: /It works/ })).toBeVisible();
  const was = await room.locator("[data-look]").getAttribute("data-look");
  await room.getByRole("button", { name: "Another outfit" }).click();
  await expect(room.locator("[data-look]")).not.toHaveAttribute("data-look", was!);
  await page.getByRole("button", { name: "Show hem" }).click();
  await expect(page.getByText("The trousers touch the shoe and fold once, or not at all.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(bad).toEqual([]);
});

test("Pick your style: a ready-made look goes onto the model, and two prints are talked about", async ({ page }) => {
  const bad: string[] = [];
  page.on("response", (r) => r.status() >= 400 && bad.push(r.url()));
  await page.goto("/dress/guide/women");
  const styles = page.getByRole("region", { name: "Pick your style" }), room = page.getByRole("region", { name: "Fitting room" });
  await styles.getByRole("button", { name: "Print", exact: true }).click();
  await styles.getByRole("button", { name: /^Try on:.*silk scarf/ }).click();
  await expect(room.locator("[data-look]")).toHaveAttribute("data-look", /women-low-wide-trousers-loafers.*women-x-scarf/);
  await expect(room.getByRole("heading", { name: /It works/ })).toBeVisible();
  const tab = async (name: string) => { const t = room.getByRole("tab", { name }); if (await t.isVisible()) await t.click(); };
  await tab("Shoes");
  await room.getByRole("button", { name: "Leopard flats" }).click();
  await expect(room.getByRole("heading", { name: "Two prints, one outfit." })).toBeVisible();
  await room.getByRole("button", { name: "Take the silk scarf off" }).click();
  await expect(room.locator("[data-look]")).not.toHaveAttribute("data-look", /scarf/);
  await expect(room.getByRole("heading", { name: /It works/ })).toBeVisible();
  await tab("Finish");
  await room.getByRole("button", { name: "Burgundy handbag" }).click();
  await expect(room.locator("[data-look]")).toHaveAttribute("data-look", /women-x-bag/);
  for (const name of ["In color", "Soft", "Bold", "Classic"]) { await styles.getByRole("button", { name, exact: true }).click(); await expect(styles.getByRole("button", { name: /^Try on:/ })).toHaveCount(3); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(bad).toEqual([]);
});

test("The lookbook: twelve photographed looks for women, each says where to wear it", async ({ page }) => {
  await page.goto("/dress/guide/women");
  const looks = page.getByRole("region", { name: "The lookbook" }).getByRole("listitem");
  await expect(looks).toHaveCount(12);
  for (const li of await looks.all()) {
    await li.scrollIntoViewIfNeeded();
    await expect.poll(() => li.locator("img").evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(500);
    await expect(li.getByText("Start with")).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.goto("/dress/guide/men");
  await expect(page.getByRole("region", { name: "The lookbook" })).toHaveCount(0);
});
