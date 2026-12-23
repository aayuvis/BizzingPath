/* "How are you?": Brad said hello. Arjun answered the question. */
/** X: how much longer Dana's advice runs than its drawing; Y: Arjun's last word. The scenes after them wait. */
const X = SEC.a22 + SEC.d11 + 1.3, Y = SEC.a12 + 1.1;
/** In the hall Arjun asks first, and Brad says always. H: how long the drawing waits for them. */
const Q1 = 9.8, Q2 = Q1 + SEC.a21 + .3, Q3 = Q2 + SEC.b21 + .4, H = Q3 + SEC.a23 - 12.6;
/** The elevator waits twice: for Arjun's goodbye, and for Brad, who has to know. */
const G = SEC.a32 + .3, W = SEC.b31 + .3, late = (at) => at + H + (at > 19.8 ? G : 0) + (at > 22.4 ? W : 0), LEN = late(62.2) + X + Y + 4.4;
/** Who speaks, from when, how long, the recording; the narrator's words are written on the picture. s: effects. */
const LINES = [["brad", 6.3, 2.69, "b1"], ["arjun", Q1, SEC.a21, "a21"], ["brad", Q2, SEC.b21, "b21"], ["arjun", Q3, SEC.a23, "a23"], ...[["arjun", 16.4, 2.78, "a2"], ["arjun", 22.5, 2.4, "a3"], ["arjun", 30.5, 1.44, "a4"], ["brad", 39, 2.76, "b2"],
  ["dana", 44.5, 1.85, "d1"], ["dana", 46.9, 2.28, "d2"], ["brad", 51.3 + X, 2.28, "b3"], ["arjun", 54 + X, 1.06, "a5"], ["brad", 56.5 + X, 3.7, "b4"], ["narrator", 13.2, 2.11, "n2", "Nobody had ever answered before."], ["narrator", 33.6, 2.16, "n4", "Finally, silence."],
  ["arjun", 49.7, SEC.a22, "a22"], ["dana", 50.2 + SEC.a22, SEC.d11, "d11"], ["arjun", 60.9 + X, SEC.a12, "a12"]].map(([w, at, ...l]) => [w, late(at), ...l]), ["arjun", late(19.75) + .1, SEC.a32, "a32"], ["brad", late(22.35) + .1, SEC.b31, "b31"], ["narrator", .5, 4.34, "n1", "This is Brad. He is about to say hello."]];
const TRACK = {
  voices: LINES.map(([, at, d, clip]) => [`how-are-you-${clip}`, at, d]),
  s: [["pop", .2], ["steps", 5.1, 1.2], ["ding", 9.5], ["thud", 12.9], ["steps", 16, 3.4], ["ding", 19.9], ["thud", 21.2], ["ding", 25], ["wind", 25.5, 7], ["tick", 35.6, 3.2], ["bell", 38.1], ["yay", 42.1], ["steps", 43.7, .9], ["steps", 50.3 + X, 1], ["ding", 55 + X], ["ding", 61 + X + SEC.a12], ["boom", 62.3 + X + Y]].map(([k, at, d]) => [k, at > 12 ? late(at) : at, d]),
};
const on = (clip) => LINES.some(([, at, d, c]) => c === clip && R > at && R < at + d);
function frame(t) {
  R = t; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 720, 1280);
  /* while the drawing waits, its clock swings between two still moments: the lines live and nobody moves on */
  T = t = t < 12 ? t : t < 12.6 + H ? 11.8 + Math.abs(((t - 12 + .2) % 1.2) - .6) : t - H;
  const wait = (at, d, w) => { if (t > at) t = T = t < at + d ? at - w + Math.abs(((t - at + w) % (2 * w)) - w) : t - d; };
  wait(19.8, G, .08); wait(22.4, W, .4);
  const F = 62.2 + X; if (t > 50.2 + X) T = t - X - (t > F + Y ? Y : 0);
  (t < 5 ? title : t < 15.9 ? hall : t < 19.7 ? chase : t < 25.4 ? elevator : t < 33 ? car : t < 43.6 ? night : t < 50.2 + X ? advice : t < F + Y ? again : end)();
  t = R;
  for (const [, at, d, , text] of LINES) if (text && t > at - .05 && t < at + d + .25) caption(text);
}
function title() {
  g.fillStyle = "#8CC4F5"; g.fillRect(0, 0, 720, 1280);
  person("brad", 360, 1640 - 380 * back(span(.1, .8)), 1.9, { mood: "grin", la: [-62, 30], ra: [74, -90 + Math.sin(T * 12) * 22], look: 0 });
  g.save(); g.translate(360, 205); const k = back(span(.35, .75)); g.scale(k, k); g.rotate(-.04); words("HOW ARE", 0, 0, 170); words("YOU?", 0, 160, 170); g.restore();
}
function office(wall = "#BFE3E0", slide = 0) {
  room(wall, "#E8D9BE", 940);
  for (let i = -1; i < 4; i++) { const x = ((i * 420 - slide) % 1680 + 1680) % 1680 - 420; box(x + 40, 330, 170, 230, "#fff", 9, 8); words(["TEAM", "GROWTH", "WINNING", "MORE TEAM"][((i + 1) % 4 + 4) % 4], x + 125, 458, 36); line([[x + 330, 900], [x + 330, 760], [x + 300, 700]], 8, "#3F8F5B"); line([[x + 330, 760], [x + 365, 690]], 8, "#3F8F5B"); box(x + 295, 850, 70, 88, "#FF6F52", 8, 8); }
}
function hall() {
  office();
  const stuck = T > 12.7, away = 40 * ease(span(8.7, 9.6)), bx = 800 - 300 * ease(span(5, 6.2)) + away;
  person("arjun", 200, 1030, 1.12, { mood: T > 9.2 ? "grin" : "ok", talk: on("a21") || on("a23"), ra: on("a21") || on("a23") ? [30 + Math.sin(R * 9) * 16, 20] : undefined, look: .5 });
  person("brad", bx, 1010, 1.2, { dir: T > 8.9 && T < 10.4 ? 1 : -1, walk: T < 6.2 || (T > 8.7 && T < 9.7), mood: stuck || on("a23") && R > Q3 + 1 ? "wide" : "grin", twitch: stuck, talk: on("b1") || on("b21"), ra: [36, 26], hold: mug });
  bubble("Hey! How are you?", 430, 400, 6.3, 9.2, { tx: 480, ty: 560 });
  const k = T; T = R; // these three wait for the voices
  bubble("Thank you for asking! Do you have a MINUTE?", 300, 390, Q1, Q2 - .05, { tx: 205, ty: 596, max: 500 });
  bubble("For you? ALWAYS!", 440, 400, Q2, Q3 - .1, { tx: 520, ty: 560, size: 72, fill: LIME });
  bubble("Good. So. My KNEE.", 300, 420, Q3, Q3 + SEC.a23 + .4, { tx: 205, ty: 596, max: 460, size: 70 }); T = k;
}
function chase() {
  office("#BFE3E0", (T - 15.9) * 620);
  person("brad", 520, 1010, 1.2, { walk: true, mood: "wide", ra: [44, 10], hold: mug, look: .9 });
  person("arjun", 215, 1030, 1.12, { walk: true, mood: "joy", talk: on("a2"), ra: [54, -20 + Math.sin(T * 8) * 20] });
  bubble("It began in 2009.", 280, 420, 16.4, 19.5, { tx: 215, ty: 596, size: 70 });
}
function elevator() {
  room("#E9DDF7", "#C9B6E2", 1010);
  const shut = T < 21.2 ? .86 * ease(span(19.9, 21.2)) : .86 * (1 - ease(span(21.6, 22.2))), inside = T > 21.9;
  g.save(); g.beginPath(); g.rect(120, 330, 480, 690); g.clip();
  g.fillStyle = "#FFE3A3"; g.fillRect(120, 330, 480, 690); line([[120, 960], [360, 962], [600, 960]], 8);
  person("arjun", inside ? 475 : 360, 1010, 1.05, { dir: inside ? -1 : 1, mood: T < 21.2 ? "grin" : inside ? "joy" : "wide", talk: on("a32") || on("a3"), look: inside ? .7 : .1, ra: on("a32") ? [44, -80] : on("a3") ? [50, -20 + Math.sin(R * 8) * 14] : undefined });
  if (inside) person("brad", 245, 1000, 1.12, { mood: on("b31") ? "wide" : "stars", talk: on("b31"), look: .8, ra: [36, 26], hold: mug });
  for (const e of [-1, 1]) { const x = e < 0 ? 120 - 240 + 240 * shut : 600 - 240 * shut; box(x, 330, 240, 700, "#AEB6C2", 9, 4); line([[x + (e < 0 ? 205 : 35), 620], [x + (e < 0 ? 205 : 35), 740]], 7, "#7C8696"); }
  g.restore(); box(120, 330, 480, 690, null, 14, 6); box(310, 245, 100, 58, INK, 0, 10); words(T < 24.9 ? "4" : "3", 360, 292, 52, LIME);
  if (T > 21 && T < 21.9) { const x = 360 * ease(span(21, 21.25)); line([[-20, 830], [x - 90, 820], [x - 10, 810]], 40, INK); line([[-20, 830], [x - 90, 820], [x - 10, 810]], 24, CAST.brad.shirt); blob(x, 810, 30, 28, CAST.brad.skin); }
  bubble("Then the other knee got JEALOUS!", 380, 200, 22.5, 25.3, { tx: 465, ty: 600, max: 520, fill: LIME });
  const k = T; T = R; bubble("My elevator is here. Have a good day, Brad.", 350, 200, late(19.75) + .1, late(19.75) + .35 + SEC.a32, { tx: 360, ty: 610, max: 520 });
  bubble("Wait. What about the OTHER knee?", 340, 200, late(22.35) + .1, late(22.35) + .25 + SEC.b31, { tx: 250, ty: 580, max: 520 }); T = k;
}
function car() {
  const s = T * 420; g.fillStyle = "#FFC59B"; g.fillRect(0, 0, 720, 1280); blob(540, 420, 70, 70, "#FF8A5C", 8);
  for (let i = 0; i < 7; i++) { const x = ((i * 190 - s * .25) % 1330 + 1330) % 1330 - 190, h = 180 + (i * 97) % 190; box(x, 850 - h, 150, h + 20, ["#B98AA8", "#A57C9E", "#C79AA9"][i % 3], 7, 4); for (let k = 0; k < 6; k++) box(x + 28 + (k % 2) * 56, 875 - h + Math.floor(k / 2) * 52, 32, 28, "#FFE9A8", 0, 3); }
  g.fillStyle = "#5B5F6B"; g.fillRect(0, 860, 720, 420); line([[-10, 860], [360, 861], [730, 860]], 9);
  for (let i = 0; i < 5; i++) { const x = ((i * 220 - s) % 1100 + 1100) % 1100 - 200; line([[x, 1070], [x + 110, 1070]], 14, "#FFE9A8"); }
  g.save(); g.translate(0, Math.sin(T * 17) * 3);
  line([[60, 940], [70, 800], [170, 780], [235, 560], [500, 560], [585, 775], [670, 810], [672, 940], [360, 946]], 11, INK, "#4F86E0"); line([[200, 780], [252, 592], [355, 592], [355, 780]], 8, INK, "#DFF1F7"); line([[385, 780], [385, 592], [485, 592], [555, 780]], 8, INK, "#DFF1F7");
  for (const [k, x, o] of [["arjun", 285, { mood: "joy", talk: on("a4"), look: .9 }], ["brad", 455, { mood: "stars", look: -.6 }]]) { g.save(); g.beginPath(); g.rect(200, 470, 360, 306); g.clip(); g.translate(x, 716); g.scale(.78, .78); head(CAST[k], 0, 0, o); g.restore(); }
  blob(660, 850, 16, 22, "#FFE9A8", 7);
  for (const x of [185, 550]) { blob(x, 945, 66, 66, INK, 0); blob(x, 945, 28, 28, "#C9CED6", 0); const a = T * 14; line([[x - Math.cos(a) * 24, 945 - Math.sin(a) * 24], [x + Math.cos(a) * 24, 945 + Math.sin(a) * 24]], 6); }
  g.restore();
  bubble("And my landlord has a theory!", 330, 330, 30.5, 32.8, { tx: 290, ty: 625, max: 480 });
}
function night() {
  room("#2B3560", "#1F2747", 980); const lit = T > 38.2;
  box(430, 230, 210, 260, "#141B3A", 10, 8); blob(570, 310, 34, 34, "#FFF3C4", 0); for (let i = 0; i < 6; i++) blob(455 + (i * 53) % 170, 260 + (i * 71) % 200, 4, 4, "#fff", 0);
  box(70, 640, 60, 460, "#8A5A3B", 9, 14); box(90, 850, 570, 180, "#8A5A3B", 9, 12); box(120, 760, 190, 100, "#fff", 9, 34);
  g.save(); g.translate(225, 745); g.rotate(-.12); head(CAST.brad, 0, 0, { mood: T < 37.4 ? "dead" : "wide", talk: on("b2"), look: T > 42 ? .9 : .2 }); g.restore();
  line([[205, 850], [330, 806], [480, 830], [600, 800], [668, 850], [672, 1000], [420, 1010], [190, 1000]], 9, INK, "#5C9DE8");
  if (T < 37.2) for (let i = 0; i < 3; i++) { const p = (T * .5 + i / 3) % 1; g.globalAlpha = 1 - p; words("z", 310 + p * 90, 650 - p * 190, 50 + p * 50, "#fff"); g.globalAlpha = 1; }
  if (lit) { line([[330, 900], [350, 830], [322, 780]], 12); box(300, 700, 44, 84, INK, 5, 9); box(306, 708, 32, 66, LIME, 0, 5); }
  bubble("What happened to the knee?", 330, 480, 39, 42, { tx: 250, ty: 655, max: 440 });
  if (T > 42) { const k = back(span(42, 42.35)); g.save(); g.translate(505, 640); g.scale(k, k); blob(0, 0, 168, 168, LIME, 11); g.translate(0, 14); g.scale(1.15, 1.15); head(CAST.arjun, 0, 0, { mood: "stars", look: -.3 }); g.restore(); }
}
function advice() {
  room("#D9CFF2", "#B9A9DD", 960);
  person("arjun", 215, 1050, 1.15, { mood: T > 50.3 + SEC.a22 ? "grin" : on("a22") ? "ok" : T > 48.9 ? "joy" : T > 45.6 ? "wide" : "ok", talk: on("a22"), look: .8 });
  person("dana", 860 - 350 * ease(span(43.6, 44.5)), 1050, 1.2, { dir: -1, walk: T < 44.5, talk: on("d1") || on("d2") || on("d11"), ra: [38, 30], hold: () => mug("#FF6F52"), la: T > 46.8 ? [-70, 10] : undefined });
  bubble("“How are you” just means hello.", 370, 360, 44.5, 46.7, { tx: 505, ty: 548, max: 520 });
  bubble("Say: “Good! You?”", 380, 400, 46.9, 49.5, { tx: 505, ty: 548, fill: LIME, size: 76, max: 560 });
  bubble("Where I grew up, you ask, and you STAY for the answer. What do I ask here?", 320, 390, 49.7, 49.9 + SEC.a22, { tx: 230, ty: 600, max: 560, size: 58 });
  bubble("Ask TWICE.", 420, 400, 50.2 + SEC.a22, 50.2 + X, { tx: 505, ty: 548, fill: LIME, size: 90, max: 560 });
}
function again() {
  office("#FFE3A3");
  const sad = T > 55.6, close = T > 56.4 ? 60 * ease(span(56.4, 57)) : 0;
  person("brad", 800 - 290 * ease(span(50.2, 51.3)) - close, 1010, 1.2, { dir: -1, walk: T < 51.3, mood: sad ? "sad" : "grin", talk: on("b3") || on("b4"), tilt: sad ? .12 : 0, ra: sad ? [14, 100] : [36, 26], la: on("b4") ? [-50, -20 + Math.sin(T * 6) * 20] : undefined, hold: sad ? undefined : mug });
  person("arjun", 200, 1030, 1.12, { mood: T > 60.7 ? "joy" : T > 57.8 ? "wide" : T > 53.6 ? "joy" : "ok", talk: on("a5") || on("a12"), ra: T > 53.9 && T < 55.6 ? [56, -70] : T > 60.8 ? [76, -30] : undefined, look: .8 });
  bubble("Hey! How are you?", 430, 400, 51.3, 53.8, { tx: 480, ty: 560 });
  bubble("Good! You?", 240, 440, 54, 55.8, { tx: 205, ty: 596, fill: LIME, size: 76 });
  bubble("Well… it’s my knee.", 430, 390, 56.5, 60.6, { tx: 445, ty: 560, size: 70 });
  bubble("Walk with me, Brad. I know a LOT about knees.", 340, 390, 60.9, 62.1 + Y, { tx: 215, ty: 590, max: 560, fill: LIME });
}
function end() {
  g.fillStyle = INK; g.fillRect(0, 0, 720, 1280);
  const a = back(span(62.4, 62.8)), b = back(span(64.8, 65.2));
  g.save(); g.translate(56, 400); g.scale(a, a); words("“How are you?” is hello.", 0, 0, 96, "#fff", "left", 700, 600); g.restore();
  g.save(); g.translate(56, 670); g.scale(b, b); words("“Good, you?” is hello back.", 0, 0, 108, LIME, "left", 700, 600); g.restore();
  if (T > 66) words("UPROOTERS CLUB", 56, 1130, 54, "#fff", "left");
  blob(590, 1130, 130, 130, "#8CC4F5", 0); person("brad", 590, 1290 - 60 * ease(span(65.6, 66)), .8, { mood: "grin", ra: [40, -90 + Math.sin(T * 12) * 20], dir: -1 });
}
