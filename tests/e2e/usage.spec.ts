import { expect, test } from "@playwright/test";

/** What leaves the device when it is counted, to the letter. Elsewhere in these tests counting is off, as it is anywhere but the real site. */
test("a visit is a few plain words, once a day; ?count=0 turns this device off", async ({ page }) => {
  const sent: { url: string; items: string[][]; keys: string[] }[] = [];
  await page.route("https://members.test/**", (r) => { const b = r.request().postDataJSON() as { items: string[][] }; sent.push({ url: r.request().url(), items: b.items, keys: Object.keys(b) }); return r.fulfill({ json: { ok: true }, headers: { "access-control-allow-origin": "*" } }); });
  await page.addInitScript(() => { localStorage.setItem("bp_skip", "1"); localStorage.getItem("uc_count") ?? localStorage.setItem("uc_count", "1"); });
  await page.goto("/today?from=youtube");
  await expect.poll(() => sent.length, { timeout: 8000 }).toBe(1);
  const device = test.info().project.name === "desktop" ? "computer" : "phone";
  expect(sent[0]).toEqual({ url: "https://members.test/count", keys: ["items"], items: [["visit", "day"], ["visit", "week"], ["visit", "month"], ["visit", "new"], ["from", "youtube"], ["on", device], ["page", "today"]] });
  await page.goto("/watch?film=toon-tone");
  await expect.poll(() => sent.length, { timeout: 8000 }).toBe(2);
  expect([...sent[1].items].sort()).toEqual([["open", "v:toon-tone"], ["page", "watch"]]);
  await page.goto("/today?count=0");
  await expect(page.getByText("Visits from this device aren’t counted.")).toBeVisible();
  await page.goto("/path");
  await page.waitForTimeout(4600);
  expect(sent).toHaveLength(2);
});
