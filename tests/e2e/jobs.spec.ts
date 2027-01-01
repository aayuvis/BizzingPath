import { expect, test, type Page } from "@playwright/test";

const noSideways = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

test("Find the job: every step opens and fits, searches fill in, groups narrow, and nothing typed is kept", async ({ page }) => {
  test.setTimeout(60_000);
  const bad: string[] = [], out: string[] = [];
  page.on("pageerror", (e) => bad.push(e.message));
  page.on("request", (r) => { if (!r.url().includes("localhost") && !r.url().includes("members.test") && !/^(data|blob):/.test(r.url())) out.push(r.url()); });
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  await page.goto("/coach");
  await page.getByRole("button", { name: "I’m looking for a job" }).click();
  await page.getByRole("button", { name: "Just starting" }).click();
  await page.getByRole("link", { name: /Search like a recruiter/ }).click();
  await expect(page.getByLabel("The job")).toBeVisible(); // straight to that step
  await page.goto("/jobs");
  await expect(page.getByRole("heading", { name: "Find the job" })).toBeVisible();
  const open = (n: RegExp) => page.getByRole("button", { name: n }).click();
  const done = () => page.getByRole("button", { name: "Done", exact: true }).click();
  await noSideways(page);
  await open(/Fix your LinkedIn/); await noSideways(page); await done();

  await open(/Search like a recruiter/);
  await expect(page.getByRole("button", { name: /This week’s jobs/ })).toBeDisabled();
  await page.getByLabel("The job").fill("Zebra manager");
  await page.getByLabel("Where").fill("Chicago");
  await expect(page.getByRole("link", { name: /This week’s jobs/ })).toHaveAttribute("href", /keywords=Zebra\+manager&location=Chicago/);
  await noSideways(page); await done();

  await open(/Get a person inside/);
  await expect(page.getByRole("link", { name: /People who do this job/ })).toHaveAttribute("href", /Zebra/); // it remembers while the page is open
  await noSideways(page); await done();
  await open(/Talk to headhunters/); await noSideways(page); await done();

  await open(/Find your people/);
  const groups = page.getByRole("region", { name: "Groups" });
  await expect(groups.getByLabel("Your area")).toHaveValue("Chicago");
  await expect(groups.getByRole("listitem").first()).toContainText("Chicago");
  await groups.getByLabel("Your field").selectOption("finance");
  await noSideways(page);
  await groups.getByLabel("Search", { exact: true }).fill("zzzz");
  await expect(groups.getByText("Nothing with those words", { exact: false })).toBeVisible();
  await done();

  await open(/Walk into the room/);
  await page.getByLabel("I work with").fill("hospitals"); await page.getByLabel("when they").fill("run late");
  await expect(page.getByText("“I work with hospitals when they run late.”")).toBeVisible();
  await noSideways(page); await done();
  await open(/Apply, then follow up/); await noSideways(page); await done();

  const kept = await page.evaluate(() => JSON.stringify(localStorage));
  expect(kept).not.toMatch(/Zebra|Chicago/);
  expect(JSON.parse(JSON.parse(kept).bp_jobs)).toHaveLength(7);
  await page.getByRole("link", { name: "I have an interview" }).click();
  await expect(page.getByRole("heading", { name: "Interview coming up?" })).toBeVisible();
  await expect(page.getByRole("link", { name: /No interview yet/ })).toBeVisible();
  expect([bad, out]).toEqual([[], []]);
});
