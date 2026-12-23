/* "Interesting": Lena means what she says. Brad means no. */
function board() { box(60, 300, 330, 270, "#fff", 10, 10); for (let i = 0; i < 9; i++) box(84 + (i % 3) * 38, 340 + Math.floor(i / 3) * 58, 28, 40, "#E8ECEF", 4, 3); line([[90, 340], [190, 500]], 9, "#E5484D"); line([[190, 340], [90, 500]], 9, "#E5484D"); line([[208, 425], [252, 425]], 8); line([[238, 409], [254, 425], [238, 441]], 8); box(268, 355, 96, 140, LIME, 7, 6); for (let i = 0; i < 4; i++) line([[284, 385 + i * 26], [348, 385 + i * 26]], 5); }
function kitchen(night) { room(night ? "#6E78B8" : "#FFD9C2", "#D9A27E", 940); box(420, 250, 230, 220, night ? "#141B3A" : "#A9DAF5", 10, 8); if (night) blob(570, 320, 28, 28, "#FFF3C4", 0); box(330, 760, 420, 190, "#F4F1E8", 9, 8); line([[330, 800], [740, 800]], 7); box(420, 830, 130, 90, INK, 0, 10); }
const { LEN, TRACK, frame } = play("interesting", [
  { len: 5.3, say: [["n1", .5, 4.44, "Lena has an idea. Her cat loved it."]], fx: [["pop", .2], ["ding", 1.8]], draw(u) {
    g.fillStyle = "#C9BFF7"; g.fillRect(0, 0, 720, 1280); person("lena", 330, 1640 - 380 * pop(u, .1), 1.85, { mood: "grin", ra: [58, -120], la: [-50, 60], look: 0, hold: () => { blob(0, -46, 30, 34, u > 1.8 ? "#FFE066" : "#fff", 6); box(-14, -16, 28, 18, "#AEB6C2", 5, 4); } });
    if (u > 2.4) cat(590, 1235 - 40 * pop(u, 2.4), 1.35, { stars: true }); big("INTERESTING", 230, 142, pop(u, .35)); } },
  { len: 9.9, say: [["l1", .5, 3.07], ["b1", 4, 2.04], ["n2", 6.4, 3.14, "Lena always means what she says. So she believed him."]], fx: [["ding", 6.1]], draw(u) {
    wall("#BFE3E0"); board(); person("lena", 270, 1040, 1.12, { mood: u > 6 ? "stars" : "ok", talk: speaking("l1"), la: u < 4 ? [-50, -90] : undefined, look: .6 });
    person("brad", 535, 1020, 1.2, { dir: -1, mood: u > 3.9 ? "grin" : "ok", talk: speaking("b1"), ra: [36, 26], hold: mug, tilt: u > 3.9 && u < 6.4 ? .12 : 0 });
    says("One form. Not nine.", 400, 640 - 420, "l1", { tx: 285, ty: 610, size: 70 }); says("Hmm! Interesting!", 480, 440, "b1", { tx: 540, ty: 570 }); } },
  { len: 3.9, say: [["l2", .5, 2.95]], fx: [["bell", 0], ["yay", 3]], draw(u) {
    kitchen(true); cat(580, 758, .95, { stars: true }); const j = Math.abs(Math.sin(u * 7)) * 34;
    person("lena", 220, 1040 - j, 1.2, { mood: "stars", talk: speaking("l2"), ra: [48, -96], hold: () => { box(-10, -34, 26, 62, INK, 4, 7); }, la: [-60, -70], look: .3 });
    says("Mama! He said… INTERESTING!", 340, 400, "l2", { tx: 240, ty: 600, max: 520, size: 68 }); } },
  { len: 9.4, say: [["d1", 2.2, 2.76], ["d2", 5.5, 3.26]], fx: [["yay", .2], ["steps", .7, 1.1], ["record", 4.9]], draw(u) {
    wall("#FFE3A3"); line([[0, 250], [180, 310], [360, 326], [540, 310], [720, 250]], 6); for (let i = 0; i < 9; i++) line([[30 + i * 78, 268 + Math.sin(i / 8 * 3.14) * 46], [62 + i * 78, 272 + Math.sin(i / 8 * 3.14) * 46], [46 + i * 78, 326 + Math.sin(i / 8 * 3.14) * 46]], 5, INK, [LIME, "#FF6F52", "#5C9DE8"][i % 3]);
    if (u < 5) confetti(u); person("lena", 185, 1020, 1.12, { mood: u > 4.9 ? "wide" : "joy", hat: LIME, look: .7, la: u < 4.9 ? [-40, -90] : undefined });
    person("dana", 900 - 330 * up(u, .7, 1.8), 1020, 1.2, { dir: -1, walk: u > .7 && u < 1.8, mood: u > 1.9 && u < 5.2 ? "wide" : "ok", talk: speaking("d1") || speaking("d2"), ra: [38, 30], hold: () => mug("#FF6F52") });
    box(110, 1090, 500, 200, "#C98B52", 9, 8); cake(360, 1012, 1, "INTERESTING", 66);
    says("Interesting? Oh, no.", 420, 380, "d1", { tx: 560, ty: 560 }); says("That is not a yes. Ask him.", 390, 390, "d2", { tx: 560, ty: 560, fill: LIME, max: 460 }); } },
  { len: 12.4, say: [["l3", .5, 3.31], ["b2", 4.4, 3.88], ["b3", 9, 2.88]], fx: [["tick", 3.8, .6], ["pop", 8.6]], draw(u) {
    wall("#BFE3E0"); const eat = u > 8.6;
    person("lena", 200, 1040, 1.12, { mood: eat ? "dead" : u > 4.2 ? "wide" : "ok", talk: speaking("l3"), ra: [84, 30], la: [30, 54], look: .6 });
    person("brad", 545, 1020, 1.2, { dir: -1, mood: eat ? "stars" : u > 4.2 ? "sad" : "grin", talk: speaking("b2") || speaking("b3"), ra: eat ? [40, -40 + Math.sin(u * 9) * 20] : [20, 80], look: .4, hold: eat ? () => { line([[-20, -30], [22, -34], [24, 4], [-22, 6]], 6, INK, "#FFF3E0"); line([[-20, -30], [22, -34], [23, -20], [-21, -16]], 5, INK, "#FF9DB0"); } : undefined });
    cake(368, 905, .62, eat ? "INTERES" : "INTERESTING", 66); if (eat) { g.fillStyle = "#BFE3E0"; blob(488, 890, 34, 60, "#BFE3E0", 0); }
    says("Is it a good interesting, or a no interesting?", 320, 380, "l3", { tx: 215, ty: 600, max: 540 }); says("Honestly? You lost me at “form.”", 430, 380, "b2", { tx: 545, ty: 566, max: 480 }); says("But I LOVE this cake!", 430, 400, "b3", { tx: 545, ty: 566, size: 70 }); } },
  { len: 3.3, say: [["n3", .4, 2.18, "So Lena baked the question."]], fx: [["wind", .2, 2.6]], draw(u) {
    kitchen(false); cat(640, 758, .85); person("lena", 215, 1040, 1.2, { mood: "ok", look: .9, ra: [96, -30 + Math.sin(u * 6) * 12], hold: () => { line([[-22, -60], [26, -52], [6, 16]], 6, INK, "#FF9DB0"); } }); cake(470, 700, .62, "…", 80); } },
  { len: 6.5, say: [["b4", 2.3, 3.12]], fx: [["swoosh", .1], ["pop", 1.8], ["yay", 2.2]], draw(u) {
    wall("#FFB3A1", "#E58D78"); const got = u > 1.8;
    person("brad", 500, 900, 1.35, { dir: -1, mood: got ? "stars" : "ok", talk: speaking("b4"), look: .2, la: got ? [-60, -100] : undefined }); person("lena", 190, 900, 1.22, { mood: got ? "joy" : "wide", look: .7, la: got ? [-50, -90] : undefined });
    if (got) confetti(u - 1.8); blob(360, 1010, 330, 175, "#fff", 10); blob(360, 985, 296, 150, "#FFF3E0", 9); words("ONE FORM?", 360, 935, 92); line([[90, 965], [360, 968], [630, 965]], 6, "#FF9DB0"); line([[360, 968], [360, 1132]], 6, "#FF9DB0");
    if (!got) words("YES", 220, 1065, 92, "#2E8B57"); else { blob(228, 1050, 98, 58, "#fff", 7); for (let i = 0; i < 5; i++) blob(170 + i * 28, 1062 + (i % 2) * 14, 6, 5, "#E9CFA6", 0); } words("NO", 485, 1065, 92, "#E5484D");
    says("YES! It’s a yes!", 380, 260, "b4", { tx: 500, ty: 395, fill: LIME, size: 80, max: 560, until: 6.4 }); } },
  { len: 6.3, say: [["n4", .5, 3.5]], fx: [["boom", 0]], draw: (u) => endCard(u, "“Interesting” is not an answer.", "Ask for one.", "lena", "#C9BFF7") },
]);
