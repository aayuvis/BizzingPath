/* "Sometime": he said we should grab lunch. He meant hello. */
const LEN = 68;
/** The film's second against the scene's: a scene waits where a line needs longer. */
const WARP = [[0, 0], [.9, .9], [4.8, 2.7], [33.4, 31.3], [34.1, 31.4], [35.9, 32.2], [44.9, 41.2], [46.3, 41.6], [51.7, 47], [54.5, 48.5], [56, 50], [58.45, 51.05], [60.3, 52.9], [62.1, 53.5], [76.6, 68]];
const along = (x, i, o) => { let k = 1; while (k < WARP.length - 1 && WARP[k][i] < x) k++; const a = WARP[k - 1], b = WARP[k]; return a[o] + ((x - a[i]) / (b[i] - a[i])) * (b[o] - a[o]); };
const film = (x) => along(x, 1, 0);
/** Who speaks, when in the scene, how long, and the recording; the narrator's words are written on the picture. s: effects. */
const LINES = [["brad", 4.3, 2.78, "b1"], ["arjun", 8.3, 1.9, "a1"], ["brad", 10.4, 1.27, "b2"], ["arjun", 13.1, 2.4, "a2"], ["brad", 28.2, 3.74, "b3"], ["dana", 34.3, 2.98, "d1"], ["dana", 37.6, .96, "d2"], ["brad", 48.6, 3.7, "b5"],
  ["narrator", .5, 3.36, "n1", "Week two in America. This is Arjun."], ["narrator", 16, 1.7, "n2", "So Arjun waited."], ["narrator", 19.1, 2.09, "n3", "He turned down two other lunches."], ["narrator", 21.7, 4.34, "n4", "In October, the beard got its own parking spot."],
  ["narrator", 40.7, 3.26, "n5", "So he did something brave. He picked a day."], ["brad", 43.5, .94, "b4"], ["narrator", 45.6, 3.94, "n6", "And just like that, there was lunch."], ["brad", 52.7, 2.02, "b6"], ["narrator", 53.9, 3.9, "n7"]];
const TRACK = {
  voices: LINES.map(([, at, d, clip]) => [`sometime-${clip}`, film(at), d]),
  s: [["pop", .3], ["steps", 2.9, 1.3], ["ding", 7.4], ["flap", 9.3], ["steps", 11.7, 1.2], ["tick", 18, 8], ["wind", 21, 4], ["bell", 27.3], ["thud", 31.6], ["steps", 32.6, 1.2], ["swoosh", 42.6], ["ping", 43.3], ["yay", 44.6], ["record", 51.1], ["swoosh", 52.1], ["ping", 52.6], ["boom", 53.7]].map(([k, at, d]) => [k, film(at), d ?? 0]),
};
function frame(t) {
  R = t; T = t = along(t, 0, 1); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 720, 1280);
  (t < 2.7 ? title : t < 15.6 ? hall : t < 32.2 ? waiting : t < 40.6 ? advice : t < 45.4 ? phone : t < 53.6 ? lunch : end)();
  for (const [, at, d, , text] of LINES) if (text && R > film(at) - .05 && R < film(at) + d + .25) caption(text);
}
function title() {
  g.fillStyle = LIME; g.fillRect(0, 0, 720, 1280);
  g.save(); g.translate(360, 1640 - 380 * back(t01(.2, .9))); person("arjun", 0, 0, 1.9, { mood: "stars", la: [-70, -110], ra: [70, -110], look: 0 }); g.restore();
  g.save(); g.translate(360, 300); const k = back(t01(.45, .8)); g.scale(k, k); g.rotate(-.05); words("SOMETIME", 0, 40, 190); g.restore();
}
const t01 = span;
function hall() {
  const t = T;
  room("#BFE3E0", "#E8D9BE", 940);
  box(70, 330, 190, 250, "#fff", 9, 8); words("SYNERGY", 165, 445, 46); line([[100, 480], [150, 520], [180, 500], [230, 545]], 8, "#FF6F52"); // a chart going down
  box(520, 470, 230, 470, "#8FB7B4", 9, 6); blob(560, 710, 9, 9, LIME, 6);
  const out = t > 11.2 ? (t - 11.2) * 270 : 0, bx = 800 - 300 * ease(span(2.8, 4.1)) - 0 + out, by = 1010;
  const ask = t > 8 && t < 13;
  person("arjun", 205, 1030, 1.12, { mood: t > 12.9 ? "dead" : t > 6.4 ? "stars" : "ok", talk: on(1) || on(3), ra: ask ? [40, -30] : undefined, la: ask ? [-8, 30] : undefined, look: t > 12.6 ? 0 : .5,
    hold: ask ? () => { const k = back(span(9.2, 9.6)); g.save(); g.translate(-20, -30); g.scale(.3 + .9 * k, .3 + .9 * k); box(-70, -90, 150, 160, "#fff", 7, 8); g.fillStyle = "#FF6F52"; g.fillRect(-66, -86, 142, 32); for (let i = 0; i < 12; i++) box(-56 + (i % 4) * 33, -42 + Math.floor(i / 4) * 34, 24, 24, i === 6 ? LIME : "#E8ECEF", 0, 4); g.restore(); } : undefined });
  person("brad", bx, by, 1.2, { dir: t > 11.2 ? 1 : -1, walk: t < 4.1 || t > 11.2, mood: "grin", talk: on(0) || on(2), ra: [36, 26], la: t > 4.3 && t < 7 ? [-60, 6] : undefined, hold: mug });
  bubble("We should grab lunch sometime!", 430, 375, 4.3, 7.6, { tx: 480, ty: 560 });
  bubble("Yes! When?", 240, 455, 8.3, 10.2, { tx: 205, ty: 596 });
  bubble("Totally!", 500, 425, 10.4, 12.2, { tx: 510, ty: 556 });
  bubble("Totally is not a day.", 330, 440, 13.1, 15.5, { tx: 215, ty: 596 });
}
const on = (i) => { const s = film(LINES[i][1]); return R > s && R < s + LINES[i][2]; };
function table(x, y, w) { box(x - w / 2, y, w, 34, "#C98B52", 9, 10); line([[x, y + 34], [x, y + 220]], 14); line([[x - 60, y + 224], [x, y + 214], [x + 60, y + 224]], 10); }
function waiting() {
  const u = span(17, 26.2), month = ["TUESDAY", "THURSDAY", "NEXT TUESDAY", "OCTOBER", "DECEMBER", "STILL HERE"][[.17, .33, .5, .9, .97].filter((x) => u >= x).length];
  const sky = u < .45 ? "#A9DAF5" : u < .9 ? "#F3C68B" : "#C5CEDB";
  room("#F2C9A5", "#A96F47", 960);
  box(330, 250, 330, 400, sky, 11, 10);
  g.save(); g.beginPath(); g.rect(336, 256, 318, 388); g.clip();
  if (u < .45) blob(560 - u * 300, 350, 38, 38, "#FFE066", 7);
  for (let i = 0; i < 16; i++) { const f = ((i * .137 + T * (.13 + (i % 4) * .03)) % 1), x = 336 + ((i * 67) % 318) + Math.sin(T * 2 + i) * 16, y = 256 + f * 400; if (u > .9) blob(x, y, 8, 8, "#fff", 0); else if (u > .45) line([[x, y], [x + 12, y + 8]], 9, i % 2 ? "#D9532E" : "#B8772A"); }
  if (T > 27.2) { const x = 720 - 210 * ease(span(27.2, 28.1)); person("brad", x, 870, 1.02, { dir: -1, mood: "grin", talk: on(4), walk: T < 28.1, la: [-50, -60 + Math.sin(T * 14) * 16] }); }
  g.restore(); box(330, 250, 330, 400, null, 11, 10);
  const b = Math.min(1, Math.max(0, (u - .18) * 1.35)), drop = T > 31.4;
  person("arjun", 185, 1080, 1.15, { sit: true, beard: drop ? 0 : b, mood: drop ? "wide" : u > .8 ? "dead" : u > .35 ? "sad" : "ok", la: [40, 52], ra: [54, 44], look: T > 27.3 ? .9 : .4 });
  table(330, 900, 330);
  if (drop) { const f = ease(span(31.4, 31.65)); g.save(); g.translate(300, 700 + 176 * f); g.scale(1, .55); line([[-60, -30], [-50, 40], [0, 80], [50, 40], [60, -30], [0, -10]], 7, INK, "#8E8A86"); g.restore(); }
  box(400, 842, 34, 58, "#DFF1F7", 6, 6);
  if (u > .55) { g.globalAlpha = Math.min(1, (u - .55) * 5); for (let i = 0; i < 4; i++) line([[434, 846 + i * 14], [462 + i * 4, 872 + i * 6], [486, 900]], 2.5, "#fff"); g.globalAlpha = 1; const sy = 870 + Math.sin(T * 2) * 16; line([[474, 780], [474, sy]], 2.5, "#fff"); blob(474, sy, 11, 11, INK, 0); }
  if (T > 16 && T < 27) { g.save(); g.translate(200, 215); g.rotate(-.04); const k = back(Math.min(...[0, .17, .33, .5, .9, .97].filter((x) => u >= x).map((x) => u - x)) * 30 + .2); g.scale(k, k); box(-170, -62, 340, 104, LIME, 9, 14); words(month, 0, 18, month.length > 9 ? 58 : 74); g.restore(); }
  bubble("Arjun! We should REALLY grab lunch sometime!", 350, 150, 28.2, 31.3, { tx: 500, ty: 420, max: 560 });
}
function advice() {
  room("#D9CFF2", "#B9A9DD", 960);
  person("arjun", 215, 1050, 1.15, { mood: T > 39.2 ? "wide" : "sad", look: .8 });
  const x = 860 - 350 * ease(span(32.6, 33.9));
  person("dana", x, 1050, 1.2, { dir: -1, walk: T < 33.9, mood: "ok", talk: on(5) || on(6), ra: [38, 30], hold: () => mug("#FF6F52"), la: T > 37.4 ? [-70, 10] : undefined });
  bubble("“Sometime” is how Brad says hello.", 370, 360, 34.3, 37.3, { tx: 505, ty: 548, max: 560 });
  bubble("Send him a day.", 390, 400, 37.6, 40.4, { tx: 505, ty: 548, fill: LIME, size: 76 });
}
function phone() {
  g.fillStyle = "#FFB3A1"; g.fillRect(0, 0, 720, 1280);
  g.save(); g.translate(360, 640 + 700 * (1 - back(span(40.6, 41.1)))); g.rotate(-.04 + (T > 43.5 && T < 43.9 ? Math.sin(T * 90) * .02 : 0));
  box(-235, -430, 470, 860, INK, 9, 60); box(-205, -390, 410, 780, "#fff", 0, 40);
  words("LUNCH", 0, -270, 108); words("Thursday, 12:00", 0, -195, 60); words("with Brad", 0, -130, 48, "#6B7280");
  const sent = T > 42.5; box(-160, -70, 320, 110, sent ? "#D9DDE2" : LIME, 9, 30); words(sent ? "SENT" : "SEND", 0, 8, 74);
  if (!sent && T > 41.6) { const p = ease(span(41.6, 42.4)); line([[150 - 90 * p, 300 - 230 * p], [170 - 90 * p, 360 - 230 * p], [215 - 90 * p, 430 - 230 * p]], 58); line([[150 - 90 * p, 300 - 230 * p], [170 - 90 * p, 360 - 230 * p], [215 - 90 * p, 430 - 230 * p]], 42, "#C68B59"); }
  if (T > 43.4) { const k = back(span(43.4, 43.7)); g.scale(k, k); box(-180, 110, 360, 190, LIME, 9, 30); words("Brad: LOVE IT!", 0, 190, 62); words("accepted in 0.9 seconds", 0, 250, 36); }
  g.restore();
}
function lunch() {
  room("#FFE3A3", "#D98C4A", 960);
  for (let i = 0; i < 6; i++) { line([[i * 140 - 20, 0], [i * 140 - 20, 120 + (i % 2) * 50]], 5); blob(i * 140 - 20, 145 + (i % 2) * 50, 24, 28, "#FFF3C4"); }
  const freeze = T > 51.1;
  person("arjun", 150, 1080, 1.12, { sit: true, mood: freeze ? (T > 52.9 ? "joy" : "wide") : "joy", twitch: freeze, la: [40, 46], ra: T > 51.8 && T < 53.6 ? [70, -6] : [60, 40], hold: T > 51.8 ? () => { box(-20, -46, 44, 76, INK, 5, 9); box(-14, -38, 32, 60, T > 52.7 ? LIME : "#fff", 0, 5); } : undefined, look: .7 });
  person("brad", 575, 1080, 1.16, { dir: -1, sit: true, mood: "grin", talk: on(7), la: [40, 46], ra: [50, 30], look: .6 });
  table(362, 900, 380); blob(290, 886, 56, 16, "#fff", 7); blob(290, 872, 34, 20, "#7DBE5A", 6); blob(435, 886, 56, 16, "#fff", 7); blob(435, 868, 40, 22, "#C96F3B", 6);
  bubble("This was great! We should do it again sometime!", 370, 400, 48.6, 51.1, { tx: 560, ty: 590, max: 520 });
  if (T > 52.7) bubble("I LOVE IT!", 270, 520, 52.7, 53.7, { tx: 250, ty: 700, fill: LIME, size: 58 });
  if (T > 45.8 && T < 48.2) { const k = back(span(45.8, 46.1)); g.save(); g.translate(360, 330); g.rotate(-.05); g.scale(k, k); box(-170, -62, 340, 104, LIME, 9, 14); words("THURSDAY", 0, 20, 78); g.restore(); }
}
function end() {
  g.fillStyle = INK; g.fillRect(0, 0, 720, 1280);
  const a = back(span(53.7, 54.1)), b = back(span(54.8, 55.2));
  g.save(); g.translate(56, 430); g.scale(a, a); words("“Sometime” is a wave.", 0, 0, 96, "#fff", "left", 700, 600); g.restore();
  g.save(); g.translate(56, 700); g.scale(b, b); words("A date is a plan.", 0, 0, 116, LIME, "left", 700, 600); g.restore();
  if (T > 55.8) words("UPROOTERS CLUB", 56, 1130, 54, "#fff", "left");
  blob(590, 1130, 130, 130, "#FFE3A3", 0);
  person("arjun", 590, 1290 - 60 * ease(span(55.6, 56)), .8, { mood: "joy", ra: [40, -90 + Math.sin(T * 12) * 20], dir: -1 });
}
