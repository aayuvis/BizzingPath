import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.addInitScript(() => { localStorage.setItem("bp_skip", "1"); if (!localStorage.getItem("bp_lens")) localStorage.setItem("bp_lens", "IN"); }); });
const wide = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
const likely = (page: Page) => page.getByRole("region", { name: /Most likely for you|What do you need/ });
const store = (page: Page, k: string) => page.evaluate((x) => JSON.parse(localStorage.getItem(x) ?? "null"), k);

test("an area leads to one thing to start with; Back goes one question back", async ({ page }) => {
  await page.goto("/coach");
  await expect(page.getByRole("region", { name: "Or start with an area" }).getByRole("button")).toHaveCount(8);
  await page.getByRole("button", { name: "I lead people" }).click();
  await page.getByRole("button", { name: "I do too much myself" }).click();
  const got = page.getByRole("region", { name: "For you" });
  await expect(got.getByRole("link").first()).toContainText("Delegate the Outcome");
  await expect(got.getByRole("link")).toHaveCount(3);
  expect(await page.evaluate(wide)).toBeLessThanOrEqual(0);
  await page.goBack();
  await expect(page.getByText("What’s the hard part?")).toBeVisible();
  await expect(got).toHaveCount(0);
  await page.goForward();
  await got.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/watch\/?\?film=delegate-the-outcome/);
  await page.goBack();
  await expect(got).toBeVisible(); // where you were
});

test("the pills: what is next, and by when, comes first; what you open moves up; all of them can be seen", async ({ page }) => {
  await page.goto("/coach");
  const pills = likely(page).locator("button[data-tone]");
  await expect(pills).toHaveCount(8);
  await expect(likely(page).locator('[data-tone="first"]')).toHaveCount(0); // nothing is known yet, so nothing is claimed
  await page.getByRole("button", { name: "Tell me what’s next for you" }).click();
  await page.getByRole("button", { name: "A job interview" }).click();
  await page.getByRole("group", { name: "A job interview: by when?" }).getByRole("button", { name: "This month" }).click();
  await page.getByRole("button", { name: "Get a raise" }).click();
  await expect(page.getByRole("button", { name: "Change jobs" })).toBeDisabled(); // two at the most
  await page.getByRole("button", { name: "Save" }).click();
  await expect(pills.first()).toHaveText("Job interview");
  await expect(pills.first()).toHaveAttribute("data-tone", "first");
  await expect(page.getByRole("heading", { name: "Most likely for you" })).toBeVisible();
  await expect(likely(page)).toContainText("A job interview in the next month");
  await expect(pills.filter({ hasText: "Ask for a raise" })).toBeVisible();
  expect((await store(page, "bp_next")).map((x: { id: string }) => x.id)).toEqual(["interview", "pay"]);
  expect(await page.evaluate(wide)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: /^Show all \d+$/ }).click();
  expect(await pills.count()).toBeGreaterThan(50);
  await pills.filter({ hasText: "A fight with a coworker" }).click();
  await expect(page.getByRole("region", { name: "For you" })).toBeVisible();
  await page.getByRole("button", { name: "Something else" }).click();
  await expect(pills.filter({ hasText: "A fight with a coworker" })).toBeVisible(); // among the first eight now
  await page.reload();
  await expect(pills.first()).toHaveText("Job interview");
});

test("a sentence does too, and what is typed is neither kept nor sent", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => sent.push(r.url() + (r.postData() ?? "")));
  await page.goto("/coach");
  await expect(likely(page)).toBeVisible();
  expect(sent.join()).not.toMatch(/\/ask\/net/); // only when somebody is about to type
  const box = page.getByRole("textbox", { name: "Ask the coach" }), got = page.getByRole("region", { name: "For you" });
  await box.fill("my boss cancels our 1:1 xylophone");
  await expect(got.getByRole("link").first()).toContainText("The 1:1 that goes nowhere");
  await box.fill("saturdays are empty since i came to chicago"); // none of these words are in the app's lists
  await expect(page.getByRole("button", { name: "Make friends here" }).first()).toBeVisible();
  await box.fill("zzzz");
  await expect(page.getByText("I have nothing on that yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "I lead people" })).toBeVisible(); // never a dead end
  await box.fill("angry client");
  await got.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/coach\/up\/angryclient/);
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage) + location.href)).not.toMatch(/xylophone|saturdays/);
  expect(sent.join()).not.toMatch(/xylophone|saturdays/);
});

test("when it isn't sure it asks, and it still works without its language model", async ({ page }) => {
  await page.goto("/coach");
  const box = page.getByRole("textbox", { name: "Ask the coach" });
  await box.fill("i have too much work");
  const close = page.getByRole("group", { name: "Which one is closest?" });
  await close.getByRole("button", { name: "Say no" }).click();
  await expect(page).toHaveURL(/#more\/no/);
  await expect(page.getByRole("region", { name: "For you" }).getByRole("link")).toHaveCount(3);
  await page.route("**/ask/net.*", (r) => r.abort());
  await page.goto("/coach");
  await box.fill("job interview");
  await expect(page.getByRole("region", { name: "For you" }).getByRole("link").first()).toBeVisible();
});
