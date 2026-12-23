/* "You're on mute": the best speech nobody heard. */
const TILE = [["brad", "#8CC4F5"], ["dana", "#FFC59B"], ["kenji", "#BFE3E0"], ["mei", "#FFD3DC"]];
/** The call. how: what each face is doing. */
function call(how, u) {
  g.fillStyle = "#23262F"; g.fillRect(0, 0, 720, 1280); words("SAVE THE COMPANY  ·  DAY 3", 360, 150, 46, "#fff");
  TILE.forEach(([who, col], i) => { const x = 30 + (i % 2) * 336, y = 210 + Math.floor(i / 2) * 420, o = how[who] ?? {}; g.save(); g.beginPath(); g.roundRect(x, y, 324, 400, 24); g.clip(); g.fillStyle = col; g.fillRect(x, y, 324, 400); person(who, x + 162, y + 610, 1.42, { look: 0, ...o }); g.restore(); box(x, y, 324, 400, null, o.talk ? 14 : 8, 24, o.talk ? LIME : INK); if (who === "mei") muted(x + 278, y + 354, .72); });
}
const { LEN, TRACK, frame } = play("mute", [
  { len: 4.3, say: [["n1", .5, 3.21, "Mei has the answer. She has had it since Tuesday."]], fx: [["pop", .2], ["ding", 1.4]], draw(u) {
    g.fillStyle = "#9FE0CB"; g.fillRect(0, 0, 720, 1280); person("mei", 360, 1640 - 380 * pop(u, .1), 1.85, { mood: u > 1.4 ? "grin" : "ok", look: 0, ra: [44, 20], la: [-20, 80], hold: () => { box(-44, -46, 104, 70, "#fff", 5, 5); words("ANSWER", 8, 2, 34); } }); big("YOU’RE", 190, 170, pop(u, .3)); big("ON MUTE", 345, 170, pop(u, .5)); } },
  { len: 9.1, say: [["b1", .5, 2.8], ["d1", 3.8, 2.56], ["n2", 6.8, 1.96, "This was her moment."]], fx: [["bell", 0], ["ding", 6.6]], draw(u) {
    call({ brad: { mood: "grin", talk: speaking("b1") }, dana: { mood: "dead", talk: speaking("d1") }, kenji: { mood: "sad" }, mei: u > 6.4 ? { mood: "stars", ra: [30, -110] } : { look: .6 } }, u);
    says("So! How do we save the company?", 330, 570, "b1", { tx: 200, ty: 455, max: 520 }); says("Nobody knows.", 430, 560, "d1", { tx: 530, ty: 455 }); } },
  { len: 9.8, say: [["n3", 5.9, 2.68, "It was the best speech of her life."]], fx: [["tick", .2, 5.4]], quiet: [0, 9.8], draw(u) {
    const p = Math.min(3, Math.floor(u / 1.9)); g.fillStyle = ["#FFD3DC", "#D9CFF2", "#1F2747", "#FFE3A3"][p]; g.fillRect(0, 0, 720, 1280);
    if (p === 1) { box(60, 230, 250, 260, "#fff", 10, 10); line([[90, 450], [150, 400], [200, 420], [285, 270]], 12, "#2E8B57"); line([[250, 268], [288, 266], [290, 306]], 12, "#2E8B57"); }
    if (p === 2) { g.fillStyle = "rgba(255,243,196,.35)"; g.beginPath(); g.moveTo(330, 0); g.lineTo(390, 0); g.lineTo(640, 1280); g.lineTo(80, 1280); g.fill(); }
    if (p === 3) { confetti(u - 5.7, 60); for (let i = 0; i < 2; i++) { const x = 130 + i * 440, f = Math.sin(u * 14 + i) * 30; line([[x - 60, 330 - f], [x - 20, 330], [x, 345], [x + 20, 330], [x + 60, 330 - f]], 9, INK, "#fff"); } }
    const a = Math.sin(u * 7) * 26; person("mei", 360, p === 3 ? 1190 : 1230, p === 3 ? 1.6 : 1.75, { look: 0, talk: u < 9, mood: p === 2 ? "sad" : "joy", ra: [[60, -20 + a], [-150 + 90, -110], [60, -90 + a / 2], [74, -110 + a]][p], la: [[-40, 60], [-70, -110], [-20, 40], [-74, -110 - a]][p], tilt: Math.sin(u * 3) * .08 });
    muted(630, 90, 1 + (u > 8.4 ? .35 * Math.abs(Math.sin(u * 7)) : 0)); } },
  { len: 5.2, say: [["b2", .8, 2.76]], fx: [["record", 0], ["thud", 4.5]], quiet: [0, 5.2], draw(u) {
    call({ brad: { mood: "grin", talk: speaking("b2") }, dana: { mood: "wide" }, kenji: { mood: "sad" }, mei: { mood: u > 2.8 ? "dead" : "wide" } }, u);
    says("Mei! You are on MUTE!", 330, 570, "b2", { tx: 200, ty: 455, max: 520, size: 72 }); const k = up(u, 4, 4.5); if (k > 0) { g.fillStyle = "#AEB6C2"; g.fillRect(0, 0, 720, 1280 * k); line([[0, 1280 * k], [360, 1280 * k], [720, 1280 * k]], 12); } } },
  { len: 11.9, say: [["n4", .6, 2.2, "Now, Mei lives on a lake."], ["d2", 4.4, 2.04], ["m1", 7.1, 1.7], ["b3", 9.3, 2.08]], fx: [["wind", 0, 4], ["bell", 3.3], ["ding", 9]], draw(u) { lake(u, { mood: u > 9.2 ? "joy" : "ok", talk: speaking("m1") }, u > 3.3);
    says("Mei. Just the headline.", 400, 420, "d2", { tx: 425, ty: 660, max: 520 }); says("Raise the price.", 330, 380, "m1", { tx: 330, ty: 590, fill: LIME, size: 80, max: 560 }); says("That is GENIUS!", 420, 420, "b3", { tx: 425, ty: 660, size: 70 }); } },
  { len: 6, say: [["m2", 3.4, 1.51]], fx: [["pop", .5]], quiet: [.3, 3.3], draw(u) { lake(u + 12, { mood: u > .6 ? "wide" : "ok", talk: speaking("m2"), dir: 1, look: 1 }, false);
    const y = 1010 - 170 * pop(u, .5) + Math.sin(u * 3) * 5; g.save(); g.beginPath(); g.rect(0, 0, 720, 965); g.clip(); line([[520, y + 260], [500, y + 40], [540, y - 60], [600, y - 70], [650, y + 40], [640, y + 260]], 9, INK, "#FF8A5C"); blob(552, y - 6, 17, 19, "#fff", 6); blob(u > 4.6 ? 552 : 547, y - 4, 6, 7, INK, 0); if (u < 3.2 && u > .9) blob(515, y + 42, 14, 6 + 13 * Math.abs(Math.sin(u * 13)), "#7A2230", 6); else line([[498, y + 48], [530, y + 44]], 7); g.restore(); line([[440, 975], [520, 962], [600, 976], [690, 964]], 8, "#fff");
    if (u > .9) muted(632, y - 110, .9); says("You are on mute.", 330, 400, "m2", { tx: 315, ty: 590, size: 74, max: 560, until: 5.9 }); } },
  { len: 6.3, say: [["n5", .5, 3.5]], fx: [["boom", 0]], draw: (u) => endCard(u, "Say the answer first.", "And check the button.", "mei", "#9FE0CB") },
]);
function lake(u, o, phone) {
  g.fillStyle = "#FFC59B"; g.fillRect(0, 0, 720, 1280); blob(560, 330, 80, 80, "#FF8A5C", 0); line([[-20, 800], [120, 560], [240, 700], [400, 520], [560, 710], [740, 590], [740, 820], [-20, 820]], 8, INK, "#7F9BC9"); g.fillStyle = "#4E8FC0"; g.fillRect(0, 800, 720, 480); line([[-10, 800], [360, 802], [730, 800]], 8);
  for (let i = 0; i < 9; i++) { const x = ((i * 131 + u * 18) % 860) - 70, y = 850 + (i * 53) % 370; line([[x, y], [x + 30, y - 7], [x + 64, y]], 6, "#A9DAF5"); }
  g.save(); g.translate(0, Math.sin(u * 1.6) * 7); person("mei", 270, 1015, 1.12, { sit: false, look: .8, ...o, ra: [70, 30], la: phone ? [30, 40] : [30, 62] }); line([[390, 798], [470, 640], [560, 600]], 8, "#6B4A2E"); line([[560, 600], [566, 780], [560, 930]], 3, "#fff");
  if (phone) { box(400, 690 + (u < 4.2 ? Math.sin(u * 60) * 4 : 0), 52, 92, INK, 6, 10); box(407, 700, 38, 70, LIME, 0, 5); }
  line([[70, 900], [120, 1040], [400, 1050], [490, 900], [280, 914]], 10, INK, "#B8622E"); line([[86, 940], [280, 952], [470, 940]], 6); g.restore();
}
