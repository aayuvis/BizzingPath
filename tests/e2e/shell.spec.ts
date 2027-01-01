import { test, expect, type Page } from "@playwright/test";
import index from "../../content/index.json" with { type: "json" };

const TABS = ["Today", "Path", "Library", "Speak", "Coach", "Me"];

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

/** These start after onboarding; onboarding has its own tests (start.spec.ts). */
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.getItem("bp_skip") ?? localStorage.setItem("bp_skip", "1"));
});

test("the tabs, in order, each opening its screen", async ({ page }) => {
  const third = noThirdParty(page);
  await page.goto("/");
  await expect(page).toHaveURL(/\/today\/?$/);
  const nav = page.getByRole("navigation", { name: "Main" }).filter({ visible: true });
  const wide = test.info().project.name === "desktop";
  await expect(nav.getByRole("link")).toHaveText(
    // the desktop rail also carries the wordmark
    wide ? ["Uprooters Club", ...TABS] : TABS,
  );
  for (const t of TABS) {
    await nav.getByRole("link", { name: t, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(nav.getByRole("link", { name: t, exact: true })).toHaveAttribute("aria-current", "page");
    await noSideScroll(page);
  }
  expect(third).toEqual([]);
});

test("the name and the sections of a tab sit in one place, whatever the tab", async ({ page }) => {
  const at = async (path: string, nav?: string) => {
    await page.goto(path);
    const h = await page.locator("main h1").boundingBox(), n = nav && await page.getByRole("navigation", { name: nav, exact: true }).boundingBox();
    return { title: [h!.x, h!.y, h!.height].map(Math.round), ...(n && { nav: [n.x, n.y, n.width, n.height].map(Math.round) }) };
  };
  for (const w of test.info().project.name === "desktop" ? [820, 1180, 1600] : [390]) {
    await page.setViewportSize({ width: w, height: 844 });
    const want = await at("/library", "Library");
    for (const [path, nav] of [["/watch", "Library"], ["/accent", "Speak"], ["/americanisms", "Speak"], ["/reference", "Speak"], ["/coach", "Coach"], ["/coach/rehearsals", "Coach"], ["/coach/ready", "Coach"], ["/path"], ["/me"]] as const) {
      const got = await at(path, nav);
      expect(got, `${path} at ${w}`).toEqual(nav ? want : { title: want.title });
    }
    // opening the search moves nothing either
    for (const path of ["/library", "/watch"]) {
      await page.goto(path);
      await page.getByRole("button", { name: /^Search/ }).click();
      const n = await page.getByRole("navigation", { name: "Library", exact: true }).boundingBox();
      expect([n!.x, n!.y, n!.width, n!.height].map(Math.round), `${path} searching at ${w}`).toEqual(want.nav);
    }
  }
});

test("nobody is told they are a zero: a level is a name, and only your own", async ({ page }) => {
  const order = ["0.1", "0.2", "1.1", "2.1", "3.1", "4.1"];
  await page.addInitScript((order) => localStorage.getItem("bp_profile") ?? localStorage.setItem("bp_profile", JSON.stringify({ v: 3, answers: { time: "lt6m", role: "ic", issues: [], goal: "land", scenarios: {} }, startLevel: 0, leaders: false, reasons: {}, order, start: { clarity: 50, voice: 50, ownership: 50, tone: 50, visibility: 50, career: 50 } })), order);
  await page.goto("/me");
  await expect(page.getByRole("heading", { name: "You’re at the Landing level" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/Level \d|Executive|Manager/i);
  await noSideScroll(page);
  await page.goto("/path");
  await expect(page.getByRole("heading", { name: "All lessons" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/Level \d/i);
});

test("the Path shows what is next, then every level; held lessons are named but closed", async ({ page }) => {
  await page.goto("/path");
  for (const name of [
    "The 10 Ground Rules of the American Office",
    "The 12 Habits of the Trusted Contributor",
    "The 10 Moves That Get You Promoted",
    "The 12 Laws of Leading Across Cultures",
    "The 12 Laws of the Global Executive",
    "The 8 Rules for Leading Global Teams",
  ])
    await expect(page.getByText(name, { exact: true })).toBeVisible();
  await expect(page.getByText("Coming soon", { exact: true })).toHaveCount(1);
  // The next lesson is marked; Level 3 is folded; its lessons open, the ones about the law with a footnote.
  await expect(page.getByRole("link", { name: "Next", exact: true })).toBeVisible();
  await expect(page.getByText("Pre-wire every decision")).toBeHidden();
  await page.getByText("The 12 Laws of Leading Across Cultures", { exact: true }).click();
  await expect(page.getByRole("link", { name: /Pre-wire every decision/ })).toBeVisible();
  await noSideScroll(page);
  await page.getByRole("link", { name: /Make tough calls fast, and fairly/ }).click();
  await expect(page.getByText(/General information, not legal advice/)).toBeVisible();
});

test("Today is four things; a session for every moment is on Path", async ({ page }) => {
  const third = noThirdParty(page);
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /Start · \d+ min/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your score" })).toBeVisible();
  await expect(page.locator("main section")).toHaveCount(4);
  // the lesson can be started without scrolling, and the skills come after the cards on a phone
  const y = async (l: ReturnType<Page["locator"]>) => (await l.boundingBox())!;
  if (page.viewportSize()!.width < 500) {
    const start = await y(page.getByRole("link", { name: /Start · \d+ min/ })), nav = await y(page.getByRole("navigation").last());
    expect(start.y + start.height).toBeLessThanOrEqual(nav.y);
    expect((await y(page.getByRole("region", { name: "Your score" }))).y).toBeGreaterThan((await y(page.getByRole("link", { name: /12 cards/ }))).y);
  } else {
    // two columns that end together, and the lesson can be started without scrolling: no stretched card, no hole under one
    for (const [width, height] of [[1376, 895], [1180, 700], [1032, 1200], [1920, 1000]]) {
      await page.setViewportSize({ width, height });
      const all = await Promise.all((await page.locator("main section").all()).map(y)), end = (left: boolean) => Math.max(...all.filter((b) => (b.x === Math.min(...all.map((c) => c.x))) === left).map((b) => b.y + b.height));
      expect(Math.abs(end(true) - end(false)), `${width}`).toBeLessThan(2);
      const start = await y(page.getByRole("link", { name: /Start · \d+ min/ }));
      expect(start.y + start.height, `${width}`).toBeLessThanOrEqual(height);
      expect((await y(page.getByRole("region", { name: "Today’s ring" }))).height).toBeLessThan(220);
    }
  }
  await noSideScroll(page);
  await page.goto("/path");
  for (const m of ["Two minutes", "Coffee break", "Drive", "Evening rehearsal"])
    await expect(page.getByRole("link", { name: new RegExp(m) })).toBeVisible();
  await noSideScroll(page);
  expect(third).toEqual([]);
});

test("a coffee break plays by keyboard, finishes, and moves you along the path", async ({ page }) => {
  test.skip(test.info().project.name === "phone", "keyboard run once");
  await page.goto("/session/coffee");
  await expect(page.getByRole("progressbar")).toBeVisible();
  for (let i = 0; i < 24; i++) {
    if (await page.getByRole("link", { name: "Back to Today" }).isVisible()) break;
    if (await page.getByRole("button", { name: "Choose an answer" }).isVisible()) await page.keyboard.press("1");
    else if (await page.getByRole("button", { name: "Pick one" }).isVisible()) await page.keyboard.press("2");
    await page.keyboard.press("ArrowRight");
  }
  await expect(page.getByRole("link", { name: "Back to Today" })).toBeVisible();
  // Kept on the device only.
  expect(await page.evaluate(() => localStorage.getItem("bp_at"))).toContain('"cardsDone":3');
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /Pick up where you left off/ })).toBeVisible();
});

test("the lens is the user's choice on Me, and Today follows it", async ({ page }) => {
  await page.goto("/me");
  await page.getByRole("button", { name: "Japan" }).click();
  await expect(page.getByRole("button", { name: "Japan" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/today");
  await expect(page.locator('a[href*="/lesson/JP-"]').first()).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("bp_lens"))).toBe("JP");
});

test("drive mode: huge controls, skip by part, no third-party request", async ({ page }) => {
  const third = noThirdParty(page);
  await page.goto("/session/drive");
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  const box = await page.getByRole("button", { name: "Play" }).boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(120);
  await expect(page.getByText(/Lesson 1 of \d/)).toBeVisible();
  const before = await page.getByRole("progressbar").getAttribute("aria-valuenow");
  await page.getByRole("button", { name: "Skip to the next part" }).click();
  await expect.poll(() => page.getByRole("progressbar").getAttribute("aria-valuenow")).not.toBe(before);
  await page.getByRole("button", { name: /Speed 1 times/ }).click();
  await expect(page.getByRole("button", { name: /Speed 1.15 times/ })).toBeVisible();
  await noSideScroll(page);
  expect(third).toEqual([]);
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

test("admin: every one of the 376 packs renders", async ({ request }) => {
  test.skip(test.info().project.name === "phone", "once is enough");
  test.setTimeout(120_000);
  expect(index).toHaveLength(376);
  for (const p of index) {
    const res = await request.get(`/admin/content/${p.id}`);
    expect(res.status(), p.id).toBe(200);
    const html = await res.text();
    expect(html, p.id).toContain(p.id);
    expect(html, `${p.id} title`).toContain(p.title.replace(/&/g, "&amp;").replace(/’/g, "’"));
  }
});

test("the hook's opening question can be answered by tap and by keyboard", async ({ page }) => {
  await page.goto("/session/commute");
  const yes = page.getByRole("button", { name: "Yes", exact: true });
  await yes.click();
  await expect(yes).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Noted.")).toBeVisible();
  const notYet = page.getByRole("button", { name: "Not yet" });
  await notYet.focus();
  await page.keyboard.press("Enter");
  await expect(notYet).toHaveAttribute("aria-pressed", "true");
  await expect(yes).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => localStorage.getItem("bp_hooks"))).toContain("Not yet");
});
