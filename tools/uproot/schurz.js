/* Carl Schurz (1829-1906): how he learned English. The facts are his own, from The Reminiscences of Carl Schurz, volume two. */
const { AT, NEXT, LEN, END } = lay([["a", .15, .5], ["b", 0, .7], ["c", .35, .55], ["d", .1, .35], ["e", 0, .6], ["f", .1, .4], ["g", 0, .45], ["h", 0, .4], ["i", 0, .3], ["j", 0, .8], ["k", .4, .7], ["l", .1, .8], ["m", .35, .4], ["n", 0, .4], ["o", 0, .8]], 4.6);
const B1 = [[0, 230], [0, 200], [0, 244], [0, 170], [0, 226], [0, 120]], B2 = [[0, 244], [0, 180], [0, 214], [0, 236], [0, 150], [0, 190]];
const cut = (...ids) => ids.map((i) => AT[i] - .3), [cC, cD, cF, cK, cL, cM] = cut("c", "d", "f", "k", "l", "m");
function scene(t) {
  if (t < cC) { // the senator, and the day he landed
    const b = AT.b - .15, night = t > b; ground(night ? "#33363D" : LIME);
    if (!night) { pic("capitol", 440, 1235, 640, { inn: -1, wob: .002 }); pic("schurz-senate", 170, 1262, 780, { inn: -1 }); }
    else { pic("harbor", 360, 1090, 400, { inn: b, from: "right", wob: .002 }); waves(1050, "#1B1D22", 1); pic("schurz-boat", 360, 1262, 800, { inn: b + .1, from: "left" }); if (t > AT.b + SEC.b * .55) strip("...?", 585, 560, 92, { inn: AT.b + SEC.b * .55, tilt: .05 }); }
    say("a", [["THIS MAN BECAME", 0], ["A US SENATOR.", 0]], 170, 92); say("b", [["THE DAY HE LANDED,", 0], ["HE COULDN’T HOLD", 1], ["A CONVERSATION", 1], ["IN ENGLISH.", 1]], 130, 76);
  } else if (t < cD) { // the crossing
    const u = t - cC; ground("#B9BDC4"); g.save(); shade(20, 6, .15); g.fillStyle = CREAM; g.beginPath(); g.arc(590, 640, 80, 0, 7); g.fill(); g.restore(); waves(1010, "#5C6068", 0, 12);
    pic("ship", 90 + u * 62, 1090, 530, { inn: -1, tilt: Math.sin(t * 1.6) * .035, dy: Math.sin(t * 1.9) * 12 }); waves(1060, "#33363D", 2); waves(1150, INK, 4);
    say("c", [["CARL SCHURZ", 1], ["BORN IN GERMANY", 0], ["23 YEARS OLD", 0], ["28 DAYS AT SEA", 0]], 140, 84);
  } else if (t < cF) { // the newspaper
    ground("#E3DFD2"); g.fillStyle = "#C9C4B4"; g.fillRect(0, 1130, W, 150); const gone = AT.d + SEC.d * .5;
    if (t < gone + .6) { const q = ease((t - gone) / .6); g.save(); g.translate(360 - q * 620, 800 + q * 300); g.rotate(-.06 - q * 1.2); sheet(0, 0, 330, 440, INK, { id: 5 }, () => { g.fillStyle = LIME; g.fillRect(-165, -220, 26, 440); type(70); g.textAlign = "center"; g.fillStyle = CREAM; g.fillText("GRAMMAR", 14, -60); g.fillStyle = GREY; g.fillRect(-70, -20, 170, 10); g.fillRect(-40, 6, 110, 10); }); g.restore(); }
    pic("schurz-read", 400, 1235, 760, { inn: gone + .1, from: "right" });
    say("d", [["HE NEVER BOUGHT", 0], ["A GRAMMAR BOOK.", 0], ["HE READ A NEWSPAPER.", 1]], 140, 80);
    const e = AT.e, d = SEC.e; if (t > e - .05) { strip("THE PHILADELPHIA LEDGER", 360, 130, 72, { inn: e, col: INK, ink: CREAM, tilt: -.01 }); strip("EVERY DAY. FRONT TO BACK.", 360, 222, 68, { inn: e + d * .24, col: LIME, tilt: .01 }); strip("THE NEWS", 165, 330, 66, { inn: e + d * .52, tilt: -.05 }); strip("THE OPINIONS", 480, 345, 66, { inn: e + d * .66, tilt: .04 }); strip("EVEN THE ADS", 330, 440, 72, { inn: e + d * .82, col: LIME, tilt: -.02 }); }
  } else if (t < cK) { // there and back
    const two = AT.g - .15; ground(t < two ? "#33363D" : "#2A2C32");
    if (t < two) { pic("schurz-write", 360, 1230, 640, { inn: cF, from: "down" }); say("f", [["THEN HE DID", 0], ["SOMETHING SMART.", 1]], 200, 100); }
    else {
      const g1 = AT.g, h1 = AT.h, i1 = AT.i, side = ease((t - i1) / .5), o = AT.j + .1;
      if (t < i1 + .6) { g.globalAlpha = 1 - side; page(545, 740, 1.02, "GERMAN", TAN, { inn: g1 + SEC.g * .5, tilt: .05, from: [500, 0], bars: B2 }); g.globalAlpha = 1; }
      page(185, 740 - 60 * side, 1.02 + side * .08, "ENGLISH", CREAM, { inn: two, tilt: -.03 * (1 - side), from: [-500, 0], bars: B1 });
      page(t < i1 ? 365 : 365 + 175 * side, 1040 - 360 * side, 1.02 + side * .08, "HIS ENGLISH", CREAM, { inn: h1 + .3, tilt: .03 * (1 - side), bars: B1.map(([a, w], i) => (i === 1 ? [a, 156] : i === 3 ? [a, 224] : i === 4 ? [a, 190] : [a, w])), odd: [[1, 0, 156, o + .5], [3, 0, 224, o + 1.1], [4, 0, 190, o + 1.7]] });
      pic("schurz-write", 360, 1330, 430, { inn: i1 + .15 });
      say("g", [["HE TOOK GOOD ENGLISH,", 0], ["WROTE IT IN GERMAN,", 1]], 150, 80); say("h", [["THEN TURNED IT", 0], ["BACK INTO ENGLISH.", 1]], 150, 84); say("i", [["AND LAID THE TWO", 0], ["SIDE BY SIDE.", 1]], 150, 88); say("j", [["EVERY PLACE THEY", 0], ["DIDN’T MATCH, HE", 0], ["LEARNED SOMETHING.", 1]], 140, 84);
    }
  } else if (t < cL) { // Chicago
    ground(LIME); g.fillStyle = "#B7DE2C"; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(360, 760); const a = -2.9 + i * .45; g.lineTo(360 + Math.cos(a) * 1300, 760 + Math.sin(a) * 1300); g.lineTo(360 + Math.cos(a + .2) * 1300, 760 + Math.sin(a + .2) * 1300); g.fill(); }
    pic("schurz-speak", 380, 1190, 740, { inn: cK, dy: jig(3, 2) }); pic("crowd", 360, 1300, 400, { inn: cK + .2, wob: .003, dy: jig(9, 3) });
    say("k", [["SIX YEARS LATER:", 0], ["A SPEECH IN CHICAGO.", 0], ["IN ENGLISH.", 1]], 130, 82); strip("1858", 110, 520, 74, { inn: AT.k + .5, col: INK, ink: LIME, tilt: -.08 });
  } else if (t < cM) { // the Senate
    ground("#33363D"); pic("capitol", 440, 1200, 600, { inn: cL, from: "up", wob: .002 }); g.fillStyle = INK; g.fillRect(0, 1195, W, 90); pic("schurz-senate", 170, 1262, 740, { inn: cL + .25 });
    say("l", [["TEN YEARS AFTER THAT:", 0], ["THE US SENATE.", 0], ["THE FIRST SENATOR", 1], ["BORN IN GERMANY.", 1]], 120, 80); strip("1869", 600, 545, 74, { inn: AT.l + .6, col: LIME, tilt: .08 });
  } else if (t < END - .1) { // you
    ground("#E3DFD2"); pic("you", 385, 1290, 660, { inn: cM });
    strip("YOUR TURN", 360, 120, 104, { inn: AT.m, col: LIME, tilt: -.015 }); const m = AT.m, d = SEC.m, step = (n, a, b, y, inn) => { if (t < inn) return; strip(a, 402, y, 60, { inn, tilt: .006 }); if (b) strip(b, 402, y + 66, 60, { inn: inn + .15, tilt: -.006 }); strip(String(n), 50, y + (b ? 33 : 0), 74, { inn, col: INK, ink: LIME, tilt: -.06 }); };
    step(1, "TAKE ONE GOOD WORK EMAIL.", "PUT IT IN YOUR LANGUAGE.", 232, m + d * .2); step(2, "TOMORROW, TURN IT BACK.", "", 392, AT.n + .1); step(3, "COMPARE.", "", 480, AT.n + SEC.n * .72); strip("THE GAP IS YOUR NEXT LESSON.", 360, 585, 66, { inn: AT.o, col: LIME, tilt: .01 });
  } else { // the end card
    const u = END; ground(INK); g.save(); g.fillStyle = LIME; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 640); g.lineTo(0, 700); g.fill(); g.restore(); pic("schurz-boat", 360, 672, 560, { inn: u - .05, from: "up", wob: .004 });
    strip("CARL SCHURZ", 360, 760, 104, { inn: u + .15, tilt: -.012 }); strip("UPROOTED 1852", 360, 860, 66, { inn: u + .3, col: LIME, tilt: .012 });
    type(44, 600); g.textAlign = "center"; g.fillStyle = CREAM; g.fillText("Continue learning more at", 360, 1000); type(68); g.fillStyle = LIME; g.fillText("uprootersclub.com", 360, 1068); type(28, 500); g.fillStyle = "#A9ACB2"; g.fillText("From his memoirs and public records. Pictures are illustrations.", 360, 1150);
  }
}
const FX = [["thud", AT.a], ["swoosh", AT.b - .3], ["wind", cC, 5], ["swoosh", AT.d + SEC.d * .5], ["flap", AT.e], ["pop", AT.e + SEC.e * .52], ["pop", AT.e + SEC.e * .66], ["pop", AT.e + SEC.e * .82], ["swoosh", AT.g], ["swoosh", AT.h + .2], ["swoosh", AT.i], ["ping", AT.j + .6], ["ping", AT.j + 1.2], ["ping", AT.j + 1.8], ["swoosh", cK], ["thud", cL + .3], ["pop", AT.m + 1], ["pop", AT.n + .1], ["pop", AT.n + SEC.n * .72], ["ding", AT.o], ["thud", END]];
