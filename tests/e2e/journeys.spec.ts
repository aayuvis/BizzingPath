import { test, expect } from "@playwright/test";

test("a journey is found on Path, goes on Today by a tap, and leads from one lesson to the next", async ({ page }) => {
  const missing: string[] = [];
  page.on("response", (r) => void (r.status() >= 400 && missing.push(r.url())));
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/path");
  await page.getByRole("link", { name: /Women who moved here/ }).click();
  await page.waitForURL(/\/journeys\/moved/);
  await page.getByRole("button", { name: "Put it on Today" }).click();
  await expect(page.getByRole("button", { name: "On Today" })).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "Same degree, different starting line" })).toBeVisible();
  // finish the first: the last step, then on to the second
  await page.evaluate(() => {
    localStorage.setItem("bp_lessons", JSON.stringify({ "US-L2-M1": { step: 0, steps: 5, order: 3, answers: {}, revealed: 1, done: true, completedAt: 1, quizRight: 3, quizTotal: 3 } }));
    localStorage.setItem("bp_challenges", JSON.stringify({ "US-L2-M1": { committedAt: Date.now() - 2 * 864e5 } }));
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your name, your accent, your way" })).toBeVisible();
  // what the lesson left is asked about after the cards
  await page.goto("/daily");
  await expect(page.locator("section[data-now]")).toBeVisible();
  await page.evaluate(() => { const d = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 864e5); const l = JSON.parse(localStorage.bp_feed); l.days[d].at = 12; localStorage.bp_feed = JSON.stringify(l); });
  await page.goto("/daily");
  await expect(page.getByRole("heading", { name: "Did you do it?" })).toBeVisible();
  await page.goto("/journeys/moved");
  await page.getByRole("link", { name: "Go on" }).click();
  await page.waitForURL(/US-L2-M2/);
  await expect(page.getByText("Women who moved here")).toBeVisible();
  expect(missing).toEqual([]);
});

test("finishing a journey lesson opens the next one of that journey", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("bp_skip", "1");
    if (!localStorage.getItem("bp_lessons")) localStorage.setItem("bp_lessons", JSON.stringify({ "US-L2-U1": { step: 99, steps: 100, order: 3, answers: {}, revealed: 99, beats: 99 } }));
  });
  await page.goto("/lesson/US-L2-U1");
  await page.getByRole("button", { name: "Finish lesson" }).click();
  await expect(page.getByText("Lesson complete")).toBeVisible();
  await expect(page.getByText("1/12")).toBeVisible();
  await page.getByRole("link", { name: /^Next: Mentors talk to you/ }).click();
  await page.waitForURL(/US-L2-U2/);
});

test("the AI journey opens for anyone, and its lesson leads to its tool", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("bp_skip", "1");
    localStorage.setItem("bp_lessons", JSON.stringify({ "US-L2-W1": { step: 99, steps: 100, order: 3, answers: {}, revealed: 99, beats: 99 } }));
  });
  await page.goto("/path");
  await page.getByRole("link", { name: /Working next to AI/ }).click();
  await page.waitForURL(/\/journeys\/ai/);
  await expect(page.getByRole("link", { name: /Don’t send slop/ })).toBeVisible();
  await page.goto("/lesson/US-L2-W1");
  // the assignment is just before the last step
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("link", { name: "Job map" }).click();
  await page.waitForURL(/\/tools\/job-map/);
  await expect(page.getByRole("heading", { name: "What did you do last week?" })).toBeVisible();
});

test("you make the three piles in the lesson, and the tool has them too", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("bp_skip", "1");
    if (!localStorage.getItem("bp_lessons")) localStorage.setItem("bp_lessons", JSON.stringify({ "US-L2-W1": { step: 2, steps: 24, order: 3, answers: {}, revealed: 1, beats: 1 } }));
  });
  await page.goto("/lesson/US-L2-W1");
  await expect(page.getByRole("heading", { name: "Make three piles" })).toBeVisible();
  await page.getByRole("button", { name: "Made slides" }).click();
  await page.getByRole("button", { name: "Talked to a customer" }).click();
  await expect(page.getByRole("button", { name: "Pick 1 more" })).toBeDisabled();
  await page.getByLabel("Something else you did").fill("Fixed the peas");
  await page.keyboard.press("Enter"); // adds it, and does not turn the page
  await page.getByRole("button", { name: "Sort these 3" }).click();
  await page.getByRole("button", { name: "It needs me" }).click(); // slides: a slip
  await page.getByRole("button", { name: "Back one" }).click();
  await page.getByRole("button", { name: "The machine could do this" }).click();
  await page.getByRole("button", { name: /It helps, I’m driving/ }).click();
  await page.getByRole("button", { name: "It needs me" }).click();
  await expect(page.getByRole("group", { name: "It could do this" })).toContainText("Made slides");
  await page.getByRole("button", { name: /^Talked to a customer: move/ }).click();
  await expect(page.getByRole("group", { name: "It needs me" })).toContainText("Talked to a customer");

  await page.goto("/tools/job-map");
  await page.getByRole("button", { name: "Made slides", exact: true }).click();
  await page.getByRole("button", { name: "Talked to a customer", exact: true }).click();
  await expect(page.getByText("One hour a week: from “Made slides” to “Talked to a customer”.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
