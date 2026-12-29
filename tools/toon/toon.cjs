#!/usr/bin/env node
/** toon.cjs: a cartoon (tools/toon/<id>.js) to a vertical film. node tools/toon/toon.cjs <id> <out dir>   STILLS=1,5,9 writes pictures of those seconds instead. */
const { chromium } = require("playwright"), { spawn, execFileSync } = require("node:child_process"), fs = require("node:fs"), path = require("node:path");
const [id, out] = process.argv.slice(2), FPS = 24, here = __dirname;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  p.on("pageerror", (e) => { console.log(e.message); process.exitCode = 1; });
  const font = fs.readdirSync(path.join(here, "../../out/_next/static/media")).filter((f) => f.endsWith(".woff2"));
  const css = fs.readdirSync(path.join(here, "../../out/_next/static"), { recursive: true }).filter((f) => f.endsWith(".css")).map((f) => fs.readFileSync(path.join(here, "../../out/_next/static", f), "utf8")).join("");
  const faces = (css.match(/@font-face\{[^}]*Barlow[^}]*\}/g) ?? []).filter((f) => !/fallback|local\(/i.test(f)).map((f) => f.replace(/url\([^)]*\/([^/)]+)\)/g, (_, n) => (font.includes(n) ? `url(data:font/woff2;base64,${fs.readFileSync(path.join(here, "../../out/_next/static/media", n)).toString("base64")})` : "url()"))).join("\n");
  await p.setContent(`<style>${faces} body{margin:0}</style><canvas width=720 height=1280></canvas>`);
  const dir = path.join(here, "../../docs/private/toons/voice"), sec = Object.fromEntries(fs.readdirSync(dir).filter((f) => f.startsWith(`${id}-`)).map((f) => [f.slice(id.length + 1, -4), +(+execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(dir, f)])).toFixed(2)]));
  await p.addScriptTag({ content: `const SEC = ${JSON.stringify(sec)};` });
  for (const f of ["draw.js", `${id}.js`]) await p.addScriptTag({ content: fs.readFileSync(path.join(here, f), "utf8") });
  await p.evaluate(async () => { await document.fonts.load('700 60px "Barlow Condensed"').catch(() => {}); g = document.querySelector("canvas").getContext("2d"); });
  const shot = (t) => p.evaluate((x) => { frame(x); return document.querySelector("canvas").toDataURL("image/jpeg", 0.93).slice(23); }, t).then((s) => Buffer.from(s, "base64"));
  // Short, and quick to the joke. The ones already in the app were made before this rule.
  if (!fs.existsSync(path.join(here, `../../public/watch/clip/toon-${id}.mp4`))) {
    const [len, laugh, punch] = await p.evaluate(() => [LEN, typeof LAUGH === "undefined" ? null : LAUGH, typeof PUNCH === "undefined" ? null : PUNCH]);
    const bad = [len > 35 && `${len.toFixed(1)} s long, 35 at most`, laugh === null ? "no `laugh` marked" : laugh > 5 && `first laugh at ${laugh.toFixed(1)} s, by 5`, punch === null ? "no `punch` marked" : punch > 20 && `punch line at ${punch.toFixed(1)} s, by 20`].filter(Boolean);
    if (bad.length) { console.log(`${id}: ${bad.join("; ")}`); if (!process.env.STILLS) { await b.close(); process.exit(1); } }
  }
  if (process.env.STILLS) { for (const t of process.env.STILLS.split(",")) fs.writeFileSync(`${out}/${id}-${t.padStart(5, "0")}.jpg`, await shot(+t)); return b.close(); }
  const { LEN, TRACK } = await p.evaluate(() => ({ LEN, TRACK }));
  fs.writeFileSync(`${out}/${id}.track.json`, JSON.stringify(TRACK)); execFileSync("python3", [path.join(here, "toon.py"), `${out}/${id}.track.json`, String(LEN), `${out}/${id}.wav`]);
  if (process.env.SOUND) return b.close(); // only the sound: <out>/<id>.wav
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-", "-i", `${out}/${id}.wav`, "-af", "loudnorm=I=-16:TP=-1.5,alimiter=limit=.68:level=0", "-ar", "44100", "-c:v", "libx264", "-crf", "22", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-shortest", "-movflags", "+faststart", `${out}/${id}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
  for (let n = 0; n < LEN * FPS; n++) if (!ff.stdin.write(await shot(n / FPS))) await new Promise((ok) => ff.stdin.once("drain", ok));
  ff.stdin.end(); await new Promise((ok) => ff.on("close", ok)); await b.close(); fs.rmSync(`${out}/${id}.wav`); fs.rmSync(`${out}/${id}.track.json`); console.log(`${out}/${id}.mp4`, (fs.statSync(`${out}/${id}.mp4`).size / 1e6).toFixed(1), "MB");
})();
