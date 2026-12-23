/* "Bring a dish": one person brings a feast, one brings ice. Guess who gets the hug. */
function pot(x, y, k, col) { g.save(); g.translate(x, y); g.scale(k, k); box(-70, -74, 140, 76, col, 8, 16); line([[-70, -50], [-94, -44], [-70, -30]], 8); line([[70, -50], [94, -44], [70, -30]], 8); box(-78, -92, 156, 22, col, 8, 10); blob(0, -102, 12, 10, INK, 0); g.restore(); }
const POTS = ["#FF6F52", "#5C9DE8", "#F2B632", "#4FC3A1", "#8D7BE8", "#FF9DB0"];
function tower(x, y, n, k = 1, sway = 0) { for (let i = 0; i < n; i++) pot(x + Math.sin(T * 5) * sway * i, y - i * 100 * k, k, POTS[i % 6]); }
function steam(x, y) { for (let i = 0; i < 3; i++) line([[x - 30 + i * 30, y], [x - 38 + i * 30 + Math.sin(T * 4 + i) * 8, y - 28], [x - 28 + i * 30, y - 56]], 5, "#fff"); }
function ice(k = 1) { g.save(); g.scale(k, k); line([[-44, -50], [44, -50], [54, 54], [-54, 54]], 8, INK, "#CFEFFF"); words("ICE", 0, 24, 54, "#2C6FB3"); g.restore(); }
function table(y = 1010) { box(40, y, 640, 34, "#fff", 9, 8); g.fillStyle = "#fff"; g.fillRect(58, y + 30, 604, 90); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#FF9DB0" : "#fff"; g.fillRect(58 + i * 75.5, y + 34, 75.5, 90); } box(58, y + 34, 604, 90, null, 8, 4); }
function banner(t) { box(110, 210, 500, 104, LIME, 9, 14); words(t, 360, 286, 76); }
function mail(u, t1, t2) { g.fillStyle = "#23262F"; g.fillRect(0, 0, 720, 1280); const k = pop(u, .1); g.save(); g.translate(360, 560); g.scale(k, k); box(-300, -230, 600, 460, "#fff", 10, 24); box(-300, -230, 600, 100, "#5C9DE8", 10, 24); words("FRIDAY LUNCH", 0, -160, 62, "#fff"); words(t1, 0, -10, 76, INK, "center", 700, 540); if (t2) words(t2, 0, 150, 76, "#2C6FB3", "center", 700, 540); g.restore(); }
const { LEN, TRACK, frame } = play("dish", [
  { len: 3.7, say: [["n1", .6, 2.4, "The email said, bring a dish."]], fx: [["pop", .2], ["ding", .7]], draw(u) {
    g.fillStyle = "#FFB3A1"; g.fillRect(0, 0, 720, 1280); person("arjun", 360, 1600 - 380 * pop(u, .1), 1.75, { mood: "stars", look: 0, la: [-20, 60], ra: [66, -10], hold: () => { pot(6, 30, .85, "#FF6F52"); } }); big("BRING", 190, 180, pop(u, .3)); big("A DISH", 350, 180, pop(u, .5)); } },
  { len: 11.1, say: [["a1", .5, 2.71], ["p1", 3.7, .91], ["a2", 5.1, 1.03], ["p2", 6.8, 3.52]], fx: [["bell", 0], ["boom", 10.3]], draw(u) {
    room("#BFE3E0", "#E8D9BE", 940); box(60, 270, 200, 210, "#A9DAF5", 10, 8);
    person("arjun", 220, 1050, 1.25, { mood: u > 10.2 ? "wide" : "joy", talk: speaking("a1") || speaking("a2"), ra: [58, 10], look: .9, la: u < 5 ? [-50, -80] : undefined });
    box(330, 730 + (speaking("p1") || speaking("p2") ? Math.sin(u * 50) * 4 : 0), 90, 150, INK, 6, 16); box(341, 746, 68, 116, "#FF9DB0", 0, 8); words("MOM", 375, 822, 38);
    says("Mom! They want a dish!", 370, 420, "a1", { tx: 240, ty: 590, max: 480 }); says("How many people?", 460, 590, "p1", { tx: 385, ty: 725, until: 4.95 }); says("Nine!", 300, 440, "a2", { tx: 235, ty: 590, size: 84, until: 6.6 }); says("So… food for NINETY.", 440, 580, "p2", { tx: 385, ty: 725, fill: LIME, size: 70, until: 11 }); } },
  { len: 5.3, say: [["n2", 1.4, 2.11, "They cooked for three days."]], fx: [["tick", .2, 4.6], ["ding", 1.7], ["ding", 3.4]], draw(u) {
    const d = Math.min(3, 1 + Math.floor(u / 1.7)); room(["#FFD9C2", "#FFC59B", "#FF9F7A"][d - 1], "#D9A27E", 940); words("DAY " + d, 360, 230, 130); box(-20, 860, 760, 90, "#F4F1E8", 9, 6);
    const n = Math.floor(u * 3.1) + 1; for (let i = 0; i < Math.min(n, 15); i++) pot(110 + (i % 5) * 126, 856 - Math.floor(i / 5) * 92, .82, POTS[(i * 5) % 6]); steam(250, 520); steam(480, 500);
    person("arjun", 360 + Math.sin(u * 4) * 210, 1110, 1.05, { dir: Math.cos(u * 4) > 0 ? 1 : -1, walk: true, mood: "joy", ra: [50, -40], hold: () => { line([[0, 40], [0, -30]], 8, "#8A6B45"); blob(0, -44, 17, 22, "#C98B52", 6); } }); } },
  { len: 6.3, say: [["b1", .9, 1.44], ["d1", 3, 2.44]], fx: [["steps", 0, .8], ["yay", 2.5], ["yay", 5.3]], draw(u) {
    wall("#FFE3A3"); banner("BRING A DISH"); if (u > 2.6) confetti(u - 2.6, 60);
    person("kenji", 100, 1000, .95, { mood: u > 2.5 ? "stars" : "ok", la: u > 2.5 ? [-30, -90] : undefined }); person("mei", 250, 1000, .95, { mood: u > 2.5 ? "stars" : "ok", ra: u > 2.5 ? [40, -90] : undefined });
    person("dana", 415, 1020, 1.12, { mood: u > 2.5 ? "stars" : "ok", talk: speaking("d1"), look: .8 }); person("brad", 850 - 250 * up(u, 0, .8), 1030, 1.15, { dir: -1, walk: u < .8, mood: "grin", talk: speaking("b1"), ra: [50, 0], hold: () => ice(.8) }); table(1060);
    says("I brought ICE!", 440, 480, "b1", { tx: 600, ty: 580, size: 74 }); says("Brad! You brought ICE?", 350, 450, "d1", { tx: 415, ty: 560, max: 560, fill: LIME }); } },
  { len: 8.6, say: [["a3", 1.1, 2.61], ["d2", 4.5, 3.55]], fx: [["steps", 0, 1], ["thud", 3.7], ["thud", 4], ["record", 3.75]], quiet: [3.6, 8.6], draw(u) {
    wall("#FFE3A3"); const x = 60 + 160 * up(u, 0, 1), down = u > 3.7;
    person("dana", 520, 1020, 1.15, { dir: -1, mood: "wide", talk: speaking("d2"), look: .7 }); person("brad", 650, 1030, 1.05, { dir: -1, mood: "wide", ra: [40, 10], hold: () => ice(.6) });
    if (down) { table(1010); for (let i = 0; i < 6; i++) tower(110 + i * 100, 1008, [5, 3, 1, 1, 1, 1][i], .62); person("arjun", 330, 1240, 1.1, { mood: "joy", look: .8 }); }
    else { person("arjun", x, 1050, 1.15, { walk: u < 1, mood: "joy", talk: speaking("a3"), ra: [80, -6], la: [40, 0], lean: -.06 }); tower(x + 145, 830, 6, .82, 1.3); }
    says("I brought a dish!", 470, 420, "a3", { tx: 250, ty: 640, max: 420 }); says("That’s not a dish. That’s a RESTAURANT.", 430, 330, "d2", { tx: 525, ty: 590, max: 470 }); } },
  { len: 18, say: [["n3", .6, 3.48, "Nobody spoke for one hour."], ["b2", 5, 2.76], ["a4", 8.5, 4.92], ["b3", 14.1, 3.16]], fx: [["tick", 0, 4.4], ["yay", 17]], quiet: [0, 4.6], draw(u) {
    wall("#FFC59B"); const eat = u < 4.7, y = 1010; if (eat) banner("1 HOUR LATER");
    if (eat) { ["kenji", "mei", "dana", "brad", "lena"].forEach((w, i) => person(w, 90 + i * 136, 1010, .98, { mood: "joy", look: 0, ra: [-14, -10 + Math.sin(u * 9 + i * 2) * 26], hold: () => { line([[0, 20], [0, -16]], 6, "#8E98A8"); blob(0, -22, 9, 12, "#AEB6C2", 4); } })); table(y); for (let i = 0; i < 6; i++) pot(110 + i * 100, y, .56, POTS[i]); }
    else { person("arjun", 190, 1010, 1.2, { mood: "joy", talk: speaking("a4"), ra: speaking("a4") ? [50, -50 + Math.sin(u * 5) * 14] : [24, 60], look: .8 }); person("brad", 525, 1010, 1.2, { dir: -1, mood: u > 13.9 ? "stars" : u > 8.4 ? "wide" : "sad", talk: speaking("b2") || speaking("b3"), ra: [44, -10], hold: () => { blob(0, 0, 46, 14, "#fff", 6); blob(0, -12, 32, 16, "#FFF3C4", 5); }, look: .7 });
      if (u < 8.4) for (let i = 0; i < 2; i++) blob(492 + i * 62, 665 + ((u * 120 + i * 50) % 100), 7, 11, "#5C9DE8", 0); table(y + 10); for (let i = 0; i < 5; i++) pot(130 + i * 115, y + 10, .56, POTS[i]); steam(360, 930); }
    says("What IS this?", 440, 440, "b2", { tx: 520, ty: 570, size: 76 }); says("My grandmother’s rice! Her own sister never got the recipe!", 350, 420, "a4", { tx: 205, ty: 580, max: 540 }); says("I LOVE your grandmother!", 420, 430, "b3", { tx: 525, ty: 570, fill: LIME, max: 520 }); } },
  { len: 5.8, say: [["n4", .4, 5.04, "The next email said, bring a dish. Brad, bring ice."]], fx: [["ding", .1], ["ding", 3.3]], draw: (u) => mail(u, "Bring a dish!", u > 3.2 ? "Brad: ice." : "") },
  { len: 5.6, say: [["b4", .8, 3.48]], fx: [["bell", 0], ["yay", 4.4]], draw(u) {
    room("#8CC4F5", "#E8D9BE", 940); if (u > 4.4) confetti(u - 4.4);
    person("brad", 340, 1080 - Math.abs(Math.sin(u * 7)) * 30, 1.4, { mood: "stars", talk: speaking("b4"), ra: [46, -90], hold: () => box(-12, -34, 26, 62, INK, 4, 7), la: [-60, -70], look: .2 }); says("Mom! They want the ICE again!", 300, 330, "b4", { tx: 335, ty: 520, max: 500, size: 66 }); } },
  { len: 6.1, say: [["n5", .5, 2.88]], fx: [["boom", 0]], draw: (u) => endCard(u, "Bring one dish.", "And tell its story.", "arjun", "#FFB3A1") },
]);
