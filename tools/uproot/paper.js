/* paper.js: a stage of cut paper. Every frame is a function of time; it moves twelve times a second, like paper moved by hand. */
const INK = "#15171C", CREAM = "#F4F1E8", LIME = "#D4FF3F", GREY = "#8C8F94", TAN = "#D9B98C", W = 720, H = 1280;
let g, T = 0, IMG = {}, GRAIN;
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return 1 - (1 - x) ** 3; };
const back = (x) => { x = Math.min(1, Math.max(0, x)); return 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };
const jig = (n, k = 1) => (Math.sin(n * 91.7 + Math.floor(T * 6) * 47.3) * k); // held for two drawings
function grain() {
  GRAIN = document.createElement("canvas"); GRAIN.width = GRAIN.height = 256; const c = GRAIN.getContext("2d"), d = c.createImageData(256, 256); let s = 7;
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 256; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 20; }
  c.putImageData(d, 0, 0);
}
const shade = (b = 14, y = 8, a = .38) => { g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = b; g.shadowOffsetY = y; g.shadowOffsetX = 3; }, flat = () => { g.shadowColor = "transparent"; g.shadowBlur = g.shadowOffsetY = g.shadowOffsetX = 0; };
const ground = (col) => { g.fillStyle = col; g.fillRect(0, 0, W, H); };
/** A picture. x: its middle. y: its foot. h: its height. inn/out: when it arrives and leaves; from: where it comes from ("up", "down", "left", "right"). */
function pic(n, x, y, h, { inn = -9, out = 1e9, from = "down", to = from, tilt = 0, flip, wob = .006, dx = 0, dy = 0, foot = 1 } = {}) {
  if (T < inn || T > out + .5) return;
  const im = IMG[n], w = (h * im.width) / im.height, k = 1 - back((T - inn) / .55), q = T > out ? ease((T - out) / .45) ** 2 : 0;
  const far = { up: [0, -1400], down: [0, 1300], left: [-900, 0], right: [900, 0] }, a = far[from], b = far[to];
  g.save(); g.translate(x + dx + a[0] * k + b[0] * q, y + dy + a[1] * k + b[1] * q); g.rotate(tilt + jig(x + h, wob) + k * .12); if (flip) g.scale(-1, 1); shade(16, 9); g.drawImage(im, -w / 2, -h * foot, w, h); flat(); g.restore();
}
/** A shape cut by hand: corners not quite square. */
function sheet(x, y, w, h, col, { tilt = 0, id = x + y, sh = 1 } = {}, inside) {
  const r = (n) => Math.sin(id * 3.1 + n * 57) * 4; g.save(); g.translate(x, y); g.rotate(tilt + jig(id, .004));
  g.beginPath(); g.moveTo(-w / 2 + r(1), -h / 2 + r(2)); g.lineTo(w / 2 + r(3), -h / 2 + r(4)); g.lineTo(w / 2 + r(5), h / 2 + r(6)); g.lineTo(-w / 2 + r(7), h / 2 + r(8)); g.closePath();
  if (sh) shade(); g.fillStyle = col; g.fill(); flat(); inside?.(); g.restore();
}
const type = (size, w = 700) => { g.font = `${w} ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textBaseline = "alphabetic"; };
/** Words on a strip of paper, dropped on the table. */
function strip(t, x, y, size, { col = CREAM, ink = INK, inn = -9, out = 1e9, tilt = 0 } = {}) {
  if (T < inn || T > out) return; const k = back((T - inn) / .3); type(size); let w = g.measureText(t).width; const most = 2 * Math.min(x, W - x) - 44 - size * .55; if (w > most && t.length > 2) { size *= most / w; type(size); w = g.measureText(t).width; } // never off the table
 
  g.save(); g.translate(x, y); g.scale(1.35 - .35 * k, 1.35 - .35 * k); g.globalAlpha = Math.min(1, k * 1.5);
  sheet(0, 0, w + size * .55, size * 1.12, col, { tilt, id: x + y + t.length }, () => { type(size); g.textAlign = "center"; g.fillStyle = ink; g.fillText(t, 0, size * .35); }); g.restore();
}
/** What is being said, a strip a line, in step with the voice. `lines`: [text, hot?]. */
function say(id, lines, y = 150, size = 74) {
  const a = AT[id], d = SEC[id], all = lines.reduce((s, l) => s + l[0].length, 0); let c = 0; if (T < a - .05 || T > (NEXT[id] ?? 1e9) - .05) return;
  lines.forEach(([t, hot], i) => { const inn = a + (l0(c, all)) * d * .92; c += t.length; strip(t, 360 + (i % 2 ? 14 : -10), y + i * size * 1.2, size, { col: hot ? LIME : CREAM, inn, tilt: (i % 2 ? .012 : -.014) }); });
}
const l0 = (c, all) => c / all;
const waves = (y, col, k, amp = 16) => { g.beginPath(); g.moveTo(-60, H + 20); const s = Math.sin(T * 1.3 + k) * 22; for (let x = -80; x <= 800; x += 40) g.quadraticCurveTo(x + s, y - amp * 1.6, x + 20 + s, y), g.quadraticCurveTo(x + 30 + s, y + amp * .3, x + 40 + s, y); g.lineTo(800, H + 20); g.closePath(); shade(18, -4, .3); g.fillStyle = col; g.fill(); flat(); };
/** A page: a heading, and lines you do not need to read. `odd`: the lines to circle, and when. */
function page(x, y, s, head, col, { inn = -9, tilt = 0, from = [0, 900], bars, odd = [], dx = 0 } = {}) {
  if (T < inn) return; const k = 1 - back((T - inn) / .5);
  g.save(); g.translate(x + dx + from[0] * k, y + from[1] * k); g.scale(s, s);
  sheet(0, 0, 300, 400, col, { tilt: tilt + k * .2, id: x + head.length }, () => {
    g.fillStyle = INK; g.fillRect(-150 + 14, -186, 272, 58); type(46); g.textAlign = "center"; g.fillStyle = CREAM; g.fillText(head, 0, -141);
    bars.forEach(([a, w], i) => { g.fillStyle = "#9A9CA0"; g.fillRect(-126 + a, -98 + i * 42, w, 17); });
    odd.forEach(([i, a, w, at]) => { if (T < at) return; const q = ease((T - at) / .25); g.fillStyle = LIME; g.fillRect(-126 + a - 6, -105 + i * 42, (w + 12) * q, 31); g.fillStyle = INK; g.fillRect(-126 + a, -98 + i * 42, w * q, 17); });
  }); g.restore();
}
function finish() { g.fillStyle = g.createPattern(GRAIN, "repeat"); g.fillRect(0, 0, W, H); }
