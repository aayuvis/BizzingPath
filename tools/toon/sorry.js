/* "Sorry": at home it is good manners. Here it sounds like something broke. */
function chart(x, y) { box(x, y, 250, 290, "#fff", 10, 10); words("SALES", x + 125, y + 56, 48); box(x + 44, y + 175, 60, 90, "#AEB6C2", 6, 4); box(x + 140, y + 85, 60, 180, LIME, 6, 4); words("×2", x + 74, y + 150, 58, "#2E8B57"); }
/** A printer has feelings. s: how it feels. */
function printer(x, y, s, u = 0) {
  if (s === "print") { const p = (u * 1.4) % 1; for (let i = 0; i < 3; i++) box(x - 86 + i * 6, y + 40 + i * 10, 150, 110 * (i ? 1 : p), "#fff", 6, 3); }
  box(x - 135, y - 170, 270, 215, "#D9DDE2", 10, 20); box(x - 100, y + 14, 200, 14, INK, 0, 6); box(x - 95, y - 215, 190, 50, "#fff", 8, 4); box(x - 92, y - 140, 184, 116, s === "jam" ? "#E5484D" : s === "print" ? LIME : "#2B3560", 8, 12);
  const col = s === "print" ? INK : "#fff", yy = y - 92; for (const e of [-1, 1]) { if (s === "jam") line([[x + e * 48, yy - 20], [x + e * 22, yy - 6]], 7, col); if (s === "print") line([[x + e * 36 - 12, yy + 4], [x + e * 36, yy - 10], [x + e * 36 + 12, yy + 4]], 7, col); else blob(x + e * 34, yy + 2, 8, 8, col, 0); }
  if (speaking("p1")) blob(x, yy + 36, 18, 5 + 9 * Math.abs(Math.sin(R * 15)), col, 0); else line(s === "print" ? [[x - 20, yy + 28], [x, yy + 42], [x + 20, yy + 28]] : [[x - 20, yy + 40], [x, yy + 28], [x + 20, yy + 40]], 7, col);
  box(x - 120, y + 45, 240, 160, "#8FB7B4", 9, 8);
}
const s2 = lay(1.5, ["k21", 0], ["b21", .5], ["k22", .5]);
const s3 = lay(0, ["k23", .7], ["b1", .5], ["k14", .6], ["b3", .5]), s4 = lay(0, ["d1", 1], ["k15", .4], ["d3", .4], ["d2", 2]), s5 = lay(0, ["k17", 1.5], ["b2", .4]), s6 = lay(0, ["b11", 2.6], ["p1", .7], ["k19", .8]);
const { LEN, TRACK, frame } = play("sorry", [
  { len: 3.5, say: [["n1", .5, 2.42, "This is Kenji. He is sorry."]], fx: [["pop", .2]], draw(u) {
    g.fillStyle = "#FFC1B5"; g.fillRect(0, 0, 720, 1280); person("kenji", 360, 1640 - 380 * pop(u, .1), 1.85, { mood: "grin", look: 0, ra: [54, -20], hold: () => { box(-20, -60, 110, 130, "#fff", 6, 5); words("SALES", 35, -18, 40); words("×2", 35, 46, 62, "#2E8B57"); } }); big("SORRY", 250, 230, pop(u, .35)); } },
  { len: s2.end + .9, say: s2.say, fx: [["steps", 0, 1.1], ["thud", 1.15]], draw(u) {
    const a = s2.at, hit = u > 1.15 && u < 1.6 ? Math.sin(u * 60) * 7 : 0, b = u > 1.15; wall("#BFE3E0"); g.save(); g.translate(60, 60); g.scale(.8, .8); chart(500, 180); g.restore();
    person("kenji", 500 + 26 * up(u, 1.15, 1.35) + hit, 1040, 1.15, { dir: -1, mood: u > a.k22 ? "grin" : "ok", talk: speaking("k21") || speaking("k22"), look: .7, ra: [44, 0], hold: () => { box(-34, -44, 70, 88, "#fff", 6, 4); words("×2", 0, 14, 46, "#2E8B57"); } });
    person("brad", b ? 300 - 60 * up(u, 1.15, 1.45) : -120 + 420 * (u / 1.15), 1020, 1.2, { walk: !b, mood: b ? "wide" : "grin", talk: speaking("b21"), look: b ? .8 : .1, lean: b ? -.08 : .05, ra: b ? [30, 60] : [44, -10], hold: b ? undefined : () => box(-10, -34, 34, 56, INK, 4, 6) });
    if (b) { const k = up(u, 1.15, 1.7); g.save(); g.translate(300 + 40 * k, 700 + 480 * k * k); g.rotate(k * 4.6); box(-17, -28, 34, 56, INK, 4, 6); g.restore(); }
    says("Oh. Sorry.", 470, 410, "k21", { tx: 505, ty: 600, size: 76 }); says("But I walked into YOU.", 290, 400, "b21", { tx: 255, ty: 575, max: 460 }); says("Yes. SOMEBODY had to say it.", 440, 400, "k22", { tx: 510, ty: 600, max: 500, fill: LIME }); } },
  { len: s3.end + .9, say: s3.say, fx: [["ding", 2.6], ["yay", s3.at.b3 + .8], ["boom", s3.at.b3 + .7]], draw(u) {
    const a = s3.at, got = u > a.b3 + .7, j = got ? Math.abs(Math.sin(u * 9)) * 50 : 0; wall(got ? "#D8F28A" : "#FFE3A3"); if (got) confetti(u - a.b3 - .5, 40); chart(70, 290);
    person("kenji", 215, 1040, 1.12, { mood: got || u > a.k14 ? "joy" : u > a.b1 ? "dead" : "grin", talk: speaking("k23") || speaking("k14"), la: [-22, 80], ra: u > a.k14 && u < a.b3 ? [10, -100] : speaking("k23") ? [50, -40] : [22, 80], look: .5 });
    person("brad", 545 - 80 * up(u, a.b1 - .4, a.b1 + .1), 1020 - j, 1.2, { dir: -1, mood: got ? "stars" : u > a.b3 ? "wide" : u > 1.2 ? "sad" : "ok", talk: speaking("b1") || speaking("b3"), la: got ? [-50, -100] : undefined, ra: got ? [50, -100] : u > a.b1 && u < a.k14 ? [92, 6 + Math.sin(u * 8) * 10] : [36, 26], hold: u > a.b1 - .4 ? undefined : mug, look: u > a.k14 ? 1.2 : .5 });
    says("Sorry to interrupt. We DOUBLED the sales.", 462, 200, "k23", { tx: 285, ty: 625, max: 460 }); says("No worries! We will get through this!", 450, 190, "b1", { tx: 470, ty: 520, max: 470 }); says("It is GOOD news, Brad.", 470, 330, "k14", { tx: 285, ty: 625, max: 440 }); says("It is? It IS!", 470, 330, "b3", { tx: 470, ty: 520, size: 84, fill: LIME }); } },
  { len: s4.end + 1, say: s4.say, fx: [["steps", 0, .9], ["thud", s4.at.d2 - 1.3]], quiet: [s4.at.d2 - 1.8, s4.at.d2 - .1], draw(u) {
    const a = s4.at, f = up(u, a.d2 - 1.7, a.d2 - 1.3), look = u > a.d2 - 1.3 && u < a.d2 - .2; wall("#D9CFF2", "#B9A9DD"); g.save(); g.translate(195, 290 + f * 560); g.rotate(f * .32); g.translate(-195, -290); chart(70, 290); g.restore();
    person("kenji", 330, 1040, 1.12, { dir: look ? -1 : 1, mood: u > a.d2 ? "joy" : look ? "wide" : "ok", talk: speaking("k15"), ra: speaking("k15") ? [40, 0] : undefined, look: .7 });
    person("dana", 880 - 320 * up(u, 0, .9), 1020, 1.2, { dir: -1, walk: u < .9, mood: look ? "wide" : "ok", talk: speaking("d1") || speaking("d2") || speaking("d3"), ra: [38, 30], hold: () => mug("#FF6F52"), la: u > a.d2 ? [-70, 10] : undefined });
    says("You doubled the sales. Why are you sorry?", 460, 180, "d1", { tx: 545, ty: 500, max: 480 }); says("Where I grew up, sorry is just good MANNERS.", 420, 330, "k15", { tx: 345, ty: 600, max: 500, size: 58 }); says("Here, it sounds like you BROKE something.", 460, 190, "d3", { tx: 545, ty: 500, max: 480 }); says("Say “THANK YOU” instead.", 460, 190, "d2", { tx: 545, ty: 500, fill: LIME, max: 480 }); } },
  { len: s5.end + .6, say: s5.say, fx: [["tick", 0, 1], ["steps", .5, 1], ["yay", s5.at.b2]], draw(u) {
    wall("#BFE3E0"); blob(585, 190, 88, 88, "#fff", 11); line([[585, 190], [585, 128]], 9); line([[585, 190], [600, 136]], 6, "#E5484D"); g.save(); g.translate(50, 40); g.scale(.85, .85); chart(70, 150); g.restore(); const w = up(u, .5, 1.4);
    person("dana", 610, 1000, 1.08, { dir: -1, mood: u > s5.at.b2 - 1 ? "joy" : "ok", look: .7, ra: [36, 26], hold: () => mug("#FF6F52") }); person("brad", 455, 1040, 1.18, { dir: -1, mood: u > s5.at.b2 - .3 ? "stars" : "ok", talk: speaking("b2"), ra: [36, 26], hold: mug });
    person("kenji", -120 + 300 * w, 1050, 1.12, { walk: w < 1, mood: "joy", talk: speaking("k17"), look: .7, ra: u > 1.4 ? [50, -60] : [40, 0], hold: () => box(-10, -50, 60, 76, "#fff", 5, 3) });
    says("Thank you for waiting. Sales DOUBLED. My team was BRILLIANT.", 380, 420, "k17", { tx: 200, ty: 610, fill: LIME, max: 560, size: 60 }); says("I LOVE that guy!", 450, 420, "b2", { tx: 455, ty: 580, size: 74 }); } },
  { len: s6.end + 1.2, say: s6.say, fx: [["steps", 0, .8], ["thud", 1.5], ["pop", 1.9], ["steps", s6.at.k19 - .6, .7], ["ding", s6.at.p1 - .2]], quiet: [1.4, s6.at.k19 - .1], draw(u) {
    const a = s6.at, spilt = u > 1.5, glad = u > a.p1 - .1; wall("#FFC59B"); printer(500, 800, glad ? "ok" : spilt ? "jam" : "ok", 0);
    if (u > .9) { g.save(); g.translate(560, 556 + (spilt ? 6 : 0)); g.rotate(1.35 * up(u, 1.3, 1.5)); g.scale(1.5, 1.5); mug("#fff"); g.restore(); } if (spilt) line([[572, 586], [576, 586 + 60 * up(u, 1.5, 2)], [570, 586 + 110 * up(u, 1.5, 2.4)]], 13, "#8A5A3B");
    if (u > 1.9 && !glad && u * 2 % 1 < .7) { box(385, 480, 130, 62, "#E5484D", 8, 10); words("JAM", 450, 527, 52, "#fff"); }
    person("brad", -120 + 360 * up(u, 0, .8), 1050, 1.18, { walk: u < .8, mood: u > a.k19 ? "sad" : spilt ? "wide" : "grin", twitch: spilt && u < a.b11, talk: speaking("b11"), look: .9, la: spilt ? [-40, -70] : undefined, ra: u < 1.2 ? [u > .8 ? 130 : 60, -70] : spilt ? [40, -70] : [40, 30], hold: u < .9 ? mug : undefined }); if (u > a.k19 - .7) person("kenji", -120 + 200 * up(u, a.k19 - .7, a.k19 - .1), 1120, 1.12, { walk: u < a.k19 - .1, mood: "grin", talk: speaking("k19"), look: .8, ra: [50, 10], hold: () => mug("#5C9DE8") });
    says("Oh. SORRY. Sorry about that.", 300, 400, "b11", { tx: 255, ty: 590, size: 72, max: 500 }); says("Finally.", 490, 400, "p1", { tx: 500, ty: 562, size: 84, fill: LIME }); says("Now, THAT is a good time to say sorry.", 320, 360, "k19", { tx: 90, ty: 680, size: 66, max: 540, fill: LIME, until: s6.end + 1 }); } },
  { len: 4.6, fx: [["boom", 0]], draw: (u) => endCard(u, "Save “sorry” for mistakes.", "For the rest: “thank you.”", "kenji", "#FFC1B5") },
]);
