/* draw.js: the cartoon cast and their props, drawn by hand in code. Every frame is a function of time; lines are redrawn eight times a second, so they live. */
const LIME = "#D4FF3F", INK = "#15171C", PAPER = "#F4F1E8";
/** T: the scene's clock. R: the film's; it runs on while a scene waits for a line to end. */
let g, T = 0, R = 0, seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const back = (x) => { x = Math.min(1, Math.max(0, x)); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };
const span = (a, b) => Math.min(1, Math.max(0, (T - a) / (b - a)));
const boil = (n) => ((Math.sin(n * 12.9898 + Math.floor(T * 8) * 78.233) * 43758.5453) % 1) * 1.5;
/** A wobbly line through points. */
function line(pts, w = 9, col = INK, fill) {
  g.beginPath(); g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.strokeStyle = col;
  const p = pts.map(([x, y], i) => [x + boil(x + i), y + boil(y - i)]);
  g.moveTo(...p[0]);
  for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  g.lineTo(...p.at(-1));
  if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); }
  if (w) g.stroke();
}
function blob(x, y, rx, ry, fill, w = 9, col = INK) {
  g.beginPath();
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * 6.2832, k = 1 + boil(i % 20 + x) * 0.008; g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); }
  g.closePath(); g.lineJoin = "round"; if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
}
function box(x, y, w, h, fill, lw = 9, r = 18, col = INK) { g.beginPath(); g.roundRect(x + boil(x), y + boil(y), w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = col; g.stroke(); } }
function words(t, x, y, size, col = INK, align = "center", weight = 700, max = 0) {
  g.font = `${weight} ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = col;
  const L = []; let c = "";
  for (const w of t.split(" ")) { if (max && c && g.measureText(`${c} ${w}`).width > max) { L.push(c); c = w; } else c = c ? `${c} ${w}` : w; }
  L.push(c); L.forEach((l, i) => g.fillText(l, x, y + i * size * 1.02)); return L.length;
}
/** The cast. One silhouette each: you know them by the hair, the shirt and the thing in their hand. */
const CAST = {
  arjun: { skin: "#C68B59", shirt: "#F2B632", hair: "mop" },   // says yes to everything
  brad: { skin: "#F0C6A2", shirt: "#5C9DE8", hair: "swoop", vest: "#1F3F73" }, // loves it. All of it.
  dana: { skin: "#8D5A3B", shirt: "#FF6F52", hair: "curls" },  // speaks fluent office
  lena: { skin: "#F3CFB3", shirt: "#8D7BE8", hair: "bob", glasses: true }, // means exactly what she says
  mei: { skin: "#EDC39A", shirt: "#4FC3A1", hair: "bun" },     // has the answer, tells you afterwards
  kenji: { skin: "#E9BC93", shirt: "#E9EDF2", hair: "part", tie: "#D94848" }, // sorry in advance
};
/**
 * One person. x, y: the ground between the feet. s: size. dir: -1 looks left.
 * o: { mood, talk, walk, sit, la, ra (hands, from the shoulder), beard, lean, look }
 */
function person(who, x, y, s, o = {}) {
  const c = CAST[who], d = o.dir ?? 1, walk = o.walk ? Math.sin(T * 11) : 0, bob = o.walk ? Math.abs(Math.cos(T * 11)) * 9 : Math.sin(T * 2.2 + x) * 2.5;
  g.save(); g.translate(x, y); g.scale(s * d, s); g.rotate(o.lean ?? 0);
  const hip = -118 - bob * 0.5, sh = hip - 128, hy = sh - 98 + (o.talk ? Math.sin(R * 24) * 3 : 0);
  if (o.sit) { line([[-14, hip], [44, hip + 4], [50, 0], [74, 0]]); line([[14, hip], [62, hip + 8], [70, 0], [94, 0]]); }
  else { line([[-14, hip], [-20 - walk * 26, hip / 2], [-26 - walk * 46, 0 - Math.max(0, walk) * 14], [-4 - walk * 46, 0 - Math.max(0, walk) * 14]]); line([[14, hip], [20 + walk * 26, hip / 2], [22 + walk * 46, 0 - Math.max(0, -walk) * 14], [46 + walk * 46, 0 - Math.max(0, -walk) * 14]]); }
  const arm = (sx, h) => line([[sx, sh + 22], [(sx + sx + h[0]) / 2 + (sx > 0 ? 12 : -12), sh + 22 + h[1] / 2 + 14], [sx + h[0], sh + 22 + h[1]]], 10);
  const sw = walk * 30, la = o.la ?? [-22 + sw, 92], ra = o.ra ?? [22 - sw, 92];
  arm(-38, la);
  line([[-40, sh + 4], [-46, hip + 6], [0, hip + 12], [46, hip + 6], [40, sh + 4], [0, sh - 6]], 9, INK, c.shirt);
  if (c.vest) { line([[-40, sh + 4], [-46, hip + 6], [-10, hip + 10], [-8, sh]], 6, INK, c.vest); line([[40, sh + 4], [46, hip + 6], [10, hip + 10], [8, sh]], 6, INK, c.vest); }
  if (c.tie) line([[0, sh], [-9, sh + 52], [0, sh + 68], [9, sh + 52]], 5, INK, c.tie);
  arm(38, ra); if (o.hold) { g.save(); g.translate(38 + ra[0], sh + 22 + ra[1]); g.scale(d, 1); o.hold(); g.restore(); }
  head(c, 0, hy, o); g.restore();
}
function head(c, x, y, o) {
  g.save(); g.translate(x, y); g.rotate((o.tilt ?? 0) + Math.sin(T * 1.7) * 0.02);
  if (c.hair === "curls") for (let i = 0; i < 9; i++) { const a = 2.9 + (i / 8) * 3.7; blob(Math.cos(a) * 82, Math.sin(a) * 78, 34, 34, "#2B1B17", 0); }
  if (c.hair === "bob") line([[-88, 60], [-102, -20], [-60, -100], [0, -112], [60, -100], [102, -20], [88, 60]], 9, INK, "#D9A441");
  if (c.hair === "bun") blob(-10, -112, 38, 34, "#1B1B22");
  blob(0, 0, 84, 82, c.skin);
  if (c.hair === "mop") line([[-86, -8], [-92, -70], [-40, -108], [10, -98], [52, -112], [92, -60], [84, -14], [56, -48], [20, -34], [-16, -54], [-50, -32]], 9, INK, "#231A17");
  if (c.hair === "swoop") line([[-84, -20], [-88, -72], [-30, -104], [60, -112], [96, -66], [60, -62], [-10, -56], [-60, -44]], 9, INK, "#E0B052");
  if (c.hair === "part" || c.hair === "bun" || c.hair === "bob") line([[-84, -14], [-80, -66], [-10, -92], [70, -74], [85, -16], [40, -48], [-20, -52]], c.hair === "bob" ? 6 : 9, INK, c.hair === "bob" ? "#D9A441" : "#1B1B22");
  const m = o.mood ?? "ok", lx = (o.look ?? 0.4) * 14, blink = (T * 0.37 + x) % 1 < 0.035;
  for (const e of [-1, 1]) {
    const ex = e * 30 + lx, ey = 4;
    if (m === "stars") star(ex, ey, 21 + Math.sin(T * 12) * 3, LIME);
    else if (m === "joy") line([[ex - 13, ey + 5], [ex, ey - 11], [ex + 13, ey + 5]], 8);
    else if (m === "dead" || blink) line([[ex - 13, ey], [ex + 13, ey]], 8);
    else if (m === "wide") { blob(ex, ey, 19, 21, "#fff", 6); blob(ex + (o.twitch && e > 0 ? boil(3) * 5 : 0), ey, 5, 5, INK, 0); }
    else blob(ex, ey, 8, 10, INK, 0);
    if (m === "sad") line([[ex - 12 * e, ey - 33], [ex + 16 * e, ey - 21]], 6);
  }
  if (c.glasses) { blob(-30 + lx, 4, 24, 24, null, 6); blob(30 + lx, 4, 24, 24, null, 6); line([[-7 + lx, 2], [7 + lx, 2]], 6); }
  if (o.beard) { const b = o.beard; line([[-70, 28], [-64, 60 + 40 * b], [-20, 70 + 105 * b], [0, 76 + 120 * b], [24, 70 + 100 * b], [62, 58 + 40 * b], [70, 28], [36, 26], [0, 34], [-36, 26]], 7, INK, b > 0.75 ? "#8E8A86" : "#3A2B26"); }
  const my = 42; // the mouth
  if (o.talk) blob(lx, my, 17 + 5 * Math.sin(R * 19), 6 + 11 * Math.abs(Math.sin(R * 15)), "#7A2230", 6);
  else if (m === "joy" || m === "stars" || m === "grin") line([[-26 + lx, my - 8], [lx - 14, my + 18], [lx + 14, my + 18], [26 + lx, my - 8]], 7, INK, "#fff");
  else if (m === "sad") line([[-18 + lx, my + 10], [lx, my - 4], [18 + lx, my + 10]], 7);
  else if (m === "wide") blob(lx, my + 4, 7, 9, "#7A2230", 5);
  else if (m === "dead") line([[-18 + lx, my], [18 + lx, my]], 7);
  else line([[-18 + lx, my], [lx, my + 9], [18 + lx, my]], 7);
  g.restore();
}
function star(x, y, r, col) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.571 + (i * 6.2832) / 10, k = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
/** What somebody says. It pops, and the words arrive with the voice. */
function bubble(t, x, y, a, b, o = {}) {
  if (T < a || T > b) return;
  const k = back((T - a) / 0.28) * (1 - ease((T - b + 0.15) / 0.15)), size = o.size ?? 62, max = o.max ?? 520;
  g.save(); g.translate(o.tx ?? x, o.ty ?? y + 150); g.scale(k, k); g.translate(-(o.tx ?? x), -(o.ty ?? y + 150));
  g.font = `700 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  const L = []; let c = ""; for (const w of t.split(" ")) { if (c && g.measureText(`${c} ${w}`).width > max) { L.push(c); c = w; } else c = c ? `${c} ${w}` : w; } L.push(c);
  const W = Math.max(...L.map((l) => g.measureText(l).width)) + 76, H = L.length * size * 1.04 + 52, fill = o.fill ?? "#fff";
  const tx = o.tx ?? x, ty = o.ty ?? y + 150;
  box(x - W / 2, y - H / 2, W, H, fill, 9, 34);
  g.beginPath(); g.moveTo(x + (tx - x) * 0.35 - 24, y + H / 2 - 5); g.lineTo(tx, ty); g.lineTo(x + (tx - x) * 0.35 + 24, y + H / 2 - 5); g.fillStyle = fill; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); g.fillRect(x + (tx - x) * 0.35 - 19, y + H / 2 - 13, 38, 10);
  L.forEach((l, i) => words(l, x, y - H / 2 + 26 + size * 0.84 + i * size * 1.04, size)); g.restore();
}
function mug(col = "#fff") { box(-16, -26, 36, 44, col, 7, 8); line([[20, -14], [36, -6], [20, 8]], 7); line([[-4, -40 - (T * 30) % 16], [4, -54 - (T * 30) % 16]], 4, "#9AA0A8"); }
function room(wall, floor, fy) { g.fillStyle = wall; g.fillRect(0, 0, 720, 1280); g.fillStyle = floor; g.fillRect(0, fy, 720, 1280 - fy); line([[-10, fy], [240, fy + 1], [480, fy], [730, fy + 1]], 9); }
/** What the narrator says, for a phone with the sound off. */
function caption(t) { g.font = '700 50px "Barlow Condensed", "Arial Narrow", sans-serif'; const w = Math.min(640, g.measureText(t).width + 60), two = g.measureText(t).width > 580; box(360 - w / 2, two ? 1090 : 1130, w, two ? 136 : 84, INK, 0, 16); words(t, 360, two ? 1145 : 1189, 50, "#fff", "center", 700, 580); }
