import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import type { LessonPack } from "../../lib/content/schemas";

const pack = (id: string): LessonPack =>
  (JSON.parse(readFileSync(`public/data/path-${id.slice(0, 2)}.json`, "utf8")) as LessonPack[]).find((p) => p.id === id)!;
const store = (page: Page, k: string) => page.evaluate((x) => JSON.parse(localStorage.getItem(x) ?? "null"), k);
async function noSideScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw, "horizontal overflow").toBeLessThanOrEqual(cw);
}

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.getItem("bp_skip") ?? localStorage.setItem("bp_skip", "1"));
});

/** Plays from the current screen to Finish, answering every question right. */
async function play(page: Page, p: LessonPack, until: (screen: string) => boolean = () => false) {
  for (let i = 0; i < 80; i++) {
    if (await page.getByText("Lesson complete").isVisible()) return;
    const bar = page.getByRole("progressbar", { name: "Lesson progress" });
    const before = await bar.getAttribute("aria-valuenow");
    const text = await page.locator("main").innerText();
    if (until(text)) return;
    await noSideScroll(page);
    const commit = page.getByRole("button", { name: "I commit" });
    if (await commit.isVisible()) await commit.click();
    const m = /question (\d+) of/i.exec(text);
    const locked = page.getByRole("button", { name: "Choose an answer" });
    if (m && (await locked.isVisible())) {
      await expect(locked).toBeDisabled();
      const q = p.quiz[Number(m[1]) - 1];
      await page.locator("main ul button").nth(q.answerIndex).click();
      await expect(page.getByText("RIGHT.")).toBeVisible();
    }
    if (await page.getByRole("button", { name: "Pick one" }).isVisible()) await page.locator("main li button").first().click();
    const star = page.getByRole("button", { name: "Save to My Phrases" }).first();
    if (await star.isVisible()) await star.click();
    const row = page.getByRole("button", { name: /^(Next row|Go on)$/ });
    while (await row.isVisible()) await row.click();
    await page.getByRole("button", { name: /^(Continue|Finish lesson)$/ }).click();
    await expect.poll(async () => (await page.getByText("Lesson complete").isVisible()) || (await bar.getAttribute("aria-valuenow")) !== before).toBe(true);
  }
  throw new Error("the lesson never finished");
}

test("a lesson a founder lived ends with their words, and leads to the whole note", async ({ page }) => {
  await page.goto("/lesson/IN-L1-1.1");
  await play(page, pack("IN-L1-1.1"));
  await page.getByRole("link", { name: /A founder lived this one/ }).click();
  await page.waitForURL(/\/notes\/?#outcome-first/);
});

for (const id of ["IN-L0-0.3", "JP-L1-1.4"])
  test(`${id} plays end to end and everything it promises is kept`, async ({ page }) => {
    const p = pack(id);
    await page.goto(`/lesson/${id}`);
    await play(page, p);
    await expect(page.getByText("Lesson complete")).toBeVisible();
    const done = (await store(page, "bp_lessons"))[id];
    expect(done.completedAt).toBeGreaterThan(0);
    expect([done.quizRight, done.quizTotal]).toEqual([p.quiz.length, p.quiz.length]);
    expect((await store(page, "bp_challenges"))[id].committedAt).toBeGreaterThan(0);
    expect((await store(page, "bp_drills"))[0].packId).toBe(id);
    expect(await store(page, "bp_phrases")).toHaveLength(1);
  });

test("leaving mid-lesson resumes on the same screen, and a link carries it to another device", async ({ page, browser }) => {
  const p = pack("IN-L0-0.3");
  await page.goto("/lesson/IN-L0-0.3");
  await play(page, p, (t) => /card 3 of/i.test(t));
  await page.getByRole("link", { name: /Leave/ }).click();
  await page.goto("/lesson/IN-L0-0.3");
  await expect(page.getByText("Card 3 of")).toBeVisible();

  await page.goto("/me");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t: string) => void ((window as unknown as { copied: string }).copied = t) } });
  });
  await page.getByRole("button", { name: "Get my link" }).click();
  await expect(page.getByText("Link copied")).toBeVisible();
  const url = await page.evaluate(() => (window as unknown as { copied: string }).copied);

  const other = await (await browser.newContext()).newPage();
  await other.goto(url);
  expect(await store(other, "bp_lessons"), "nothing changes before you agree").toBeNull();
  await other.getByRole("button", { name: "Carry on here" }).click();
  await other.waitForURL(/today/);
  await other.goto("/lesson/IN-L0-0.3");
  await expect(other.getByText("Card 3 of")).toBeVisible();
  await other.context().close();
});

test("a wrong answer is explained, never scolded, and cannot be changed", async ({ page }) => {
  const p = pack("IN-L0-0.3");
  await page.goto("/lesson/IN-L0-0.3");
  await play(page, p, (t) => /question 1 of/i.test(t));
  const wrong = p.quiz[0].answerIndex === 0 ? 1 : 0;
  await page.locator("main ul button").nth(wrong).click();
  await expect(page.getByText(/HOW IT’S READ HERE/)).toBeVisible();
  await expect(page.locator("main ul button").nth(p.quiz[0].answerIndex)).toBeDisabled();
  await expect(page.locator("main")).not.toContainText(/\bwrong\b/i);
});

test("a finished lesson moves the map; time in the app does not, and neither does saying so", async ({ page }) => {
  await page.goto("/me");
  await page.evaluate(() => {
    const now = Date.now();
    localStorage.setItem("bp_profile", JSON.stringify({ v: 1, answers: { time: "2plus", role: "ic", issues: [], goal: "land", scenarios: {} }, startLevel: 1, leaders: false, reasons: {}, createdAt: now,
      start: { clarity: 50, voice: 50, ownership: 50, tone: 50, visibility: 50, career: 50 }, order: ["0.3", "0.1"] }));
    localStorage.setItem("bp_lessons", JSON.stringify({ "IN-L0-0.3": { step: 0, steps: 1, answers: {}, done: true, completedAt: now, quizRight: 3, quizTotal: 3 } }));
    localStorage.setItem("bp_challenges", JSON.stringify({ "IN-L0-0.3": { committedAt: now - 864e5 } }));
  });
  await page.reload();
  const map = page.getByRole("img", { name: /Presence map/ });
  await expect(map).toHaveAccessibleName(/Clarity: started at 50, now 60/);
  await page.evaluate(() => localStorage.setItem("bp_activity", JSON.stringify({ [Math.floor(Date.now() / 864e5)]: 99999 })));
  await page.reload();
  await expect(map).toHaveAccessibleName(/Clarity: started at 50, now 60/);
  await page.goto("/daily");
  await expect(page.locator("section[data-now]")).toBeVisible();
  await page.evaluate(() => { const l = JSON.parse(localStorage.bp_feed); for (const d of Object.values(l.days) as { at: number }[]) d.at = 12; localStorage.bp_feed = JSON.stringify(l); });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Did you do it?" })).toBeVisible();
  await page.getByRole("button", { name: "Did it" }).click();
  await expect(page.getByRole("heading", { name: "How were the cards?" })).toBeVisible();
  await page.goto("/me");
  await expect(map).toHaveAccessibleName(/Clarity: started at 50, now 60/);
});

test("a rehearsal: they speak, you answer, you tick what you covered", async ({ page }) => {
  await page.goto("/lesson/IN-L3-3.5?at=practice");
  await expect(page.getByText("If I don’t name someone, it looks like I’m covering.")).toBeVisible();
  await page.getByRole("button", { name: "Answer out loud" }).click();
  await page.getByRole("button", { name: "I’ve answered" }).click();
  await expect(page.getByText("You pass when")).toBeVisible();
  await page.getByRole("button", { name: /Shield/ }).click();
  await expect(page.getByRole("button", { name: /Shield/ })).toHaveAttribute("aria-pressed", "true");
  await noSideScroll(page);
});
