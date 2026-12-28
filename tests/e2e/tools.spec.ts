import { test, expect } from "@playwright/test";

const kept = "bp_tools";

test("every kind of tool works, and nothing typed leaves the page", async ({ page }) => {
  const typed = /revert|120.?000|Cut.returns|Returns.are/i;
  const sent: string[] = [];
  page.on("request", (r) => void ((new URL(r.url()).hostname !== "localhost" || r.postData() || typed.test(decodeURIComponent(r.url()))) && sent.push(r.url())));
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/coach/ready");
  await page.getByRole("link", { name: /^Tools/ }).click();
  await page.getByRole("link", { name: /^The Decoder/ }).click();
  await page.getByLabel("Search").fill("circle back");
  await expect(page.getByText("Not now. Maybe never.")).toBeVisible();
  await expect(page.getByText("With all due respect…")).toHaveCount(0);

  await page.goto("/tools/rewrite");
  await page.getByLabel("Your email").fill("Sorry, I just wanted to ask. Kindly revert.");
  await expect(page.getByText("words to look at")).toBeVisible();
  await expect(page.locator("mark")).toHaveCount(4);

  await page.goto("/tools/comp");
  await page.getByLabel("Base pay, a year").fill("120,000");
  await expect(page.getByText("In a normal year")).toBeVisible();
  await expect(page.getByText("$120,000").first()).toBeVisible();

  await page.goto("/tools/brag");
  await page.getByLabel(/What you did, the number/).fill("Cut returns to 4%");
  await page.getByRole("button", { name: "Add" }).click();
  await page.reload();
  await expect(page.getByText("Cut returns to 4%")).toBeVisible();
  await page.getByRole("button", { name: /^Remove/ }).click();
  await expect(page.getByText("Cut returns to 4%")).toHaveCount(0);

  await page.goto("/tools/update");
  await page.getByLabel("What changed this week").fill("Returns are down");
  await page.reload();
  await expect(page.getByLabel("What changed this week")).toHaveValue("Returns are down");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(sent).toEqual([]);
});

test("the hard-days tools forget what was typed", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/tools/incident");
  await expect(page.getByText(/Nothing you type here is saved/)).toBeVisible();
  await page.getByLabel("When and where").fill("Thursday, break room");
  await expect(page.getByRole("button", { name: "Copy", exact: true })).toBeVisible();
  expect(await page.evaluate((k) => localStorage.getItem(k), kept)).toBeNull();
  await page.reload();
  await expect(page.getByLabel("When and where")).toHaveValue("");
});

test("a lesson links to the tool it names", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("bp_skip", "1");
    localStorage.setItem("bp_lessons", JSON.stringify({ "US-L0-0.1": { step: 0, steps: 99, order: 3, answers: {}, revealed: 1 } }));
  });
  await page.goto("/tools/update");
  await expect(page.getByLabel("Lessons").getByRole("link").first()).toHaveAttribute("href", /US-L0-0\.1/);
});
