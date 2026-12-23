/* "The feedback sandwich": the message is in the middle, and he ate the bread. */
/** gap: how far the top is lifted. note: the thing in the middle. */
function sandwich(x, y, k, gap = 0, note = true, bite = false) {
  g.save(); g.translate(x, y); g.scale(k, k); blob(0, 78, 210, 26, "#fff", 8); box(-150, 20, 300, 56, "#E0A95B", 9, 20); words("GREAT SHOES", 0, 62, 40, "#7A4A17");
  if (note) { line([[-158, 14], [-110, 26], [-60, 12], [0, 26], [60, 12], [110, 26], [158, 14], [150, -4], [-150, -4]], 7, INK, "#7BC96F"); if (gap > 30) { box(-128, -30 - gap * .55, 256, 34 + gap * .5, "#fff", 8, 5); if (gap > 90) { words("FIX THE", 0, -10 - gap * .38, 46, "#E5484D"); words("REPORT", 0, 38 - gap * .38, 46, "#E5484D"); } } }
  g.translate(0, -gap); g.rotate(gap / 1400); line([[-152, 0], [-158, -44], [-90, -88], [0, -98], [90, -88], [158, -44], [152, 0]], 9, INK, "#E0A95B"); words("LOVE IT", 0, -28, 48, "#7A4A17"); if (bite) blob(150, -50, 40, 40, "#D9CFF2", 0); g.restore();
}
function desk(y = 1000) { box(60, y, 600, 40, "#C98B52", 9, 8); box(90, y + 36, 520, 190, "#B8793F", 9, 6); }
function toque(x, y, k) { g.save(); g.translate(x, y); g.scale(k, k); blob(-34, -40, 36, 34, "#fff", 7); blob(34, -40, 36, 34, "#fff", 7); blob(0, -58, 42, 38, "#fff", 7); box(-54, -34, 108, 48, "#fff", 7, 6); g.restore(); }
const { LEN, TRACK, frame } = play("sandwich", [
  { len: 4.4, say: [["n1", .7, 2.76, "Brad has some feedback. He made it himself."]], fx: [["pop", .2], ["ding", 2.4]], draw(u) {
    g.fillStyle = "#BFE8A8"; g.fillRect(0, 0, 720, 1280); const y = 1620 - 380 * pop(u, .1); person("brad", 360, y, 1.7, { mood: "grin", look: 0, ra: [30, 50], la: [-30, 50] }); toque(360, y - 1.7 * 420, 1.6); sandwich(360, 1010 + 500 * (1 - pop(u, .3)), 1); big("THE FEEDBACK", 170, 118, pop(u, .3)); big("SANDWICH", 310, 160, pop(u, .5)); } },
  { len: 13, say: [["b1", .8, 2.32], ["b2", 4.2, 1.53], ["b3", 6.7, 2.61], ["n2", 10.6, 1.7, "He heard the bread."]], fx: [["pop", .6], ["tick", 4, 1.7], ["pop", 6.5], ["ding", 9.4]], draw(u) {
    wall("#BFE3E0"); const mum = u > 3.9 && u < 6.4;
    person("arjun", 185, 1010, 1.18, { mood: u > 9.3 ? "stars" : mum ? "ok" : "joy", look: u > 9.3 ? 0 : .8, la: u > 9.3 ? [-50, -90] : undefined }); person("brad", 535, 1010, 1.2, { dir: -1, mood: mum ? "sad" : "grin", talk: speaking("b1") || speaking("b2") || speaking("b3"), look: mum ? -1.2 : .6, ra: mum ? [-16, -40] : [44, 0], tilt: mum ? .16 : 0 }); toque(535, 520, 1.05); desk(1010); sandwich(360, 930, .62, mum ? 40 : 0);
    says("I LOVE your energy!", 400, 370, "b1", { tx: 520, ty: 560, fill: LIME, max: 560, size: 70 }); says("the report is all wrong", 470, 450, "b2", { tx: 540, ty: 600, size: 40 }); says("And WOW! Great shoes!", 400, 370, "b3", { tx: 520, ty: 560, fill: LIME, max: 560, size: 70 }); } },
  { len: 16.6, say: [["a1", .7, 4.6], ["d1", 6.1, 1.63], ["a2", 8.6, 1.36], ["d2", 11.2, 2.08], ["a3", 14.9, 1.32]], fx: [["steps", 0, .6], ["record", 8.4], ["swoosh", 13.4], ["boom", 14]], quiet: [8.2, 14], draw(u) {
    wall("#D9CFF2", "#B9A9DD"); const lift = 150 * up(u, 13.4, 14);
    person("arjun", 185, 1010, 1.18, { mood: u > 13.9 ? "wide" : u > 8.2 ? "wide" : "stars", talk: speaking("a1") || speaking("a2") || speaking("a3"), look: .7, la: u < 5.5 ? [-50, -90] : undefined, tilt: u > 8.4 && u < 11 ? .14 : 0 });
    person("dana", 545, 1010, 1.2, { dir: -1, mood: "ok", talk: speaking("d1") || speaking("d2"), ra: u > 13.2 ? [70, -40 - lift * .5] : [38, 30], hold: u > 13.2 ? undefined : () => mug("#FF6F52"), look: .6 }); desk(1010); sandwich(360, 910, .74, lift, true, u < 13.2 && u > 1);
    says("Best meeting EVER! He loves my shoes!", 330, 370, "a1", { tx: 200, ty: 575, max: 520 }); says("What was in the middle?", 420, 390, "d1", { tx: 540, ty: 556, max: 520 }); says("There was a middle?", 320, 410, "a2", { tx: 200, ty: 580, max: 520 }); says("There is always a middle.", 420, 390, "d2", { tx: 540, ty: 556, max: 520 }); says("Oh, no.", 240, 440, "a3", { tx: 200, ty: 580, size: 80 }); } },
  { len: 13.7, say: [["a4", .7, 3.19], ["b4", 4.6, 3.5], ["a5", 8.8, 1.8], ["b5", 11.3, 1.51]], fx: [["steps", 0, .6], ["ding", 10.8], ["yay", 12.8]], draw(u) {
    wall("#BFE3E0"); person("arjun", 185, 1010, 1.18, { mood: u > 10.6 ? "joy" : "ok", talk: speaking("a4") || speaking("a5"), look: .8, ra: [50, 20], hold: () => { box(-24, -50, 70, 90, "#fff", 6, 4); for (let i = 0; i < 4; i++) line([[-10, -28 + i * 16], [32, -28 + i * 16]], 5, i === 1 && u < 10.6 ? "#E5484D" : "#AEB6C2"); } });
    person("brad", 545, 1010, 1.2, { dir: -1, mood: u > 11 ? "stars" : u > 4.4 ? "grin" : "wide", talk: speaking("b4") || speaking("b5"), ra: [36, 26], hold: mug, look: .6 }); desk(1010);
    says("About the report! What’s the ONE thing to fix?", 340, 380, "a4", { tx: 200, ty: 575, max: 530 }); says("The numbers! They’re from last year!", 410, 380, "b4", { tx: 535, ty: 556, max: 500 }); says("Fixed by noon!", 320, 420, "a5", { tx: 200, ty: 580, size: 72 }); says("I LOVE it!", 460, 430, "b5", { tx: 535, ty: 556, size: 80, fill: LIME }); } },
  { len: 9.8, say: [["a6", 1.4, 2.16], ["b6", 4.7, 3.33]], fx: [["record", .2], ["swoosh", 4], ["yay", 8.1]], quiet: [0, 8], draw(u) {
    wall("#BFE3E0"); const lift = 130 * up(u, 4, 4.5), ok = u > 8; if (ok) confetti(u - 8);
    person("arjun", 185, 1010, 1.18, { mood: ok ? "joy" : "dead", talk: speaking("a6"), look: 1, lean: ok ? 0 : .1, ra: ok ? [50, -90] : [62, -40], hold: ok ? undefined : () => { blob(0, -20, 36, 36, "rgba(207,239,255,.7)", 8); line([[0, 18], [0, 56]], 11, "#8A6B45"); } });
    person("brad", 545, 1010, 1.2, { dir: -1, mood: ok ? "joy" : "grin", talk: speaking("b6"), ra: ok ? [50, -90] : [66, -30 - lift * .5], look: .5 }); toque(545, 520, 1.05); desk(1010); sandwich(368, 922, .66, lift, false);
    says("What is in the MIDDLE?", 320, 400, "a6", { tx: 215, ty: 575, max: 540 }); says("Nothing! That one is ALL BREAD!", 400, 370, "b6", { tx: 520, ty: 556, fill: LIME, max: 500 }); } },
  { len: 6.6, say: [["n3", .5, 3.48]], fx: [["boom", 0]], draw: (u) => endCard(u, "The message is in the middle.", "Lift the bread.", "arjun", "#BFE8A8") },
]);
