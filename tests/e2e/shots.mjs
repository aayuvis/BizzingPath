// Screens to look at, phone and desktop: node tests/e2e/shots.mjs <outdir> (serve out/ on PORT first).
import { chromium } from "playwright";
const out = process.argv[2];
const base = `http://localhost:${process.env.PORT ?? 3100}`;
const b = await chromium.launch();
await Promise.all([["phone", { width: 390, height: 844 }, true], ["desktop", { width: 1280, height: 800 }, false]].map(async ([name, viewport, mobile]) => {
  const p = await (await b.newContext({ viewport, isMobile: mobile, hasTouch: mobile })).newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => console.log(name, "ERROR", e.message));
  const shot = async (n, full = false) => { await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${name}-${n}.png`, fullPage: full }); };
  await p.goto(base); await p.waitForURL(/start/);
  await shot("1-start");
  for (const t of ["India", "2 years or more", "Individual contributor"]) await p.getByRole("button", { name: t }).click();
  await p.getByRole("button", { name: "I was passed over" }).click();
  await p.getByRole("button", { name: "Others get credit" }).click();
  await shot("2-issues");
  await p.getByRole("button", { name: "Continue" }).click();
  await p.getByRole("button", { name: "Get promoted" }).click();
  await p.getByRole("button", { name: "Continue" }).click();
  await p.getByText("Situation 1").waitFor();
  await shot("3-scenario");
  for (let i = 1; i <= 3; i++) { await p.getByText(`Situation ${i}`).waitFor(); await p.locator("main ul button").nth(i === 2 ? 1 : 0).click(); }
  await shot("4-reveal", true);
  await p.getByRole("button", { name: "Start lesson 1" }).click(); await p.waitForURL(/lesson/);
  await shot("5-lesson");
  await p.evaluate(() => {
    const now = Date.now(), done = { step: 0, steps: 0, answers: {}, done: true, completedAt: now, quizRight: 3, quizTotal: 3 };
    localStorage.setItem("bp_lessons", JSON.stringify({ "IN-L2-2.7": done, "IN-L1-1.6": done, "IN-L2-2.2": done, "IN-L0-0.6": done, "IN-L0-0.3": done }));
    localStorage.setItem("bp_challenges", JSON.stringify({ "IN-L2-2.7": { committedAt: now, outcome: "done", outcomeAt: now }, "IN-L1-1.6": { committedAt: now } }));
    const d = Math.floor(now / 864e5);
    localStorage.setItem("bp_drills", JSON.stringify([{ packId: "IN-L1-1.6", from: d - 1 }]));
    localStorage.setItem("bp_activity", JSON.stringify({ [d - 5]: 420, [d - 3]: 900, [d - 1]: 600, [d]: 300 }));
  });
  for (const t of ["today", "path", "me", "practice", "reference"]) { await p.goto(`${base}/${t}`); await shot(`6-${t}`, true); }
  await p.goto(`${base}/session/coffee`); await shot("7-coffee");
  await p.goto(`${base}/session/drive`); await shot("7-drive");
}));
await b.close();
