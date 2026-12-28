import { test, expect, type Page } from "@playwright/test";

type Log = { days: Record<string, { rounds: string[][]; marks: Record<string, number>; at: number }>; missed: Record<string, number> };
const log = async (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("bp_feed") ?? "null") as Log);
const day = async (page: Page) => Object.values((await log(page)).days)[0];
const now = (page: Page) => page.locator("section[data-now]");
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.getItem("bp_skip") ?? localStorage.setItem("bp_skip", "1"));
});

/** Do whatever this card asks for, and move on. */
async function play(page: Page, n: number) {
  const at = now(page);
  await expect(at).toHaveAttribute("aria-label", `Card ${n} of 12`);
  const kind = await at.getAttribute("data-kind");
  const tap = (name: string | RegExp) => at.getByRole("button", { name }).first().click();
  if (kind === "pair") { await tap("Yes"); await tap("Next"); }
  else if (kind === "push") { await tap("Skip it"); await tap("Next"); }
  else if (["quiz", "ask", "saying", "ear", "region"].includes(kind!)) { await at.locator('[data-key="1"]').click(); await tap("Next"); }
  else if (kind === "talk") { await tap(/Answer out loud/); await tap("I’ve answered"); await tap("Nearly"); }
  else if (kind === "story") { for (let i = 0; i < 25 && (await at.getByRole("status").count()) === 0; i++) await at.locator("[data-next]").first().click(); await tap("Next"); }
  else if (kind === "word") {
    // The word itself is on the card, big, not only how it sounds.
    const word = at.getByRole("heading", { level: 2 });
    expect(await word.evaluate((h) => h.scrollWidth <= h.clientWidth && h.getBoundingClientRect().height > 40)).toBe(true);
    await page.keyboard.press("ArrowDown"); // a card can always be passed
  }
  else await at.locator("[data-next]").first().click();
  return kind;
}

test("Today opens the cards on a video; a round of twelve plays through, keeps its place, ends, and offers twelve more", async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/today");
  await page.getByRole("link", { name: /Swipe.*12 cards/ }).click();
  await page.waitForURL(/\/daily/);
  const kinds: (string | null)[] = [];
  for (let n = 1; n <= 5; n++) kinds.push(await play(page, n));
  // Leaving loses nothing.
  await expect.poll(async () => (await day(page)).at).toBe(5);
  await page.goto("/today");
  await page.getByRole("link", { name: /Carry on/ }).click();
  for (let n = 6; n <= 12; n++) kinds.push(await play(page, n));
  expect(kinds.slice(0, 2)).toEqual(["clip", "ask"]);
  // one tap about the cards; what was answered is kept as skills, the line taken as the day's move
  await page.getByRole("button", { name: "Too easy" }).click();
  await expect(page.getByRole("heading", { name: "Done. Go use one." })).toBeVisible();
  await expect(page.getByText("Tomorrow’s questions go up a level.")).toBeVisible();
  await expect(page.getByText("Day 1 of 21")).toBeVisible();
  const kept = await page.evaluate(() => [JSON.parse(localStorage.bp_answers), JSON.parse(localStorage.bp_loop)]);
  expect(Object.keys(kept[0]).length).toBeGreaterThanOrEqual(4);
  expect(kept[1].moves).toHaveLength(1);
  await expect.poll(async () => (await day(page)).at).toBe(12);
  await page.getByRole("button", { name: "12 more" }).click();
  await expect(now(page)).toHaveAttribute("aria-label", "Card 1 of 12");
  expect((await day(page)).rounds).toHaveLength(2);
  expect(errors).toEqual([]);
});

test("a line can be pushed; a nudge is not a choice; the wrong one is kept to come back", async ({ page }) => {
  await page.goto("/daily");
  await play(page, 1);
  await play(page, 2);
  await play(page, 3);
  await expect(now(page)).toHaveAttribute("aria-label", "Card 4 of 12");
  const card = now(page).locator('[data-card="pair"]');
  await page.waitForTimeout(400); // the scroll comes to rest
  const b = (await card.boundingBox())!;
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  const push = async (dx: number) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y, { steps: 5 }); await page.mouse.up(); };
  await push(30);
  await expect(now(page).getByRole("status")).toHaveCount(0);
  await push(150);
  await expect(now(page).getByRole("status")).toBeVisible();
  const l = await log(page), d = Object.values(l.days)[0], id = d.rounds[0][3];
  expect([0, 1]).toContain(d.marks[id]);
  expect(id in l.missed).toBe(d.marks[id] === 0);
});

test("the keyboard plays it: arrows push, move on and go back; Escape leaves", async ({ page }) => {
  await page.goto("/daily");
  for (let n = 1; n < 4; n++) {
    await expect(now(page)).toHaveAttribute("aria-label", `Card ${n} of 12`);
    await page.waitForTimeout(400);
    await page.keyboard.press("ArrowDown");
  }
  await expect(now(page)).toHaveAttribute("aria-label", "Card 4 of 12");
  await page.keyboard.press("ArrowRight");
  await expect(now(page).getByRole("status")).toBeVisible();
  await page.waitForTimeout(400);
  await page.keyboard.press("ArrowUp");
  await expect(now(page)).toHaveAttribute("aria-label", "Card 3 of 12");
  await page.keyboard.press("Escape");
  await page.waitForURL(/\/today/);
});

test("forty-eight cards and the day is over", async ({ page }) => {
  const finish = () => page.evaluate(() => { const l = JSON.parse(localStorage.bp_feed); for (const d of Object.values(l.days) as { at: number }[]) d.at = 12; localStorage.bp_feed = JSON.stringify(l); });
  await page.goto("/daily");
  await expect(now(page)).toBeVisible();
  for (let r = 1; r < 4; r++) {
    await finish();
    await page.goto("/today");
    await page.getByRole("link", { name: "12 more" }).click();
    await expect(now(page)).toHaveAttribute("aria-label", "Card 1 of 12");
    expect((await day(page)).rounds).toHaveLength(r + 1);
  }
  const all = (await day(page)).rounds.flat();
  expect(new Set(all).size).toBe(48); // nothing twice in a day
  await finish();
  await page.goto("/daily");
  await expect(page.getByRole("heading", { name: "That’s the day. Go use one." })).toBeVisible();
  await expect(page.getByRole("button", { name: "12 more" })).toHaveCount(0);
  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "That’s all for today" })).toBeVisible();
});

test("the next day: did you use it, kept on Me when they did; a week of answers makes the numbers theirs", async ({ page }) => {
  const d = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 864e5);
  const items = { clarity: "0.3", voice: "0.6", ownership: "0.1", tone: "0.4" };
  await page.addInitScript(([d, items]) => {
    if (localStorage.bp_loop) return;
    localStorage.bp_loop = JSON.stringify({ moves: [{ day: d - 1, id: "line:IN-L0-0.3:1", text: "I’ll have it by Friday." }], feel: {} });
    localStorage.bp_answers = JSON.stringify(Object.fromEntries(Object.values(items).flatMap((i, k) => [1, 2, 3, 4].map((n) => [`quiz:IN-L0-${i}-q${n}`, [d - n, k === 1 ? 0 : 1]]))));
  }, [d, items] as const);
  await page.goto("/today");
  await expect(page.getByRole("link", { name: "Clarity 58, +8 this week. How to raise it" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Voice 42, −8 this week. How to raise it" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Career 50. How to raise it" })).toBeVisible();
  await page.goto("/daily");
  await expect(now(page)).toBeVisible();
  await page.evaluate(() => { const l = JSON.parse(localStorage.bp_feed); for (const x of Object.values(l.days) as { at: number }[]) x.at = 12; localStorage.bp_feed = JSON.stringify(l); });
  await page.reload();
  await expect(page.getByText("I’ll have it by Friday.")).toBeVisible();
  await page.getByRole("button", { name: "Did it" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("heading", { name: "Done. Go use one." })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Done. Go use one." })).toBeVisible(); // asked once
  await page.goto("/me");
  await expect(page.getByRole("heading", { name: "Used at work 1" })).toBeVisible();
});

test("Listen plays the recording, from this site only", async ({ page }) => {
  const got: string[] = [];
  page.on("request", (r) => r.url().includes("/audio/") && got.push(r.url()));
  await page.goto("/lesson/IN-L1-1.1");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Listen to this card" }).click();
  await expect.poll(() => got.some((u) => /localhost.*\/audio\/[a-z0-9]+\.mp3$/.test(u))).toBe(true);
  await expect(page.getByRole("button", { name: "Listen to this card" })).toHaveAttribute("aria-pressed", "true");
});
