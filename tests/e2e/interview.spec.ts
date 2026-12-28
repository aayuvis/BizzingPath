import { expect, test, type Page } from "@playwright/test";

test.use({ permissions: ["microphone"], launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } });
const noSideways = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
const tap = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).click();
const kept = (page: Page, k: string) => page.evaluate((x) => JSON.parse(localStorage.getItem(x) ?? "null"), k);
const start = (page: Page) => page.addInitScript(() => { localStorage.setItem("bp_skip", "1"); });

test("An interview on Thursday: five steps, then the thank-you, the silence and the rep", async ({ page }) => {
  test.setTimeout(60_000);
  const bad: string[] = [];
  page.on("pageerror", (e) => bad.push(e.message));
  page.on("response", (r) => r.status() >= 400 && bad.push(r.url()));
  await page.clock.setSystemTime(new Date("2027-01-05T09:00:00")); // a Tuesday
  await start(page);
  await page.goto("/coach");
  await page.getByRole("link", { name: /Interview coming up/ }).click();
  await tap(page, "Thursday");
  await expect(page.getByRole("heading", { name: "Interview Thursday" })).toBeVisible();
  await tap(page, /Read the ad/);
  await noSideways(page);
  await tap(page, "Done");

  await tap(page, /Build three stories/);
  await expect(page.getByText("Start with the result. What changed?")).toBeVisible();
  await page.getByLabel(/Action/).fill("We fixed it and we told them.");
  await page.getByLabel(/Result/).fill("It went well.");
  await expect(page.getByText(/more than “I”/)).toBeVisible();
  await expect(page.getByText(/No number yet/)).toBeVisible();
  await page.getByLabel(/Action/).fill("I called the three stores.");
  await page.getByLabel(/Result/).fill("400 returns became zero.");
  await expect(page.getByText("There’s a number in the result.")).toBeVisible();
  await noSideways(page);
  await tap(page, "Next story");
  await expect(page.getByRole("heading", { name: "The time I disagreed" })).toBeVisible();
  await tap(page, "Next story");
  await tap(page, "Done");

  await tap(page, /Say it out loud/);
  await tap(page, "Answer out loud");
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.getByText("What they were really asking", { exact: true })).toHaveCount(0);
  await page.waitForTimeout(1500);
  await tap(page, "I’m finished");
  await expect(page.getByText("What they were really asking", { exact: true })).toBeVisible();
  await expect(page.getByText(/Too short/)).toBeVisible();
  await noSideways(page);
  await tap(page, "Say it again");
  await page.waitForTimeout(2600);
  await tap(page, "I’m finished");
  await expect(page.getByText(/First try: 0:0/)).toBeVisible();
  await tap(page, "Next");
  for (let i = 0; i < 4; i++) await tap(page, "Skip this one");

  await tap(page, /Let them push back/);
  for (let i = 0; i < 8; i++) {
    await page.getByRole("group", { name: "Pick one" }).getByRole("button").first().click();
    await tap(page, i < 7 ? "Next" : "Done");
  }
  await tap(page, /The day itself/);
  await tap(page, "I’m ready");
  await expect(page.getByText(/You’re ready/)).toBeVisible();
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /Interview Thursday.*You’re ready/ })).toBeVisible();

  await page.clock.setSystemTime(new Date("2027-01-08T09:00:00"));
  await page.goto("/today");
  await page.getByRole("link", { name: /How did it go/ }).click();
  await tap(page, "Not how I wanted");
  await expect(page.getByText(/Thank you for your time today/)).toBeVisible();
  await tap(page, "They didn’t say");
  await expect(page.getByRole("heading", { name: "Now you wait" })).toBeVisible();
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /1 of 3 reps this week/ })).toBeVisible(); // it counts, however it went
  await expect(page.getByRole("link", { name: /Waiting to hear/ })).toHaveCount(0);

  await page.clock.setSystemTime(new Date("2027-01-15T09:00:00"));
  await page.goto("/today");
  await page.getByRole("link", { name: /Did you hear from them/ }).click();
  await tap(page, "They made an offer");
  await expect(page.getByRole("list", { name: "First try and now" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Prepare the offer call" })).toBeVisible();
  // days, taps and seconds; the stories stay in the notes that never travel
  const p = await kept(page, "bp_interview");
  expect(Object.keys(p).sort()).toEqual(["done", "due", "end", "hear", "how", "past", "said"]);
  expect(JSON.stringify(p)).not.toMatch(/stores|returns/);
  expect(bad).toEqual([]);
});

test("without a microphone the clock still runs", async ({ page }) => {
  await start(page);
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error("no")); localStorage.setItem("bp_interview", JSON.stringify({ due: null, done: ["ad", "stories"], said: {} })); });
  await page.goto("/interview");
  await tap(page, /Say it out loud/);
  await tap(page, "Answer out loud");
  await expect(page.getByText(/The microphone is off/)).toBeVisible();
  await page.waitForTimeout(1100);
  await tap(page, "I’m finished");
  await expect(page.getByText("What they were really asking", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hear yourself" })).toHaveCount(0);
});

test("the big number: two taps make a rep, it can be taken back, and the skills are behind it", async ({ page }) => {
  await start(page);
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /0 of 3 reps this week/ })).toBeVisible();
  for (const what of ["Said no", "Followed up", "Said what I did"]) {
    await page.getByRole("button", { name: "I did one" }).click();
    await tap(page, what);
  }
  const big = page.getByRole("link", { name: /3 of 3 reps this week/ });
  await expect(big).toBeVisible();
  await expect(big.getByText(/Goal met/)).toBeVisible();
  await noSideways(page);
  await big.click();
  await expect(page.getByRole("heading", { name: "Your six skills" })).toBeVisible();
  await noSideways(page);
  await tap(page, /Remove: Said no/);
  await page.goto("/today");
  await expect(page.getByRole("link", { name: /2 of 3 reps this week/ })).toBeVisible();
});
