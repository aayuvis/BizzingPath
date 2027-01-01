import { expect, test, type Page } from "@playwright/test";

const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
test.beforeEach(async ({ context }) => { await context.addInitScript(() => localStorage.getItem("bp_skip") ?? localStorage.setItem("bp_skip", "1")); });

test("a program goes on Today by one tap, gives its place to another, and comes back from the list", async ({ page }) => {
  await page.goto("/library");
  await fits(page);
  await expect(page.getByRole("link", { name: /Say no and push back/ })).toContainText(/\d+ min.*Contributor/s);
  await page.getByRole("link", { name: /Say no and push back/ }).click();
  await page.waitForURL(/\/journeys\/no/);
  await page.getByRole("button", { name: "Do next" }).click();
  await expect(page.getByText("It’s on Today now.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Start", exact: true })).toBeVisible();
  await fits(page);
  await page.goto("/today");
  await expect(page.getByRole("link", { name: "Say no and push back · 1 of 9" })).toBeVisible();
  await expect(page.locator("main section")).toHaveCount(4); // still four things
  await fits(page);
  await page.goto("/journeys/ai");
  await page.getByRole("button", { name: "Do next" }).click();
  await expect(page.getByText("“Say no and push back” is saved for later.")).toBeVisible();
  await page.goto("/library");
  await expect(page.getByRole("region", { name: "On now" })).toContainText("Working next to AI");
  const list = page.getByRole("region", { name: "Your list" });
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await list.getByRole("button", { name: "Do next: Say no and push back" }).click();
  await expect(page.getByRole("region", { name: "On now" })).toContainText("Say no and push back");
  await expect(list).toContainText("Working next to AI");
  await list.getByRole("button", { name: "Save for later: Working next to AI" }).click();
  await expect(list).toHaveCount(0);
});

test("one lesson: found by a word, saved, done next, and it leaves the list when it's finished", async ({ page }) => {
  await page.goto("/library");
  await page.getByRole("button", { name: "Search courses" }).click();
  await page.getByRole("searchbox", { name: "Search courses" }).fill("negotiate");
  await expect(page.getByRole("link", { name: /Ask, and negotiate/ })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search courses" }).fill("leadership");
  await expect(page.getByRole("region", { name: "Found" }).getByRole("link").first()).toHaveAttribute("href", /\/laws/);
  await expect(page.getByRole("region", { name: "Found" }).getByRole("link", { name: /Lead by outcomes/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "In Videos" }).getByRole("link", { name: /Delegate the Outcome/ })).toBeVisible();
  await fits(page);
  await page.getByRole("button", { name: "Close search" }).click();
  const mark = page.getByRole("region", { name: "Career" }).getByRole("button", { name: "Save for later: Ask, and negotiate" });
  await mark.click();
  await expect(mark).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Do next: Ask, and negotiate" }).click();
  await expect(page.getByText("On Today")).toBeVisible();
  await fits(page);
  await page.goto("/today");
  await expect(page.getByRole("heading", { level: 1, name: "Ask, and negotiate" })).toBeVisible();
  await page.evaluate(() => localStorage.setItem("bp_lessons", JSON.stringify({ "IN-L2-2.5": { step: 99, steps: 100, order: 3, answers: {}, revealed: 99, beats: 99 } })));
  await page.goto("/today");
  await page.getByRole("main").getByRole("link", { name: "Start", exact: true }).click();
  await page.waitForURL(/IN-L2-2\.5/);
  await page.getByRole("button", { name: "Finish lesson" }).click();
  await expect(page.getByText("Lesson complete")).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.bp_plan))).toEqual({ on: null, next: null, later: [] });
});

test("Interview ready walks through the job steps, and each one leads to the next", async ({ page }) => {
  await page.goto("/journeys/ready");
  await page.getByRole("button", { name: "Do next" }).click();
  await page.getByRole("link", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Fix your LinkedIn first" })).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("link", { name: /Next in Interview ready/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Search like a recruiter" })).toBeVisible();
  // an interview step, once there is a day
  await page.goto("/interview?step=stories");
  await page.getByRole("button", { name: "Later, or no day yet" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Build three stories" })).toBeVisible();
});

test("courses and videos are two libraries: each keeps its own shelves, list and search", async ({ page }) => {
  await page.goto("/library");
  const tabs = page.getByRole("navigation", { name: "Library" });
  await expect(tabs.getByRole("link", { name: "Courses" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator('main a[href*="film="]')).toHaveCount(0); // no video here
  await page.getByRole("region", { name: "Visibility" }).getByRole("button", { name: /Save for later/ }).first().click();
  await expect(page.getByRole("region", { name: "Your list" }).getByRole("listitem")).toHaveCount(1);
  await tabs.getByRole("link", { name: "Videos" }).click();
  await page.waitForURL(/\/watch/);
  await expect(tabs.getByRole("link", { name: "Videos" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("navigation", { name: "Main" }).locator("visible=true").getByRole("link", { name: "Library" })).toHaveAttribute("aria-current", "page");
  const list = page.getByRole("region", { name: "Your list" });
  await expect(list).toHaveCount(0); // the lesson stays in Courses
  await page.getByRole("button", { name: "Save for later: The Brag File" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await fits(page);
  await page.getByRole("button", { name: "Search videos" }).click();
  await page.getByRole("searchbox", { name: "Search videos" }).fill("brag");
  const found = page.getByRole("region", { name: "Found" }).getByRole("link");
  await expect(found).toHaveCount(1);
  await fits(page);
  await found.click();
  await expect(page.getByRole("dialog", { name: /Brag File/ })).toBeVisible();
  await page.goto("/library");
  await expect(page.getByRole("region", { name: "Your list" })).not.toContainText("The Brag File");
});

test("it picks one first, and says why; a journey added before is still on", async ({ page }) => {
  await page.goto("/library");
  await expect(page.getByRole("region", { name: "Picked for you" })).toHaveCount(0); // it knows nothing yet
  await page.evaluate(() => localStorage.setItem("bp_interview", JSON.stringify({ due: null, done: [], said: {} })));
  await page.reload();
  await expect(page.getByRole("region", { name: "Picked for you" })).toContainText("You have an interview coming.");
  await page.evaluate(() => localStorage.setItem("bp_journeys", JSON.stringify(["calls", "ai"])));
  await page.reload();
  await expect(page.getByRole("region", { name: "On now" })).toContainText("The hard calls");
  await expect(page.getByRole("region", { name: "Your list" })).toContainText("Working next to AI");
});

test("a course says what to use AI for, with prompts to copy", async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/journeys/no/");
  await page.getByText("Use AI for").click();
  await page.getByText("Practice the second push").click();
  await page.getByRole("button", { name: "Copy the prompt" }).click();
  await expect(page.getByText("Copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("I’m saying no");
  await expect(page.getByText("Keep this for yourself")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
