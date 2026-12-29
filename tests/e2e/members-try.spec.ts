import { test, expect } from "@playwright/test";

/** A build where members show only on a device that asked: NEXT_PUBLIC_MEMBERS_TRIAL=1. This is what the site runs before launch. */
test.skip(process.env.NEXT_PUBLIC_MEMBERS_TRIAL !== "1", "not a trial build");

test("a visitor sees no login, lock or price; a device that opened the try link does, until it turns it off", async ({ page }) => {
  const asked: string[] = [];
  await page.route("https://members.test/**", (r) => { asked.push(r.request().url()); return r.fulfill({ json: { prices: { yearly: 3900, monthly: 499 } }, headers: { "access-control-allow-origin": "*" } }); });
  await page.addInitScript(() => localStorage.setItem("bp_skip", "1"));
  const coach = page.getByRole("heading", { name: "Coach", exact: true }), lock = page.getByRole("heading", { name: "This part is for members" });
  const me = async (n: number) => { await page.goto("/me/"); await expect(page.getByRole("heading", { name: "Your data" })).toBeVisible(); await expect(page.getByRole("heading", { name: "Membership" })).toHaveCount(n); };

  await page.goto("/coach/"); await expect(coach).toBeVisible();
  await me(0); await expect(page.getByText("Your lessons and answers are kept on this device only.")).toBeVisible();
  await page.goto("/join/"); await expect(page.getByRole("heading", { name: "Not open yet" })).toBeVisible();
  expect(asked).toEqual([]);

  await page.goto("/join/?try=1"); await expect(page.getByRole("heading", { name: "Start 7 days free" })).toBeVisible();
  await page.goto("/coach/"); await expect(lock).toBeVisible();
  await me(1);

  await page.goto("/join/?try=0"); await expect(page.getByRole("heading", { name: "Not open yet" })).toBeVisible();
  await page.goto("/coach/"); await expect(coach).toBeVisible();
});
