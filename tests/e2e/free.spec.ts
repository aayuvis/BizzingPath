import { expect, test, type Page } from "@playwright/test";

/** What a search engine or an AI app gets: the page as it is served, with no script run. */
test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  const graph = async (page: Page) => {
    const all = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(all).toHaveLength(1);
    return JSON.parse(all[0])["@graph"] as Record<string, unknown>[];
  };
  const of = (g: Record<string, unknown>[], type: string) => g.find((x) => [x["@type"]].flat().includes(type))!;
  const words = async (page: Page) => (await page.locator("main").innerText()).replace(/\s+/g, " ");
  const head = async (page: Page, path: string) => {
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://uprootersclub.com${path}`);
    expect((await page.locator('meta[name="description"]').getAttribute("content"))!.length).toBeGreaterThan(60);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator("h1")).toHaveCount(1);
  };

  test("the front page says what this is, and its questions are on the page", async ({ page }) => {
    await page.goto("/");
    await head(page, "/");
    const g = await graph(page), text = await words(page);
    expect(text.split(" ").length).toBeGreaterThan(400);
    for (const q of of(g, "FAQPage").mainEntity as { name: string; acceptedAnswer: { text: string } }[]) { expect(text).toContain(q.name); expect(text).toContain(q.acceptedAnswer.text); }
    for (const o of of(g, "WebApplication").offers as { price: string }[]) expect(text).toContain(`$${o.price.replace(/\.00$/, "")}`);
  });
  test("a lesson page answers its question first", async ({ page }) => {
    await page.goto("/lessons/how-to-take-credit-without-bragging/");
    await head(page, "/lessons/how-to-take-credit-without-bragging/");
    const g = await graph(page), text = await words(page), q = (of(g, "FAQPage").mainEntity as { acceptedAnswer: { text: string } }[])[0];
    expect(text).toContain(q.acceptedAnswer.text);
    for (const c of ["India", "China", "Germany", "Japan", "South Korea"]) expect(text).toContain(c);
    expect(of(g, "LearningResource").isAccessibleForFree).toBe(true);
    expect(of(g, "BreadcrumbList")).toBeTruthy();
  });
  test("a guide gives the whole answer, and says when it was written", async ({ page }) => {
    await page.goto("/guides/disagree-with-your-american-boss/");
    await head(page, "/guides/disagree-with-your-american-boss/");
    const g = await graph(page), text = await words(page);
    expect(text.split(" ").length).toBeGreaterThan(400);
    expect(of(g, "Article").datePublished).toMatch(/^202\d-/);
    for (const q of of(g, "FAQPage").mainEntity as { acceptedAnswer: { text: string } }[]) expect(text).toContain(q.acceptedAnswer.text);
  });
  test("a video page has its video, its words and what a search engine needs", async ({ page }) => {
    for (const id of ["up-subbarow", "ill-try", "toon-how-are-you"]) {
      await page.goto(`/videos/${id}/`);
      await head(page, `/videos/${id}/`);
      const g = await graph(page), v = of(g, "VideoObject") ?? of(g, "AudioObject");
      for (const k of ["name", "description", "thumbnailUrl", "uploadDate", "duration", "contentUrl"]) expect(v[k], `${id} ${k}`).toBeTruthy();
      expect(v.contentUrl).toMatch(/^https:\/\//);
      expect((await words(page)).split(" ").length).toBeGreaterThan(150);
    }
  });
  test("the lists reach every page, and the site map does too", async ({ page, request }) => {
    const map = await (await request.get("/sitemap.xml")).text(), urls = [...map.matchAll(/<loc>https:\/\/uprootersclub\.com(.*?)<\/loc>/g)].map((m) => m[1]);
    for (const [room, at] of [["guides", "learn"], ["lessons", "learn"], ["videos", "videos"]]) {
      await page.goto(`/${at}/`);
      const links = await page.locator(`main a[href^="/${room}/"]`).evaluateAll((a) => a.map((x) => x.getAttribute("href")!));
      expect([...new Set(links)].sort()).toEqual(urls.filter((u) => new RegExp(`^/${room}/.`).test(u)).sort());
    }
    for (const u of urls) expect((await request.get(u)).status(), u).toBe(200);
    expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap: https://uprootersclub.com/sitemap.xml");
    expect(await (await request.get("/llms.txt")).text()).toContain("# Uprooters Club");
    await page.goto("/lesson/IN-L1-1.6/"); // the player itself is not a page to find: its front page is
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

test("someone who has started goes to their day, unless they ask to stay", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Excel at work in America" })).toBeVisible();
  await page.evaluate(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/?stay=1");
  await expect(page.getByRole("heading", { level: 1, name: "Excel at work in America" })).toBeVisible();
  await page.goto("/");
  await page.waitForURL(/\/today/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
test("the reading pages fit, and none throws", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  for (const path of ["/", "/learn/", "/guides/moving-from-india-to-a-us-office/", "/videos/", "/speak/", "/lessons/how-to-network-in-america/", "/videos/up-ahn/", "/videos/process-fast/"]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});
test("ten words are free: a tab on the front page, no login, and no eleventh", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Read" }).getByRole("link", { name: "Speak" }).click();
  await expect(page).toHaveURL(/\/speak\//);
  const list = page.getByRole("list", { name: "Ten free words" });
  await expect(list.getByRole("button")).toHaveCount(10);
  await expect(page.getByText("I learned English in")).toHaveCount(0); // never asked here
  await list.getByRole("button").first().click();
  const say = page.getByRole("dialog", { name: "Say the word" });
  await expect(say.getByRole("heading", { name: "development" })).toBeVisible();
  await expect(say.getByText("Often heard from")).toHaveCount(0);
  await say.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Say all ten" }).click();
  await expect(say.getByRole("progressbar", { name: "Words" })).toHaveAttribute("aria-valuemax", "10");
});

test("guides and lessons are one tab, and their old addresses lead to it", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Read" }).getByRole("link")).toHaveText(["Speak", "Learn", "Videos"]);
  for (const old of ["guides", "lessons"]) {
    await page.goto(`/${old}/`);
    await page.waitForURL(/\/learn\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});
