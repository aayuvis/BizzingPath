import { test, expect, type Page } from "@playwright/test";
import { handle } from "../../server/members/handler";
import { lawsBox, SAMPLE } from "../members/laws-sample";
import { CODE, ENV, Fake, sign } from "../members/fake";

/** Only for a build with members on: npm run e2e:members. The real server code answers, over stand-ins for Supabase and Stripe. */
const MEMBERS = process.env.NEXT_PUBLIC_MEMBERS_URL ?? "";
test.skip(!MEMBERS || process.env.NEXT_PUBLIC_MEMBERS_TRIAL === "1", "members are off or hidden in this build");
const DAY = 86400_000;
const date = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
type World = { f: Fake; sent: { path: string; body: string }[]; down: boolean; hook: boolean };

async function world(page: Page, seed: Record<string, unknown> = {}): Promise<World> {
  const w: World = { f: new Fake(), sent: [], down: false, hook: true };
  await page.route(`${MEMBERS}/**`, async (r) => {
    const q = r.request();
    if (w.down) return r.abort();
    w.sent.push({ path: new URL(q.url()).pathname, body: q.postData() ?? "" });
    const h = await q.allHeaders();
    const res = await handle(new Request(q.url(), { method: q.method(), body: q.postData(), headers: { origin: h.origin ?? "http://localhost:3100", ...(h.authorization ? { authorization: h.authorization } : {}) } }), { ...ENV, MEDIA: await lawsBox() } as typeof ENV, w.f.fetch);
    return r.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
  });
  // Stripe's own pages: pay, or press back.
  await page.route("https://pay.test/**", async (r) => {
    const u = new URL(r.request().url()), s = w.f.things.sessions.find((x) => x.id === u.searchParams.get("s"));
    if (u.searchParams.has("paid")) {
      const sub = w.f.pay(s!.id), raw = JSON.stringify({ type: "checkout.session.completed", data: { object: { customer: sub.customer } } });
      if (w.hook) await handle(new Request("https://w.test/stripe", { method: "POST", body: raw, headers: { "stripe-signature": sign(raw) } }), ENV, w.f.fetch);
      return r.fulfill({ status: 302, headers: { location: String(s!.success_url) } });
    }
    return r.fulfill({ contentType: "text/html", body: s ? `<a href="${u}&paid=1">Pay</a> <a href="${s.cancel_url}">Back</a>` : `<h1>Portal ${u.searchParams.get("portal")}</h1>` });
  });
  await page.addInitScript((o) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("bp_skip", "1"); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, JSON.stringify(v)); } }, seed);
  return w;
}
async function signIn(page: Page, email = "ana@example.com") {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await page.getByLabel("Your code").fill(CODE);
}
async function join(page: Page) {
  await page.goto("/join/");
  await signIn(page);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start my 7 days free" }).click();
  await page.getByRole("link", { name: "Pay" }).click();
  await expect(page.getByRole("heading", { name: "You’re in" })).toBeVisible();
}
const lock = (page: Page) => page.getByRole("main").getByRole("link", { name: /Start 7 days free|Choose a plan|Join again/ });
const tidy = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
const done = (step = 9) => ({ step, steps: 10, answers: {}, order: 3, completedAt: Date.now() });

test("free without a login: the videos, the opening questions, the check, the lists and the plain pages", async ({ page }) => {
  const w = await world(page);
  for (const p of ["/watch/", "/library/", "/start/", "/check/", "/today/", "/path/", "/me/", "/notes/", "/terms/", "/privacy/", "/delete/"]) {
    await page.goto(p);
    await expect(page.locator("main").first()).toBeVisible();
    await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
    await expect(lock(page), p).toHaveCount(0);
    await tidy(page);
  }
  expect(w.sent).toEqual([]);
});

test("everything else is locked, and the way back is one tap", async ({ page }) => {
  await world(page);
  for (const p of ["/coach/", "/accent/", "/swipe/speak/", "/daily/", "/tools/", "/dress/", "/usa/", "/practice/", "/reference/", "/journeys/calls/", "/session/coffee/", "/reference-cards/", "/laws/"]) {
    expect((await page.goto(p))!.status(), p).toBe(200);
    await expect(lock(page), p).toBeVisible();
    await tidy(page);
  }
  await page.goto("/coach/");
  await expect(page.getByRole("navigation", { name: "Main" }).locator("visible=true")).toHaveCount(1);
  await page.goto("/accent/");
  await expect(page.getByRole("link", { name: "Say ten words free" })).toBeVisible();
  await page.getByRole("link", { name: "Watch the free videos" }).click();
  await expect(page).toHaveURL(/\/watch/);
});

test("the first lesson is free, whichever it is; the second asks", async ({ page }) => {
  await world(page);
  await page.goto("/lesson/IN-L1-1.3/");
  await expect(page.getByRole("progressbar", { name: "Lesson progress" })).toBeVisible();
  await page.goto("/lesson/IN-L0-0.3/"); // only looked at the other one: this can still be it
  await expect(page.getByRole("progressbar", { name: "Lesson progress" })).toBeVisible();
  await page.evaluate((l) => localStorage.setItem("bp_lessons", JSON.stringify(l)), { "IN-L1-1.3": { ...done(), step: 0, completedAt: undefined }, "IN-L0-0.3": done() });
  await page.goto("/lesson/IN-L0-0.3/");
  await expect(lock(page)).toHaveCount(0);
  await page.goto("/lesson/IN-L1-1.3/");
  await expect(page.getByRole("heading", { name: "Your first lesson was free" })).toBeVisible();
});

test("sign in, choose, agree, pay, and carry on where you were; progress is kept and never sent", async ({ page }) => {
  const lessons = { "IN-L0-0.3": done(), "IN-L1-1.3": done() };
  const w = await world(page, { bp_lessons: lessons, bp_answers: { secret: 1 } });
  await page.goto("/coach/");
  await lock(page).click();
  await expect(page.getByRole("checkbox", { name: /Email me about new books/ })).not.toBeChecked(); // never ticked for them
  await expect(page.getByText("Then $69 a year or $6.90 a month.", { exact: false })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lived, not generated." })).toBeVisible();
  await tidy(page);
  await page.getByLabel("Email", { exact: true }).fill("nope");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "doesn’t look right" })).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill("Ana@Example.com");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Your code")).toBeFocused();
  await page.keyboard.type("000000");
  await expect(page.getByRole("alert").filter({ hasText: "didn’t work" })).toBeVisible();
  await page.getByLabel("Your code").fill(CODE);
  const first = date(Date.now() + 7 * DAY), start = page.getByRole("button", { name: "Start my 7 days free" }), box = page.getByRole("checkbox");
  await expect(page.getByText(`Your first payment is on ${first}.`, { exact: false })).toBeVisible();
  await expect(box).not.toBeChecked();
  await expect(start).toBeDisabled();
  await box.check();
  await page.getByRole("radio", { name: /Monthly/ }).check({ force: true });
  await expect(box).not.toBeChecked(); // a yes to one price is not a yes to another
  await expect(page.getByText(`will charge my card $6.90 a month, starting on ${first}`, { exact: false })).toBeVisible();
  await box.check();
  await tidy(page);
  await start.click();
  await page.getByRole("link", { name: "Back" }).click();
  await expect(page.getByText("Nothing was charged.", { exact: false })).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start my 7 days free" }).click();
  await page.getByRole("link", { name: "Pay" }).click();
  await expect(page.getByText(`Free until ${first}.`, { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page).toHaveURL(/\/coach/);
  await expect(lock(page)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Coach", exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("bp_lessons")!))).toEqual(lessons);
  expect(JSON.stringify(w.sent)).not.toMatch(/secret|bp_|IN-L/);
  for (const s of w.sent) for (const k of Object.keys(JSON.parse(s.body || "{}"))) expect(["email", "code", "plan", "cents", "trial", "consent", "fresh", "refresh", "news"]).toContain(k);
});

test("news by email: ticked at sign-up, off and on again on Me, and not offered to someone only signing in", async ({ page }) => {
  const w = await world(page), row = () => [...w.f.rows.values()][0], box = page.getByRole("checkbox", { name: /Email me about new books/ });
  await page.goto("/join/?in=1"); await expect(page.getByLabel("Email", { exact: true })).toBeVisible(); await expect(box).toHaveCount(0);
  await page.goto("/join/"); await expect(box).not.toBeChecked(); await box.focus(); await page.keyboard.press("Space"); await expect(box).toBeChecked();
  await signIn(page); await expect(page.getByRole("button", { name: "Start my 7 days free" })).toBeVisible();
  expect(row().news_at).toBeTruthy();
  await page.goto("/me/"); await expect(box).toBeChecked(); await tidy(page);
  await box.click(); await expect(box).not.toBeChecked(); expect(row().news_at).toBeNull();
  await box.click(); await expect(box).toBeChecked(); expect(row().news_at).toBeTruthy();
});

test("Stripe's message is late: the page asks by itself", async ({ page }) => {
  const w = await world(page);
  w.hook = false;
  await join(page);
});

test("a tester pays nothing and gives no card; a wrong code says so", async ({ page }) => {
  const w = await world(page);
  await page.goto("/join/");
  await signIn(page);
  const code = page.getByLabel("Have a code?");
  await code.fill("NOPE"); await page.keyboard.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "isn’t one we can use" })).toBeVisible();
  await tidy(page);
  await code.fill("green-door-77"); await page.getByRole("button", { name: "Use it" }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await page.getByRole("button", { name: "Start my 3 months" }).click();
  await expect(page.getByRole("heading", { name: "You’re in" })).toBeVisible();
  expect(w.f.things.sessions).toEqual([]);
  await page.goto("/me/");
  await expect(page.getByText("No card. It stops by itself.", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel membership" })).toHaveCount(0);
});

test("on Me: cancel goes to Stripe, sign out locks, delete stops the payment", async ({ page }) => {
  const w = await world(page);
  await join(page);
  await page.goto("/me/");
  await expect(page.getByText("Your first payment is that day.", { exact: false })).toBeVisible();
  await tidy(page);
  await page.getByRole("button", { name: "Cancel membership" }).click();
  await expect(page.getByRole("heading", { name: "Portal cancel" })).toBeVisible();
  w.f.subs[0].cancel_at_period_end = true;
  await page.goto("/me/?member=1");
  await expect(page.getByText("Cancelled. Open until", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel membership" })).toHaveCount(0);
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("button", { name: "Delete it" }).click();
  await expect(page.getByText("Your account is deleted.", { exact: false })).toBeVisible();
  expect([w.f.subs[0].status, w.f.users.size]).toEqual(["canceled", 0]);
  await page.goto("/coach/");
  await expect(lock(page)).toBeVisible();
});

test("offline: a member stays in, for a week past the date and no longer; someone who cancelled, only to the date", async ({ page }) => {
  const w = await world(page);
  await join(page);
  w.down = true;
  const past = (days: number, renews = true) => page.evaluate(([d, r, day]) => {
    const s = JSON.parse(localStorage.getItem("uc_member")!), t = Date.now() - d * day;
    s.at = t - day; s.member.until = new Date(t).toISOString(); s.member.renews = r ? s.member.until : null;
    localStorage.setItem("uc_member", JSON.stringify(s));
  }, [days, renews ? 1 : 0, DAY]);
  const see = async (locked: boolean) => { await page.goto("/coach/"); await expect(page.locator("[aria-busy=true]")).toHaveCount(0); await expect(lock(page)).toHaveCount(locked ? 1 : 0); };
  await see(false);
  await past(6); await see(false);
  await past(8); await see(true);
  await past(1, false); await see(true);
  w.down = false; // back online: the server says it is still open
  await page.goto("/coach/");
  await expect(page.getByRole("heading", { name: "Coach", exact: true })).toBeVisible();
});

test("an ended membership locks at the next look, and a server that is down says so plainly", async ({ page }) => {
  const w = await world(page);
  await join(page);
  w.f.subs[0].status = "canceled";
  Object.assign([...w.f.rows.values()][0], { status: "ended", access_until: null, renews_at: null });
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("uc_member")!); s.at -= 7 * 3600_000; localStorage.setItem("uc_member", JSON.stringify(s)); });
  await page.goto("/coach/");
  await expect(page.getByRole("heading", { name: "Your membership has ended" })).toBeVisible();
  await page.goto("/join/");
  await expect(page.getByRole("heading", { name: "Choose your plan" })).toBeVisible(); // the free week is used
  await expect(page.getByRole("button", { name: "Join", exact: true })).toBeDisabled();
  await page.getByRole("checkbox").check();
  w.f.broken = "api.stripe.com";
  await page.getByRole("button", { name: "Join", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Nothing was charged" })).toBeVisible();
});

test("after 20 seconds, one invitation: every benefit and the button in view, then quiet for a week", async ({ page }) => {
  await world(page);
  await page.addInitScript(() => { if (!sessionStorage.getItem("uc_secs")) sessionStorage.setItem("uc_secs", "16"); });
  await page.goto("/library/");
  const card = page.getByRole("dialog", { name: /Excel at work in America/ });
  await expect(card).toHaveCount(0);
  await expect(card).toBeVisible({ timeout: 12_000 });
  await expect(card.getByText("$6.90 a month or $69 a year")).toBeVisible();
  for (const t of ["Language coach", "Career coach", "12 tailor-made courses", "Real stories"]) await expect(card.getByText(t, { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(card.getByText("From people who moved here, and from history.")).toBeInViewport({ ratio: 1 }); // the last line, whole
  await expect(card.getByRole("link", { name: "Start 7 days free" })).toBeInViewport({ ratio: 1 });
  if (page.viewportSize()!.width < 600) {
    await page.setViewportSize({ width: 390, height: 664 }); // a phone with the browser's bars showing
    for (const t of ["Language coach", "Real stories"]) await expect(card.getByText(t, { exact: true })).toBeInViewport({ ratio: 1 });
  }
  await tidy(page);
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await page.goto("/watch/");
  await page.waitForTimeout(5000);
  await expect(card).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem("uc_invite", String(Date.now() - 8 * 86400_000)));
  await card.getByRole("link", { name: "Start 7 days free" }).click();
  await expect(page).toHaveURL(/\/join\/?\?to=/);
  await page.waitForTimeout(4500);
  await expect(card).toHaveCount(0);
});

test("someone who keeps tapping and moving between pages is invited too", async ({ page }) => {
  await world(page);
  await page.addInitScript(() => { if (!sessionStorage.getItem("uc_secs")) sessionStorage.setItem("uc_secs", "12"); });
  await page.goto("/library/");
  const nav = page.getByRole("navigation", { name: "Main" }).locator("visible=true"), card = page.getByRole("dialog", { name: /Excel at work in America/ });
  const stop = Date.now() + 20_000;
  // A new page every 1.7 seconds: before, the wait began again on each one.
  for (let i = 0; Date.now() < stop && !(await card.isVisible()); i++) {
    await nav.getByRole("link", { name: ["Me", "Today", "Library", "Path"][i % 4], exact: true }).click({ timeout: 1500 }).catch(() => {});
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(1700);
  }
  await expect(card).toBeVisible();
});

test("a member is never invited", async ({ page }) => {
  await world(page);
  await join(page);
  await page.evaluate(() => sessionStorage.setItem("uc_secs", "99"));
  await page.goto("/today/");
  await page.waitForTimeout(5000);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the 24 Laws: shut for a visitor, and a step at a time for a member", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const w = await world(page);
  await page.goto("/library/");
  await page.getByRole("link", { name: "24 Laws of Leadership" }).click();
  await expect(page.getByRole("heading", { name: "24 Laws of Leadership" })).toBeVisible();
  await expect(lock(page)).toBeVisible();
  expect(w.sent.some((x) => x.path === "/laws")).toBe(false);
  await join(page);
  await page.goto("/laws/");
  await page.getByRole("link", { name: "Start: Before you begin" }).click();
  const box = page.getByRole("dialog");
  await expect(box.getByText("Welcome to the sample.")).toBeVisible();
  await page.goto("/laws/#sample-law");
  await expect(box.getByRole("heading", { name: "The sample law" })).toBeVisible();
  await box.getByRole("link", { name: "Start" }).click();
  await expect(box.getByText("Because it matters.")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(box.getByRole("progressbar", { name: "Steps" })).toHaveAttribute("aria-valuemax", "1"); // on to What
  await box.getByRole("link", { name: "How", exact: true }).click();
  await box.getByText("Try it").click();
  await expect(box.getByText("Ask me about [my case].")).toBeVisible();
  await expect(box.getByText("The decision.")).toBeVisible();
  await box.getByRole("link", { name: "Practice", exact: true }).click();
  await expect(box.getByRole("link", { name: "Skip" })).toBeVisible();
  await box.getByRole("button", { name: "The good line" }).click();
  await expect(box.getByText("This is the one.")).toBeVisible();
  await box.getByRole("link", { name: "Next" }).click();
  await box.getByLabel("What happened?").fill("my own secret case");
  await page.reload(); // the place and the note are kept
  await expect(box.getByLabel("What happened?")).toHaveValue("my own secret case");
  await box.getByRole("link", { name: "Next" }).click();
  await box.getByRole("button", { name: "Yes, with my notes" }).click();
  await box.getByRole("link", { name: "Finish" }).click();
  await expect(box.getByRole("heading", { name: "The sample law, done" })).toBeVisible();
  await tidy(page);
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(page.getByText("1 of 1 done.")).toBeVisible();
  const kept = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  expect(kept).not.toContain("Because it matters"); // the course isn't written down on the device
  expect(JSON.stringify(w.sent)).not.toContain("secret case");
  expect(SAMPLE.pages).toHaveLength(2);
  expect(errors).toEqual([]);
});
