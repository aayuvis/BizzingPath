#!/usr/bin/env node
/**
 * logo.cjs: the Uprooters Club mark, drawn in code: a U pulled up by its roots, with a new leaf on it.
 *   node tools/art/logo.cjs      writes public/brand/ (mark.svg, icons) and app/{icon,apple-icon}.png, favicon.ico
 * Needs Playwright's Chromium. No image model.
 */
const { chromium } = require("playwright");
const { writeFileSync } = require("node:fs");
const LIME = "#D4FF3A", WHITE = "#F6F7F8", NIGHT = "#0B0D10";
const art = `<g fill="none" stroke-linejoin="round"><path d="M146 118V228a102 102 0 0 0 204 0V172" stroke="${WHITE}" stroke-width="76"/>
<path d="M248 372V452M182 354C176 398 146 420 104 424M314 354C320 398 350 420 392 424" stroke="${LIME}" stroke-width="34" stroke-linecap="round"/></g>
<path transform="translate(314 174) scale(1.24)" fill="${LIME}" d="M0 0C-6 -62 34 -112 118 -116C122 -36 76 6 0 0Z"/>`;
const svg = (radius, scale = 0.88) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="${NIGHT}"/><g transform="translate(256 256) scale(${scale}) translate(-280 -249)">${art}</g></svg>`;

(async () => {
  // inside the app it stands on the page itself: no tile, cut close
  writeFileSync("public/brand/mark.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="70 14 430 470">${art}</svg>\n`);
  const browser = await chromium.launch();
  const ico = [];
  for (const [path, size, source] of [
    ["public/brand/icon-192.png", 192, svg(0)], ["public/brand/icon-512.png", 512, svg(0)], ["public/brand/icon-maskable-512.png", 512, svg(0, 0.66)],
    ["app/icon.png", 512, svg(112)], ["app/apple-icon.png", 180, svg(0)],
    [16, 16, svg(90, 1.08)], [32, 32, svg(90, 1)], [48, 48, svg(90, 0.96)],
  ]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<body style="margin:0">${source.replace("<svg ", `<svg width="${size}" height="${size}" style="display:block" `)}`);
    const png = await page.screenshot({ omitBackground: true });
    if (typeof path === "string") writeFileSync(path, png); else ico.push([size, png]);
  }
  // favicon.ico: three PNGs behind a small directory
  const head = Buffer.alloc(6 + 16 * ico.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(ico.length, 4);
  let at = head.length;
  ico.forEach(([size, png], i) => {
    const o = 6 + 16 * i;
    head[o] = size; head[o + 1] = size; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(png.length, o + 8); head.writeUInt32LE(at, o + 12);
    at += png.length;
  });
  writeFileSync("app/favicon.ico", Buffer.concat([head, ...ico.map(([, png]) => png)]));
  await browser.close();
})();
