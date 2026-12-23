#!/usr/bin/env node
/**
 * clip.cjs: a short vertical clip of a film to share, 720x1280, made from the player itself, frame by frame.
 *   node tools/watch/clip.cjs <url of a served build> <out dir> <film id>...
 * It keeps the opening up to what each side heard, then the closing line, then our name. Needs ffmpeg and Playwright's Chromium.
 */
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const [url, out, ...ids] = process.argv.slice(2);
const FPS = Number(process.env.FPS ?? 24), END = 3.4;

async function clip(id) {
  const film = JSON.parse(fs.readFileSync(`public/watch/film/${id}.json`, "utf8")), B = film.beats;
  let i = B.findIndex((b) => b.g?.k === "split");
  if (film.ask && i >= 0 && B[i].s + B[i].d > film.ask.s) i = -1; // the question would stop the picture
  if (i < 0) i = B.findLastIndex((b) => b.s + b.d < 36); // no "what each side heard": the first half minute
  while (B[i + 1]?.g?.k === "split" && B[i + 1].s + B[i + 1].d < 40) i++;
  const cut = B[i].s + B[i].d + 0.25, law = B.at(-1);
  const parts = [[0, cut], [law.s - 0.15, Math.min(film.dur, law.s + law.d + 0.7)]];
  const secs = parts.reduce((n, [a, b]) => n + b - a, 0) + END;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); // one each: a page that is not in front is slowed down
  const page = await browser.newPage({ viewport: { width: 405, height: 720 }, deviceScaleFactor: 16 / 9 });
  await page.addInitScript(() => {
    localStorage.setItem("bp_skip", "1");
    window.__t = 0;
    Object.defineProperty(HTMLMediaElement.prototype, "currentTime", { get: () => window.__t, set() {} });
    HTMLMediaElement.prototype.play = () => Promise.resolve();
  });
  const cdp = await page.context().newCDPSession(page);
  await page.goto(`${url}/watch/?film=${id}`, { waitUntil: "load" });
  await page.waitForSelector(B[0].c ? "canvas[data-ready]" : "[role=dialog] img", { state: "attached" });
  await page.addStyleTag({ content: `
    [role=dialog] > header, [role=dialog] > footer { display: none !important }
    [role=dialog] > .pointer-events-none { top: 56px !important; bottom: 84px !important }
    #end { position: fixed; inset: 0; z-index: 99; display: none; flex-direction: column; justify-content: center; gap: 14px; padding: 28px; background: #0B0D10; color: #fff; font-family: var(--font-display, sans-serif) }
    #tag { position: fixed; left: 20px; bottom: 26px; z-index: 98; font: 700 17px var(--font-display, sans-serif); color: #fff; opacity: .9 }` });
  await page.evaluate(async ([title, mark, address]) => {
    const card = document.createElement("div"); card.id = "end"; card.className = "font-display";
    const logo = new Image(84, 84); logo.src = mark; await logo.decode(); card.append(logo);
    for (const [t, c] of [["Uprooters Club", "font-size:52px;font-weight:700;line-height:1;text-transform:uppercase;color:#D4FF3A"], [title, "font-size:25px;font-weight:700;line-height:1.15"], ["Continue learning more at", "font-size:20px;margin-top:14px"], [address, "font-size:32px;font-weight:700;line-height:1;margin-top:-8px;color:#D4FF3A"], ["Voices and pictures made with AI", "font-size:13px;opacity:.55;margin-top:18px"]]) {
      const p = document.createElement("p"); p.textContent = t; p.style.cssText = c; card.append(p);
    }
    const tag = document.createElement("div"); tag.id = "tag"; tag.className = "font-display"; tag.textContent = "UPROOTERS CLUB";
    document.body.append(card, tag);
    await Promise.all([...document.querySelectorAll("[role=dialog] img")].map((x) => x.decode().catch(() => {}))); await document.fonts.ready;
    // Animations run on the film's clock, not the wall's.
    const born = new Map();
    window.__at = async (t, clock) => {
      window.__t = t;
      const raf = () => new Promise(requestAnimationFrame); await raf(); await raf();
      for (const a of document.getAnimations()) { if (!born.has(a)) { born.set(a, clock); a.pause(); } }
      for (const [a, s] of born) try { a.currentTime = Math.max(0, clock - s) * 1000; } catch {}
    };
  }, [film.title, `data:image/svg+xml;base64,${fs.readFileSync("public/brand/mark.svg").toString("base64")}`, "uprootersclub.com"]);

  const t0 = Date.now();
  const f = (a, b, n) => `[0:a]atrim=${a}:${b},asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st=${b - a - 0.25}:d=0.25[a${n}]`;
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-i", `public/watch/${id}.mp3`, "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-",
    "-filter_complex", `${f(...parts[0], 0)};${f(...parts[1], 1)};[a0][a1]concat=n=2:v=0:a=1,apad=pad_dur=${END}[a]`, "-map", "1:v", "-map", "[a]", "-t", secs.toFixed(3),
    "-vf", "scale=720:1280", "-c:v", "libx264", "-preset", "medium", "-crf", "27", "-pix_fmt", "yuv420p", "-threads", "1", "-c:a", "aac", "-b:a", "80k", "-movflags", "+faststart", `${out}/${id}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
  process.once("exit", () => ff.kill("SIGKILL"));
  const done = new Promise((ok, no) => ff.on("close", (c) => (c ? no(new Error(`${id}: ffmpeg ${c}`)) : ok())));
  for (let n = 0; n < Math.floor(secs * FPS); n++) {
    if (process.env.TIME && n % 40 === 0) console.log(id, n, Date.now() - t0);
    const c = n / FPS, first = parts[0][1] - parts[0][0], both = first + parts[1][1] - parts[1][0];
    if (c >= both) await page.evaluate(() => { document.getElementById("end").style.display = "flex"; });
    await page.evaluate(([t, k]) => window.__at(t, k), [c < first ? c : Math.min(parts[1][1], parts[1][0] + c - first), c]);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 92, optimizeForSpeed: true, clip: { x: 0, y: 0, width: 405, height: 720, scale: 16 / 9 } });
    const shot = Buffer.from(data, "base64");
    if (!ff.stdin.write(shot)) await new Promise((ok) => ff.stdin.once("drain", ok));
  }
  ff.stdin.end(); await done; await browser.close();
  console.log(`${id}: ${secs.toFixed(1)} s, ${(fs.statSync(`${out}/${id}.mp4`).size / 1e6).toFixed(2)} MB`);
}

process.on("SIGTERM", () => process.exit(1));
process.setMaxListeners(0);

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const todo = [...ids];
  const work = async () => { for (let id; (id = todo.shift()); ) await clip(id).catch((e) => { console.log("FAILED", id, e.message); process.exitCode = 1; }); };
  await Promise.all([work(), work(), work(), work()]);
  process.exit(); // a clip that failed leaves its browser open
})();
