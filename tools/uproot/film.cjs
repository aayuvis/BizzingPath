#!/usr/bin/env node
/** film.cjs: an uprooter's story (tools/uproot/<id>.js) to a vertical film of cut paper.   node tools/uproot/film.cjs <id> <out dir>   STILLS=1,5,9 writes those seconds instead.
 *  Voices and cut-outs live in docs/private/uprooters (not in the repo). Needs a built app in out/ for the font. */
const { chromium } = require("playwright"), { spawn, execFileSync } = require("node:child_process"), fs = require("node:fs"), path = require("node:path");
const [id, out] = process.argv.slice(2), FPS = 24, root = path.join(__dirname, "../.."), priv = path.join(root, "docs/private/uprooters"), media = path.join(root, "out/_next/static/media");
const secs = Object.fromEntries(fs.readdirSync(`${priv}/voice`).filter((f) => f.startsWith(`${id}-`)).map((f) => [f.slice(id.length + 1, -4), +(+execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `${priv}/voice/${f}`])).toFixed(2)]));
const css = fs.readdirSync(path.join(root, "out/_next/static"), { recursive: true }).filter((f) => f.endsWith(".css")).map((f) => fs.readFileSync(path.join(root, "out/_next/static", f), "utf8")).join("");
const faces = (css.match(/@font-face\{[^}]*Barlow[^}]*\}/g) ?? []).filter((f) => !/fallback|local\(/i.test(f)).map((f) => f.replace(/url\([^)]*\/([^/)]+)\)/g, (_, n) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(media, n)).toString("base64")})`)).join("\n");
const src = `const SEC=${JSON.stringify(secs)}; function lay(L,tail){const AT={},NEXT={};let t=0,p;for(const[i,b,a]of L){t+=b;AT[i]=t;if(p)NEXT[p]=t;p=i;t+=SEC[i]+a;}NEXT[p]=t;return{AT,NEXT,END:t,LEN:t+tail};}\n` + ["paper.js", `${id}.js`].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n");
const need = [...new Set([...fs.readFileSync(path.join(__dirname, `${id}.js`), "utf8").matchAll(/pic\("([\w-]+)"/g)].map((m) => m[1]))], pics = Object.fromEntries(need.map((n) => [n, `data:image/webp;base64,${fs.readFileSync(`${priv}/cut/${n}.webp`).toString("base64")}`]));
async function stage(b) {
  const p = await b.newPage({ viewport: { width: 720, height: 1280 } }); p.on("pageerror", (e) => { console.log(e.message); process.exitCode = 1; });
  await p.setContent(`<style>${faces} body{margin:0}</style><canvas width=720 height=1280></canvas>`); await p.addScriptTag({ content: src });
  await p.evaluate(async (P) => { await Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 60px "Barlow Condensed"`).catch(() => {}))); g = document.querySelector("canvas").getContext("2d"); grain(); for (const n in P) { const i = new Image(); i.src = P[n]; await i.decode(); IMG[n] = i; } }, pics);
  return { p, shot: (t) => p.evaluate((x) => { T = Math.floor(x * 12) / 12; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; scene(T); finish(); return document.querySelector("canvas").toDataURL("image/jpeg", .93).slice(23); }, t).then((s) => Buffer.from(s, "base64")) };
}
(async () => {
  const b = await chromium.launch(), one = await stage(b), { LEN: len, AT: at, FX: fx } = await one.p.evaluate(() => ({ LEN, AT, FX }));
  if (process.env.STILLS) { if (process.env.STILLS === "all") process.env.STILLS = Object.keys(at).map((k) => (at[k] + secs[k] * .93).toFixed(2)).concat((len - 1).toFixed(2)).join(","); console.log(len.toFixed(1), JSON.stringify(at)); for (const t of process.env.STILLS.split(",")) fs.writeFileSync(`${out}/${id}-${t.padStart(5, "0")}.jpg`, await one.shot(+t)); return b.close(); }
  fs.writeFileSync(`${out}/${id}.track.json`, JSON.stringify({ voices: Object.keys(at).map((k) => [`${id}-${k}`, at[k], secs[k]]), s: fx }));
  execFileSync("python3", [path.join(root, "tools/toon/toon.py"), `${out}/${id}.track.json`, String(len), `${out}/${id}.wav`], { env: { ...process.env, TOON_VOICE: `${priv}/voice`, TOON_SHELF: "uprooters", TOON_BAND: "26" }, stdio: "inherit" });
  // Twelve drawings a second, each held for two: drawn four pages at a time.
  const N = Math.ceil(len * 12), pages = [one, ...await Promise.all([1, 2, 3].map(() => stage(b)))], done = [], ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", "12", "-i", "-", "-i", `${out}/${id}.wav`, "-af", "loudnorm=I=-16:TP=-1.5,alimiter=limit=.68:level=0", "-ar", "44100", "-r", String(FPS), "-c:v", "libx264", "-crf", "25", "-tune", "animation", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-shortest", "-movflags", "+faststart", `${out}/${id}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
  for (let n = 0; n < N; n += 4) for (const f of await Promise.all(pages.map((q, i) => q.shot(Math.min(n + i, N - 1) / 12 + .001)))) if (done.push(0) <= N && !ff.stdin.write(f)) await new Promise((ok) => ff.stdin.once("drain", ok));
  ff.stdin.end(); await new Promise((ok) => ff.on("close", ok)); await b.close(); fs.rmSync(`${out}/${id}.wav`); fs.rmSync(`${out}/${id}.track.json`); console.log(`${out}/${id}.mp4`, len.toFixed(1), "s", (fs.statSync(`${out}/${id}.mp4`).size / 1e6).toFixed(1), "MB");
})();
