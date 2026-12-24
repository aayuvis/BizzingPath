import { test, expect } from "@playwright/test";
import films from "../../public/watch/films.json" with { type: "json" };
import toons from "../../public/watch/toons.json" with { type: "json" };

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.getItem("bp_skip") ?? localStorage.setItem("bp_skip", "1"));
});

test("a film plays, skips, ends on its law, and the next one is offered after it", async ({ page }) => {
  await page.goto("/today");
  await page.getByRole("link", { name: /Goes with your lesson/ }).click(); // opens that film
  await expect(page).toHaveURL(/\/watch\/?\?film=/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goto("/watch");
  await expect(page.locator("main li")).toHaveCount(films.length + toons.length);
  await page.getByRole("button", { name: `Play ${films[0].title}` }).click();
  const at = () => page.evaluate(() => document.querySelector("audio")?.currentTime ?? 0);
  await expect.poll(at).toBeGreaterThan(0.3);
  const bar = (await page.getByRole("slider", { name: "Position" }).boundingBox())!;
  await page.mouse.click(bar.x + bar.width * 0.985, bar.y + bar.height / 2); // a tap near the end, as a person does it
  await expect.poll(at).toBeGreaterThan(films[0].dur * 0.95);
  await expect(page.getByRole("dialog").getByRole("button", { name: films[1].title })).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole("dialog").getByRole("link", { name: /^Lesson: / })).toBeVisible();
  await page.getByRole("button", { name: "All films" }).click();
  await expect(page.getByRole("button", { name: `Play ${films[1].title}` })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: `Play ${films[1].title}` })).toBeVisible();
});

test("a Crossed Wires film stops, asks, says how each line is read, and goes on", async ({ page }) => {
  const film = films.find((f) => f.id === "ill-try")!;
  await page.goto("/watch/?film=ill-try"); // what a shared clip links to
  const dialog = page.getByRole("dialog", { name: film.title });
  await expect(dialog).toBeVisible();
  const audio = (f: string) => page.evaluate(`(() => { const a = document.querySelector("audio"); return ${f}; })()`);
  await expect.poll(() => audio("a.readyState")).toBeGreaterThan(0);
  const s = (await page.evaluate(() => fetch("/watch/film/ill-try.json").then((r) => r.json()))).ask as { s: number; opts: [string, string][]; ans: number };
  await audio(`(a.currentTime = ${s.s - 1}, a.play().then(() => 1, () => 0))`);
  const ask = dialog.getByRole("group", { name: "What would you do?" });
  await expect(ask).toBeVisible();
  await expect.poll(() => audio("a.paused")).toBe(true);
  await expect(ask.getByText(s.opts[s.ans][1])).toHaveCount(0); // nothing is given away before the pick
  await ask.getByRole("button", { name: s.opts[0][0] }).click();
  for (const [, read] of s.opts) await expect(ask.getByText(read)).toBeVisible();
  await expect(ask.getByLabel("Lands best")).toHaveCount(1);
  await ask.getByRole("button", { name: "See what happens" }).click();
  await expect(ask).toBeHidden();
  await expect.poll(() => audio("a.currentTime")).toBeGreaterThan(s.s + 0.5);
});

test("two days after a film, Today asks if its line was used, and counts it", async ({ page }) => {
  const film = films.find((f) => f.id === "ill-try")!;
  await page.addInitScript(() => localStorage.getItem("bp_used") ?? localStorage.setItem("bp_used", JSON.stringify({ "ill-try": { at: Date.now() - 2.1 * 86_400_000 }, "head-wobble": { at: Date.now() - 3_600_000 } })));
  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "Did you use it?" })).toBeVisible();
  await expect(page.getByText(film.line)).toBeVisible();
  await page.getByRole("button", { name: "Used it" }).click();
  await expect(page.getByText("Your first line, used for real.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Got a minute?" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Did you use it?" })).toHaveCount(0);
});

test("a film's end card shares its clip", async ({ page }) => {
  await page.addInitScript(() => Object.assign(navigator, { canShare: () => true, share: (d: { files: File[]; text: string }) => { (window as unknown as { sent: unknown }).sent = [d.files[0].name, d.files[0].size, d.text]; return Promise.resolve(); } }));
  await page.goto("/watch/?film=ill-try");
  await expect.poll(() => page.evaluate(() => document.querySelector("audio")?.readyState ?? 0)).toBeGreaterThan(0);
  await page.evaluate(() => { const a = document.querySelector("audio")!; a.currentTime = a.duration - 0.6; return a.play().catch(() => {}); });
  await page.getByRole("button", { name: "Share a clip" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { sent?: unknown[] }).sent)).toEqual(["ill-try.mp4", expect.any(Number), expect.stringContaining("/watch/?film=ill-try")]);
});

test("a cartoon opens from its row, hands over to the next, closes with Escape, and has its own link", async ({ page }) => {
  await page.goto("/watch");
  const row = page.getByRole("region", { name: "Well, That Was Awkward" });
  await row.getByRole("button", { name: toons[0].title }).click();
  const first = page.getByRole("dialog", { name: toons[0].title });
  await expect(first.locator("video")).toHaveAttribute("src", new RegExp(`/watch/clip/${toons[0].id}\\.mp4$`));
  await first.getByRole("button", { name: toons[1].title }).click();
  await expect(page.getByRole("dialog", { name: toons[1].title })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(row.getByRole("button", { name: toons[1].title })).toBeFocused();
  for (const t of toons) for (const f of [`clip/${t.id}.mp4`, `img/${t.poster}.webp`]) expect((await page.request.head(`/watch/${f}`)).ok(), f).toBe(true);
  await page.goto(`/watch/?film=${toons[0].id}`); // what a shared cartoon links to
  await expect(page.getByRole("dialog", { name: toons[0].title })).toBeVisible();
});

test("a film with moving pictures plays on with still ones where a phone can't draw them", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind === "webgl2" ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof get;
  });
  await page.goto("/watch/?film=boss-dinner");
  const film = page.getByRole("dialog");
  await expect(film.locator("img").first()).toBeAttached();
  await expect(page.getByTestId("stage")).toHaveCount(0);
});

test("a phone that freezes for a second still gets the film's question", async ({ page }) => {
  await page.goto("/watch/?film=ill-try");
  await expect.poll(() => page.evaluate(() => document.querySelector("audio")?.readyState ?? 0)).toBeGreaterThan(0);
  await page.evaluate(async () => {
    const { ask } = await (await fetch("/watch/film/ill-try.json")).json(), a = document.querySelector("audio")!;
    a.currentTime = ask.s - 1.5;
    await a.play();
    while (a.currentTime < ask.s - 0.6) await new Promise((r) => setTimeout(r, 20));
    for (const end = performance.now() + 1600; performance.now() < end;); // the freeze, right across the moment
  });
  await expect(page.getByRole("group", { name: "What would you do?" })).toBeVisible();
});

test("the cartoons' chip takes you to their row, by its name", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await page.goto("/watch/");
  await page.getByRole("button", { name: "Well, That Was Awkward", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Well, That Was Awkward" })).toBeInViewport();
  await expect(page.getByText(/cartoons?/i)).toHaveCount(0);
});
