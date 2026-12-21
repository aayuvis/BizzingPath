import { test, expect, type Page } from "@playwright/test";
import index from "../../content/index.json" with { type: "json" };

const TABS = ["Today", "Path", "Practice", "Tomorrow", "Me"];

/** Fails on any request that leaves this origin (fonts are self-hosted). */
function noThirdParty(page: Page) {
  const out: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.hostname !== "localhost") out.push(r.url());
  });
  return out;
}

/** No page needs a horizontal scroll (§14). */
async function noSideScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw, "horizontal overflow").toBeLessThanOrEqual(cw);
}

test("the five tabs, in order, each opening its screen", async ({ page }) => {
  const third = noThirdParty(page);
  await page.goto("/");
  await expect(page).toHaveURL(/\/today$/);
  const nav = page.getByRole("navigation", { name: "Main" }).filter({ visible: true });
  await expect(nav.getByRole("link")).toHaveText(
    // the desktop rail also carries the wordmark
    test.info().project.name === "desktop" ? ["BizzingPath", ...TABS] : TABS,
  );
  for (const t of TABS) {
    await nav.getByRole("link", { name: t, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(nav.getByRole("link", { name: t, exact: true })).toHaveAttribute("aria-current", "page");
    await noSideScroll(page);
  }
  expect(third).toEqual([]);
});

test("the Path shows every level, R2/R3 levels locked but named", async ({ page }) => {
  await page.goto("/path");
  for (const name of [
    "The 10 Ground Rules of the American Office",
    "The 12 Habits of the Trusted Contributor",
    "The 10 Moves That Get You Promoted",
    "The 12 Laws of Leading Across Cultures",
    "The 12 Laws of the Global Executive",
    "The 8 Rules for Leading Global Teams",
  ])
    await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("Coming soon")).toHaveCount(3);
  await expect(page.getByText("Pre-wire every decision")).toBeVisible();
  await noSideScroll(page);
});

test("keyboard reaches every tab", async ({ page }) => {
  test.skip(test.info().project.name === "phone", "desktop keyboard");
  await page.goto("/today");
  const seen: string[] = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    seen.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ""));
  }
  for (const t of TABS) expect(seen).toContain(t);
});

test("admin: the list filters and a pack opens", async ({ page }) => {
  await page.goto("/admin/content?flag=sensitive_story");
  await expect(page.getByText("1 shown")).toBeVisible();
  await page.getByRole("link", { name: /KR-L4-4\.11/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Play three moves ahead");
  await expect(page.getByText("story references a real 2025 immigration enforcement action")).toBeVisible();
  await noSideScroll(page);
});

test("admin: the India v1 pack shows its mapping, gaps and the 4-option quiz", async ({ page }) => {
  await page.goto("/admin/content/IN-L0-0.9");
  await expect(page.getByText("v1 pack 0.4 → v2 0.9")).toBeVisible();
  await expect(page.getByText("phrases: 0 (3+ expected)")).toBeVisible();
  await expect(page.getByText("None in the doc (compare = null).")).toBeVisible();
  await noSideScroll(page);
});

test("admin: every one of the 320 packs renders", async ({ request }) => {
  test.skip(test.info().project.name === "phone", "once is enough");
  test.setTimeout(120_000);
  expect(index).toHaveLength(320);
  for (const p of index) {
    const res = await request.get(`/admin/content/${p.id}`);
    expect(res.status(), p.id).toBe(200);
    const html = await res.text();
    expect(html, p.id).toContain(p.id);
    expect(html, `${p.id} title`).toContain(p.title.replace(/&/g, "&amp;").replace(/’/g, "’"));
  }
});
