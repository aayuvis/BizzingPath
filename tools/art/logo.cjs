#!/usr/bin/env node
/**
 * logo.cjs: the Uprooters Club mark, drawn in code: a U walking off on its own roots, with a new leaf. Painted once, then traced to these shapes.
 *   node tools/art/logo.cjs      writes public/brand/ (mark.svg, icons) and app/{icon,apple-icon}.png, favicon.ico
 * Needs Playwright's Chromium.
 */
const { chromium } = require("playwright");
const { writeFileSync } = require("node:fs");
const LIME = "#D4FF3A", WHITE = "#F6F7F8", NIGHT = "#0B0D10";
const art = `<path fill="${WHITE}" fill-rule="evenodd" d="M152.8 125.7Q152.8 120.5 158.0 120.5H190.9Q196.1 120.5 196.1 125.7V239.3A36.3 36.3 0 0 0 268.6 239.3V199.1Q268.6 193.9 273.8 193.9H306.7Q311.9 193.9 311.9 199.1V239.3A79.5 79.5 0 0 1 152.8 239.3Z"/><path fill="${LIME}" fill-rule="evenodd" d="M268.6 182.0V150.0A56.2 52.2 0 0 1 324.9 97.8H359.3V129.8A56.2 52.2 0 0 1 303.1 182.0ZM171.4 412.9C171.0 412.5 167.4 407.1 163.5 400.8C159.5 394.4 154.6 386.6 152.6 383.2C145.9 372.6 145.7 372.2 145.8 368.2C145.8 362.3 147.7 359.8 156.0 354.8C171.7 345.1 181.3 335.9 186.7 325.1C187.8 323.0 188.8 321.2 188.8 321.1C188.9 321.0 191.4 321.9 194.3 323.1C203.6 327.0 210.8 329.0 219.6 330.0C225.2 330.7 224.9 330.0 221.8 336.7C214.8 351.3 198.9 367.5 182.6 376.5C180.1 377.9 180.1 377.8 182.0 380.9C189.6 393.3 187.1 405.3 175.4 411.9C172.2 413.7 172.4 413.7 171.4 412.9ZM313.0 411.5C308.0 410.0 307.2 409.0 297.3 392.0C281.3 364.6 265.5 344.5 251.2 333.3C247.6 330.6 246.9 329.5 248.7 329.5C253.7 329.5 270.9 323.4 278.4 319.0C284.7 315.2 283.7 314.7 293.8 326.8C301.8 336.2 314.7 355.9 323.3 371.6C324.8 374.4 326.3 376.9 326.5 377.2C326.8 377.4 329.2 376.3 332.4 374.4C345.5 366.5 356.7 368.0 364.2 378.9C367.2 383.2 368.2 382.0 355.2 390.1C349.8 393.6 340.1 399.6 333.8 403.6C319.9 412.3 317.9 413.0 313.0 411.5Z"/>`;
const svg = (radius, scale = 1.17) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="${NIGHT}"/><g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${art}</g></svg>`;

(async () => {
  // inside the app it stands on the page itself: no tile, cut close
  writeFileSync("public/brand/mark.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="95 95 321 321">${art}</svg>\n`);
  const browser = await chromium.launch();
  const ico = [];
  for (const [path, size, source] of [
    ["public/brand/icon-192.png", 192, svg(0)], ["public/brand/icon-512.png", 512, svg(0)], ["public/brand/icon-maskable-512.png", 512, svg(0, 0.90)],
    ["app/icon.png", 512, svg(112)], ["app/apple-icon.png", 180, svg(0)],
    [16, 16, svg(90, 1.46)], [32, 32, svg(90, 1.37)], [48, 48, svg(90, 1.30)],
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
