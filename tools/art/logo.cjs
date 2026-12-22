#!/usr/bin/env node
/**
 * logo.cjs: the Uprooters Club mark, drawn in code: a U that rises up and out of a circle.
 *   node tools/art/logo.cjs      writes public/brand/ (mark.svg, icons) and app/{icon,apple-icon}.png, favicon.ico
 * Needs Playwright's Chromium.
 */
const { chromium } = require("playwright");
const { writeFileSync } = require("node:fs");
const LIME = "#D4FF3A", WHITE = "#F6F7F8", NIGHT = "#0B0D10";
const art = `<path fill="${WHITE}" d="M360.0 125.2H360.0V171.8A162.0 162.0 0 1 1 222.0 137.6V98.9A200.0 200.0 0 1 0 360.0 125.2Z"/><path fill="${LIME}" d="M144.0 208.7A142.0 142.0 0 0 1 204.0 163.9V346.0L218.0 360.0H266.0L280.0 346.0V94.0H242.0L310.0 10.0L378.0 94.0H340.0V370.0L290.0 420.0H194.0L144.0 370.0Z"/>`;
const svg = (radius, scale = 0.78) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="${NIGHT}"/><g transform="translate(256 256) scale(${scale}) translate(-256 -253)">${art}</g></svg>`;

(async () => {
  // inside the app it stands on the page itself: no tile, cut close
  writeFileSync("public/brand/mark.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 6 492 494">${art}</svg>\n`);
  const browser = await chromium.launch();
  const ico = [];
  for (const [path, size, source] of [
    ["public/brand/icon-192.png", 192, svg(0)], ["public/brand/icon-512.png", 512, svg(0)], ["public/brand/icon-maskable-512.png", 512, svg(0, 0.6)],
    ["app/icon.png", 512, svg(112)], ["app/apple-icon.png", 180, svg(0)],
    [16, 16, svg(90, 0.98)], [32, 32, svg(90, 0.92)], [48, 48, svg(90, 0.88)],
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
