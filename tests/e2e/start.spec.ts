import { test, expect, type Page } from "@playwright/test";

const store = (page: Page, k: string) => page.evaluate((x) => JSON.parse(localStorage.getItem(x) ?? "null"), k);

test("a first visit finds the start by tap, and the plan answers what was picked", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => void (r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`)));
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Start free" }).first().click(); // the front page is for reading; the start is one tap away
  await page.waitForURL(/\/start/);
  await expect(page.getByRole("heading", { level: 1, name: "Excel at work in America" })).toBeInViewport();
  await expect(page.getByRole("button", { name: "United States" })).toBeInViewport();
  for (const t of ["China", "2 to 10 years", "Individual contributor"]) await page.getByRole("button", { name: t }).click();
  for (const t of ["I was passed over", "My emails land wrong", "Small talk is hard work"]) await page.getByRole("button", { name: t }).click();
  await expect(page.getByRole("button", { name: "I’m told to speak up more" })).toBeDisabled(); // three is the most
  await page.getByRole("button", { name: "Continue" }).click();
  // Back keeps what was picked.
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: "I was passed over" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Get promoted" }).click();
  await page.getByRole("group", { name: "Get promoted: by when?" }).getByRole("button", { name: "In 6 months" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  for (let i = 1; i <= 3; i++) {
    await expect(page.getByText(`Situation ${i} of 3`)).toBeVisible();
    await page.locator("main ul button").first().click();
    await expect(page.getByText("Works best.")).toHaveCount(1);
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await expect(page.getByRole("heading", { name: "You’re at the Career level" })).toBeVisible();
  const first = await page.locator("main ol li .font-display").first().innerText();
  await page.getByRole("button", { name: "Start lesson 1" }).click();
  await page.waitForURL(/\/lesson\/CN-/);
  expect((await page.getByRole("heading", { level: 1 }).innerText()).toLowerCase()).toBe(first.toLowerCase());
  const pr = await store(page, "bp_profile");
  expect(pr.order).toHaveLength(56);
  expect(pr.order.indexOf("2.7")).toBeLessThan(8);
  expect(Object.values(pr.reasons)).toContain("“I was passed over”");
  const next = await store(page, "bp_next"), today = await page.evaluate(() => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000));
  expect(next).toEqual([{ id: "promoted", due: today + 182 }]);
  // Only the taps are kept: nothing about visas, age, religion, health or family (§9).
  expect(Object.keys(pr.answers).sort()).toEqual(["goal", "issues", "role", "scenarios", "time"]);
  // The next visit opens on Today, with the map.
  await page.goto("/");
  await page.waitForURL(/\/today/);
  await expect(page.getByRole("region", { name: "Your score" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the start works by keyboard, and another level can be chosen", async ({ page }) => {
  test.skip(test.info().project.name === "phone", "desktop keyboard");
  await page.goto("/start");
  const press = async (name: string) => {
    await page.getByRole("button", { name, exact: true }).focus();
    await page.keyboard.press("Enter");
  };
  for (const t of ["Germany", "Under 6 months", "Manager", "None of these", "Settle in fast", "Continue"]) await press(t);
  for (let i = 1; i <= 3; i++) {
    await expect(page.getByText(`Situation ${i} of 3`)).toBeVisible();
    await page.locator("main ul button").first().focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Continue" })).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await expect(page.getByRole("heading", { name: "You’re at the Manager level" })).toBeVisible();
  // Where lessons start is a separate choice, and it never demotes the person.
  await page.getByText("Start my lessons somewhere else").focus();
  await page.keyboard.press("Enter");
  await press("Contributor");
  await expect(page.getByRole("button", { name: "Contributor", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "You’re at the Manager level" })).toBeVisible();
});

test("skipping is remembered, and Today still offers the start", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Skip" }).click();
  await page.waitForURL(/\/today/);
  await page.reload();
  await expect(page.getByRole("link", { name: "Find my start" })).toBeVisible();
  await expect(page).toHaveURL(/\/today/);
});

test("a director new to the US is Level 3, also when an earlier version saved them at Level 0", async ({ page }) => {
  await page.goto("/start");
  const order = await page.evaluate(async () => (await (await fetch("/data/path-IN.json")).json()).map((p: { itemId: string }) => p.itemId));
  await page.evaluate((order) => localStorage.setItem("bp_profile", JSON.stringify({ v: 1, answers: { time: "lt6m", role: "director", issues: [], goal: "land", scenarios: {} }, startLevel: 0, leaders: false, reasons: {}, order, createdAt: 1,
    start: { clarity: 50, voice: 50, ownership: 50, tone: 50, visibility: 50, career: 50 } })), order);
  await page.goto("/me");
  await expect(page.getByRole("heading", { name: "You’re at the Director level" })).toBeVisible();
  await page.goto("/today");
  // Levels 3–4 are open: their plan is rebuilt, once, and Today offers a leader's lesson.
  await expect.poll(async () => (await store(page, "bp_profile")).v).toBe(3);
  expect((await store(page, "bp_profile")).startLevel).toBe(3);
  await page.locator('a[href*="/lesson/IN-L3-"]').first().click();
  await page.waitForURL(/\/lesson\/IN-L3-/);
  await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
});

test("someone who grew up here: the United States lessons, and nothing that assumes they came from elsewhere", async ({ page }) => {
  await page.goto("/start");
  const tap = (name: string | RegExp) => page.getByRole("button", { name }).click();
  await tap("United States");
  await expect(page.getByRole("button", { name: "Not there yet" })).toHaveCount(0);
  await tap("I grew up here");
  await tap("Director");
  await expect(page.getByRole("button", { name: /home country/ })).toHaveCount(0);
  await tap("I lose people when I explain");
  await tap("Continue");
  await expect(page.getByRole("button", { name: "Settle in fast" })).toHaveCount(0);
  await tap("Get promoted");
  await tap("Continue");
  for (let i = 0; i < 3; i++) {
    await expect(page.getByText(`Situation ${i + 1} of 3`)).toBeVisible();
    await page.locator("main ul li button").first().click();
    await tap("Continue");
  }
  await expect(page.getByText("56 lessons on your path")).toBeVisible();
  await expect(page.getByText(/is being written/)).toHaveCount(0);
  await page.getByText("Start my lessons somewhere else").click();
  const starts = page.getByRole("group", { name: "Where your lessons start" }).getByRole("button");
  await expect(starts).toHaveText(["Ground rules", "Contributor", "Career", "Manager", "Executive"]);
  await expect(starts.nth(3)).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "See my day first" }).click();
  await page.waitForURL(/\/today/);
  await expect(page.getByRole("region", { name: "Your score" })).toBeVisible();
  await page.goto("/path");
  await expect(page.getByText("0 of 10 done")).toHaveCount(2);
  await expect(page.getByText("0 of 12 done")).toHaveCount(3);
  await expect(page.getByText(/0 of 0/)).toHaveCount(0);
  await expect(page.getByText("Coming soon", { exact: true }).first()).toBeVisible();
  await page.goto("/daily");
  await expect(page.locator("main")).toContainText(/\w/);
  await page.goto("/accent");
  await expect(page.getByRole("button", { name: /Say five words/ })).toBeVisible();
  await page.evaluate(() => localStorage.setItem("bp_lessons", JSON.stringify({ "US-L0-0.9": { step: 0, steps: 1, order: 3, answers: { pair0: 1, pair1: 1, pair2: 1, pair3: 1 }, beats: 99, revealed: 1 } })));
  await page.goto("/lesson/US-L0-0.9");
  const told = page.getByRole("heading", { name: "What you’re told vs what works" });
  for (let i = 0; i < 20 && !(await told.isVisible()); i++) await tap(/^(Continue|Go on)$/);
  await expect(told).toBeVisible();
  await expect(page.getByText(/back home/i)).toHaveCount(0);
});
