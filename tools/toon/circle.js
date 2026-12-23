/* "Circle back": Brad does exactly what he said. */
/** Round and round on the carpet. a: the angle; deep: how worn the groove is. */
const ring = (a) => [360 + 225 * Math.cos(a), 1040 + 78 * Math.sin(a)];
function groove(deep) { g.save(); blob(360, 1040, 330, 150, "#7FB7A8", 7); if (deep > 0) { blob(360, 1040, 225, 78, null, 20 + 30 * deep, "#3F6F66"); blob(360, 1040, 225, 78, null, 6 + 12 * deep, "#274A45"); } g.restore(); }
function walker(who, a, o = {}) { const [x, y] = ring(a); return [y, () => person(who, x, y + 8, .92 + (y - 1040) / 900, { walk: true, dir: Math.sin(a) > 0 ? -1 : 1, ...o })]; }
const draw = (...L) => L.sort((p, q) => p[0] - q[0]).forEach((l) => l[1]());
function days(n) { box(54, 250, 170, 190, "#fff", 9, 12); box(54, 250, 170, 54, "#E5484D", 9, 12); words("DAY", 139, 294, 44, "#fff"); words(String(n), 139, 408, 108); }
function stop(k = 1) { line([[0, 70], [0, -70]], 11, "#8A6B45"); g.save(); g.translate(0, -120); g.scale(k, k); g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(Math.cos(.393 + i * .785) * 82, Math.sin(.393 + i * .785) * 82); g.closePath(); g.fillStyle = "#E5484D"; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); words("STOP", 0, 20, 58, "#fff"); g.restore(); }
function printerAd(x, y) { box(x, y, 170, 200, "#fff", 9, 10); box(x + 35, y + 60, 100, 64, "#AEB6C2", 6, 8); box(x + 52, y + 34, 66, 32, "#fff", 5, 3); words("NEW?", x + 85, y + 176, 50); }
const { LEN, TRACK, frame } = play("circle", [
  { len: 4, say: [["n1", .6, 2.61, "This is Brad. He is about to circle back."]], fx: [["pop", .2]], draw(u) {
    g.fillStyle = "#8CC4F5"; g.fillRect(0, 0, 720, 1280); for (let i = 0; i < 8; i++) { const a = u * 1.6 + i * .785; g.save(); g.translate(360 + Math.cos(a) * 285, 830 + Math.sin(a) * 285); g.rotate(a + 1.57); line([[-34, 0], [34, 0]], 13, "#fff"); line([[14, -18], [36, 0], [14, 18]], 13, "#fff"); g.restore(); }
    person("brad", 360, 1600 - 380 * pop(u, .1), 1.75, { mood: "grin", look: 0, ra: [40, 30], hold: mug }); big("CIRCLE", 180, 170, pop(u, .3)); big("BACK", 335, 170, pop(u, .5)); } },
  { len: 9.3, say: [["l1", .6, 1.68], ["b1", 2.8, 3.48], ["n2", 7, 1.89, "And so, he circled."]], fx: [["steps", 6.7, 2.4]], draw(u) {
    wall("#FFE3A3", "#D9A27E"); groove(0); printerAd(70, 300); const a = 0 + up(u, 6.6, 9.3) * 2.4;
    draw([1040, () => person("lena", 190, 1040, 1.12, { mood: u > 6.6 ? "wide" : "ok", talk: speaking("l1"), look: .7, ra: [40, 10], hold: () => box(-30, -40, 60, 80, "#fff", 6, 5) })], u < 6.6 ? [1041, () => person("brad", 545, 1040, 1.15, { dir: -1, mood: "grin", talk: speaking("b1"), ra: [36, 26], hold: mug })] : walker("brad", a, { mood: "joy" }));
    says("New printer. Yes, or no?", 400, 420, "l1", { tx: 205, ty: 612, max: 420 }); says("Great question! Let’s CIRCLE BACK on that!", 420, 390, "b1", { tx: 545, ty: 590, max: 480 }); } },
  { len: 13.2, say: [["b2", .7, 1.89], ["n3", 3.5, 2.92, "By day nine, there was a groove in the carpet."], ["k1", 7, 3.02], ["b3", 10.4, 2.2]], fx: [["steps", 0, 13], ["tick", 2.6, 1.6], ["ding", 12.7]], draw(u) {
    wall("#FFE3A3", "#D9A27E"); const d = Math.min(9, 1 + Math.floor(u / .55)); groove(up(u, 1, 5)); days(d); const a = u * 2.1, on = u > 10.2;
    box(440, 270, 210, 200, d % 2 && u < 5 ? "#141B3A" : "#A9DAF5", 10, 8);
    const L = [walker("brad", a, { mood: "joy", talk: speaking("b2") || speaking("b3") })]; if (on) L.push(walker("kenji", a - 1.5, { mood: "joy" })); else if (u > 6.4) L.push([1190, () => person("kenji", 800 - 170 * up(u, 6.4, 7), 1170, 1.05, { dir: -1, mood: "sad", talk: speaking("k1"), walk: u < 7, look: .8 })]); draw(...L);
    says("Circling baaack!", 380, 560, "b2", { tx: 360, ty: 660, size: 66 }); says("Sorry! Is this the meeting?", 430, 560, "k1", { tx: 610, ty: 745, max: 430 }); says("It is NOW!", 390, 560, "b3", { tx: 370, ty: 670, size: 78, fill: LIME }); } },
  { len: 13, say: [["l2", 1, 1], ["l3", 2.8, 3.72], ["b4", 7.4, 4.46]], fx: [["steps", 0, 1], ["record", 1], ["thud", 1.7]], quiet: [1, 7], draw(u) {
    wall("#FFE3A3", "#D9A27E"); groove(1); days(9); const a = 2.1 + Math.min(u, 1.1) * 2.1, sway = u > 1.6 && u < 7.2 ? Math.sin(u * 5) * .1 : 0;
    draw(u < 1.1 ? walker("brad", a - .4, { mood: "joy" }) : [1050, () => person("brad", 575, 1050, 1.12, { dir: -1, mood: u > 7.2 ? "sad" : "wide", twitch: u < 7, talk: speaking("b4"), lean: sway, la: u > 7.2 ? [-20, 60] : undefined, look: .5 })],
      [1060, () => person("lena", 180, 1060, 1.15, { mood: "ok", talk: speaking("l2") || speaking("l3"), ra: [118, 30 - 80 * pop(u, .8)], hold: () => stop(speaking("l2") ? 1.18 + Math.sin(u * 40) * .05 : 1), look: .9 })]);
    if (u > 1.4 && u < 7.2) for (let i = 0; i < 3; i++) { const b = u * 5 + i * 2.1; star(575 + Math.cos(b) * 100, 610 + Math.sin(b) * 24, 15, LIME); }
    says("Wednesday. Ten o’clock. Yes, or no.", 450, 370, "l3", { tx: 190, ty: 628, fill: LIME, max: 460 }); says("Oh, thank you! I was so DIZZY!", 440, 420, "b4", { tx: 575, ty: 600, max: 460 }); } },
  { len: 8.2, say: [["b5", 1.4, 2.8], ["n4", 5.3, 1.44, "It took three seconds."]], fx: [["bell", .2], ["yay", 4.2]], draw(u) {
    wall("#BFE3E0"); blob(150, 350, 88, 88, "#fff", 10); line([[150, 350], [150, 285]], 9); line([[150, 350], [112, 322]], 11); words("WED", 150, 510, 64); if (u > 4.2) confetti(u - 4.2);
    person("lena", 200, 1040, 1.15, { mood: u > 4.2 ? "stars" : "ok", look: .8, la: u > 4.2 ? [-50, -90] : undefined }); person("brad", 530, 1040, 1.18, { dir: -1, mood: "grin", talk: speaking("b5"), ra: u > 1.2 ? [44, -96] : [36, 26], hold: u > 1.2 ? undefined : mug });
    says("YES! Buy the printer!", 470, 400, "b5", { tx: 525, ty: 580, fill: LIME, max: 360, size: 74 }); } },
  { len: 9.2, say: [["d1", 1, 1.92], ["k2", 5, 3]], fx: [["wind", 3.3, 1.8], ["steps", 3.4, 5.6]], quiet: [3, 9.2], draw(u) {
    if (u < 3.3) { wall("#D9CFF2", "#B9A9DD"); person("dana", 360, 1050, 1.35, { mood: "ok", talk: speaking("d1"), ra: [38, 30], hold: () => mug("#FF6F52"), look: 0 }); says("Did anybody tell Kenji?", 360, 380, "d1", { tx: 360, ty: 530 }); return; }
    room("#5F689F", "#4B4F78", 940); box(440, 270, 210, 200, "#141B3A", 10, 8); blob(570, 340, 26, 26, "#FFF3C4", 0); groove(1.25); words("DAY 12", 130, 340, 76, "#fff"); draw(walker("kenji", u * 2.3, { mood: "joy", talk: speaking("k2") }));
    says("Sorry! Still circling!", 360, 590, "k2", { tx: 360, ty: 690, size: 72 }); } },
  { len: 6.2, say: [["n5", .5, 2.95]], fx: [["boom", 0]], draw: (u) => endCard(u, "A circle has no end.", "Give it a day.", "brad", "#8CC4F5") },
]);
