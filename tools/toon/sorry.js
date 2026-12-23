/* "Sorry": Kenji apologizes for good news. Only the printer had it coming. */
function chart(x, y) { box(x, y, 250, 290, "#fff", 10, 10); words("SALES", x + 125, y + 56, 48); box(x + 44, y + 175, 60, 90, "#AEB6C2", 6, 4); box(x + 140, y + 85, 60, 180, LIME, 6, 4); words("×2", x + 74, y + 150, 58, "#2E8B57"); }
function chair(x, y) { line([[x - 40, y - 90], [x - 46, y - 210], [x + 10, y - 214], [x + 14, y - 90]], 9, INK, "#5C9DE8"); box(x - 50, y - 100, 90, 24, "#5C9DE8", 9, 8); line([[x - 4, y - 76], [x - 4, y - 26]], 10); line([[x - 44, y - 6], [x - 4, y - 28], [x + 36, y - 6]], 9); }
/** A printer has feelings. s: how it feels. */
function printer(x, y, s, u = 0) {
  if (s === "print") { const p = (u * 1.4) % 1; for (let i = 0; i < 3; i++) box(x - 86 + i * 6, y + 40 + i * 10, 150, 110 * (i ? 1 : p), "#fff", 6, 3); }
  box(x - 135, y - 170, 270, 215, "#D9DDE2", 10, 20); box(x - 100, y + 14, 200, 14, INK, 0, 6); box(x - 95, y - 215, 190, 50, "#fff", 8, 4); box(x - 92, y - 140, 184, 116, s === "jam" ? "#E5484D" : s === "print" ? LIME : "#2B3560", 8, 12);
  const col = s === "print" ? INK : "#fff", yy = y - 92; for (const e of [-1, 1]) { if (s === "jam") line([[x + e * 48, yy - 20], [x + e * 22, yy - 6]], 7, col); if (s === "print") line([[x + e * 36 - 12, yy + 4], [x + e * 36, yy - 10], [x + e * 36 + 12, yy + 4]], 7, col); else blob(x + e * 34, yy + 2, 8, 8, col, 0); }
  if (speaking("p1")) blob(x, yy + 36, 18, 5 + 9 * Math.abs(Math.sin(R * 15)), col, 0); else line(s === "print" ? [[x - 20, yy + 28], [x, yy + 42], [x + 20, yy + 28]] : [[x - 20, yy + 40], [x, yy + 28], [x + 20, yy + 40]], 7, col);
  box(x - 120, y + 45, 240, 160, "#8FB7B4", 9, 8);
}
const { LEN, TRACK, frame } = play("sorry", [
  { len: 3.6, say: [["n1", .5, 2.42, "This is Kenji. He is sorry."]], fx: [["pop", .2]], draw(u) {
    g.fillStyle = "#FFC1B5"; g.fillRect(0, 0, 720, 1280); person("kenji", 360, 1640 - 380 * pop(u, .1), 1.85, { mood: "sad", look: 0, la: [20, 70], ra: [-20, 70], lean: Math.sin(u * 4) * .06, tilt: .1 }); big("SORRY", 250, 230, pop(u, .35)); } },
  { len: 8.1, say: [["k1", 1.4, 1.58], ["k2", 4.2, 1.36], ["n2", 5.9, 1.77, "The chair was fine."]], fx: [["steps", 0, 1.2], ["thud", 1.2], ["steps", 1.9, 1.4], ["thud", 4]], draw(u) {
    wall("#BFE3E0"); const hit = u > 1.2 && u < 1.6 ? Math.sin(u * 60) * 6 : 0, bk = 60 * up(u, 3.4, 4); chair(630 + (u > 4 && u < 4.5 ? 14 : 0), 1030);
    person("kenji", 420 + 70 * up(u, 1.2, 1.4) + bk + hit, 1030, 1.15, { dir: u > 4 ? 1 : -1, walk: u > 3.4 && u < 4, mood: u > 5.6 ? "ok" : u > 1.2 ? "sad" : "ok", talk: speaking("k1") || speaking("k2"), lean: u > 4.1 && u < 5.8 ? .16 : u > 1.3 && u < 3 ? .1 : 0, la: [20, 60], ra: [0, 64], look: .6 });
    const bx = u < 1.2 ? -120 + 400 * (u / 1.2) : 280 - 520 * up(u, 1.8, 3.4); person("brad", bx, 1010, 1.2, { dir: u > 1.8 ? -1 : 1, walk: u < 1.2 || u > 1.8, mood: "grin", ra: [44, -10], hold: () => box(-10, -34, 34, 56, INK, 4, 6), look: .8 });
    says("Oh! Sorry!", 480, 420, "k1", { tx: 480, ty: 590 }); says("So sorry!", 430, 420, "k2", { tx: 535, ty: 600 }); } },
  { len: 9, say: [["k3", .5, 4.2], ["b1", 5.2, 3.09]], fx: [["ding", 2.8]], draw(u) {
    wall("#FFE3A3"); chart(70, 290); person("kenji", 215, 1040, 1.12, { mood: u > 5.2 ? "wide" : "sad", talk: speaking("k3"), lean: u < 5 ? .06 : 0, la: [30, 60], ra: [0, 64], look: .5 });
    person("brad", 545 - 80 * up(u, 4.8, 5.4), 1020, 1.2, { dir: -1, mood: u > 1.2 ? "sad" : "ok", talk: speaking("b1"), ra: u > 5.2 ? [92, 6 + Math.sin(u * 8) * 10] : [36, 26], hold: u > 5.2 ? undefined : mug, look: .5 });
    says("Sorry, just a small thing. We doubled the sales. Sorry.", 462, 180, "k3", { tx: 285, ty: 625, max: 460 }); says("No worries! We will get through this!", 450, 190, "b1", { tx: 470, ty: 520, max: 470 }); } },
  { len: 9.7, say: [["d1", 1, 3.55], ["k4", 5, 1.41], ["d2", 6.9, 2.2]], fx: [["steps", 0, .9]], draw(u) {
    wall("#D9CFF2", "#B9A9DD"); chart(70, 290); person("kenji", 215, 1040, 1.12, { mood: u > 8.6 ? "stars" : u > 5 ? "sad" : "wide", talk: speaking("k4"), lean: u > 4.9 && u < 6.5 ? .12 : 0, look: .7 });
    person("dana", 860 - 330 * up(u, 0, .9), 1020, 1.2, { dir: -1, walk: u < .9, mood: u > 6.4 && u < 6.9 ? "dead" : "ok", talk: speaking("d1") || speaking("d2"), ra: [38, 30], hold: () => mug("#FF6F52"), la: u > 6.8 ? [-70, 10] : undefined });
    says("You doubled the sales. Why are you sorry?", 460, 180, "d1", { tx: 515, ty: 500, max: 480 }); says("…Sorry.", 470, 400, "k4", { tx: 285, ty: 625 }); says("Say “thank you” instead.", 460, 190, "d2", { tx: 515, ty: 500, fill: LIME, max: 480 }); } },
  { len: 6.7, say: [["k5", .9, 2.52], ["b2", 4, 2.08]], fx: [["yay", 3.5]], draw(u) {
    wall("#BFE3E0"); printer(140, 830, "ok"); person("kenji", 330, 1040, 1.12, { mood: u > 3.4 ? "joy" : "grin", talk: speaking("k5"), look: .6, la: [-34, 50], ra: u > .8 && u < 3.6 ? [50, -30] : undefined, hold: u > .8 && u < 3.6 ? () => box(-10, -50, 60, 76, "#fff", 5, 3) : undefined });
    person("brad", 575, 1020, 1.2, { dir: -1, mood: u > 3.4 ? "stars" : "ok", talk: speaking("b2"), ra: [36, 26], hold: mug });
    says("Thank you for waiting!", 340, 410, "k5", { tx: 335, ty: 600, fill: LIME, max: 560 }); says("I LOVE that guy!", 450, 400, "b2", { tx: 570, ty: 566, size: 70 }); } },
  { len: 11.2, say: [["k6", 3.2, 1.87], ["p1", 6.9, 2.28]], fx: [["record", .5], ["tick", 5.2, 1.4], ["yay", 9.2], ["swoosh", 9.3], ["swoosh", 10]], quiet: [0, 9.1], draw(u) {
    wall("#8E98CF", "#5F689F"); box(80, 250, 180, 210, "#141B3A", 10, 8); blob(180, 320, 28, 28, "#FFF3C4", 0); const s = u > 9.1 ? "print" : u > 6.2 ? "ok" : "jam"; printer(500, 800, s, u - 9.1);
    if (s === "jam" && u * 2 % 1 < .6) { box(425, 510, 150, 62, "#E5484D", 8, 10); words("JAM", 500, 557, 52, "#fff"); }
    person("kenji", 215, 1050, 1.15, { dir: u > 1.5 && u < 2.1 ? -1 : 1, mood: u > 9.1 ? "joy" : u > 6.8 ? "wide" : "sad", talk: speaking("k6"), lean: u > 3 && u < 6 ? .14 : 0, look: u > 1 && u < 2.8 ? 1.4 : .8, ra: u > 3 && u < 6 ? [70, 0] : undefined });
    says("I am sorry.", 270, 430, "k6", { tx: 240, ty: 600, size: 54 }); says("Finally.", 470, 440, "p1", { tx: 500, ty: 582, size: 84, fill: LIME }); } },
  { len: 6.6, say: [["n3", .5, 3.72]], fx: [["boom", 0]], draw: (u) => endCard(u, "Save “sorry” for mistakes.", "For the rest: “thank you.”", "kenji", "#FFC1B5") },
]);
