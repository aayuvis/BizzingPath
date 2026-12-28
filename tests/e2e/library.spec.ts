import { expect, test, type Page } from "@playwright/test";

const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
test.beforeEach(async ({ context }) => { await context.addInitScript(() => localStorage.getItem("bp_skip") ?? localStorage.setItem("bp_skip", "1")); });

test("a program goes on Today by one tap, gives its place to another, and comes back from the list", async ({ page }) => {
  await page.goto("/library");
  await fits(page);
  await page.getByRole("link", { name: /Say no and push back/ }).click();
  await page.waitForURL(/\/journeys\/no/);
  await page.getByRole("button", { name: "Do next" }).click();
  await expect(page.getByText("It’s on Today now.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Start", exact: true })).toBeVisible();
  await fits(page);
  await page.goto("/today");
  await expect(page.getByRole("link", { name: "Say no and push back · 1 of 9" })).toBeVisible();
  await expect(page.locator("main section")).toHaveCount(3); // still three things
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
  await list.getByRole("button", { name: /Take off your list/ }).click();
  await expect(list).toHaveCount(0);
});

test("one lesson: found by a word, saved, done next, and it leaves the list when it's finished", async ({ page }) => {
  await page.goto("/library");
  await page.getByRole("searchbox", { name: "Search the Library" }).fill("negotiate");
  await page.getByRole("button", { name: "Save for later: Ask, and negotiate" }).click();
  await expect(page.getByRole("button", { name: "Save for later: Ask, and negotiate" })).toHaveAttribute("aria-pressed", "true");
  await fits(page);
  await page.getByRole("searchbox").fill("");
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

test("lessons by skill, and videos, one tap away; a video is saved from its row", async ({ page }) => {
  await page.goto("/library");
  const tabs = page.getByRole("navigation", { name: "Library" });
  await tabs.getByRole("link", { name: "Lessons" }).click();
  await page.waitForURL(/\/library\/lessons/);
  await page.getByRole("button", { name: "Career" }).click();
  await expect(page.getByRole("link", { name: /Win a sponsor/ })).toBeVisible();
  await fits(page);
  await tabs.getByRole("link", { name: "Videos" }).click();
  await page.waitForURL(/\/watch/);
  await expect(page.getByRole("navigation", { name: "Main" }).locator("visible=true").getByRole("link", { name: "Library" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Save for later: The Brag File" }).click();
  await fits(page);
  await tabs.getByRole("link", { name: "Programs" }).click();
  await expect(page.getByRole("region", { name: "Your list" })).toContainText("The Brag File");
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
