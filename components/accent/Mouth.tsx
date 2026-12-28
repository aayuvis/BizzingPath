/**
 * A mouth, cut in half and seen from the side, with the lips from the front.
 * Everything is drawn from one Frame: jaw, lips, tongue, the soft roof, the voice and the air.
 */
import { useId } from "react";
import type { Frame } from "@/lib/accent/mouth";

type P = [number, number];
/** A smooth line through points. */
function curve(p: P[]): string {
  let d = "";
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
}
// soft on purpose: one warm family, no bone, no raw red, nothing near black
const LIP = "#D98A84", FLESH = "#E2AA92", IN = "#7A4A4C", TEETH = "#FFFBF4", TONGUE = "#EE9A98", GUM = "#E3A097";

/** Colours shared by both drawings; ids are per drawing, so two on a page do not clash. */
function Paint({ id }: { id: string }) {
  const stops = (n: string, dir: Record<string, string>, c: [string, string, number?][]) => (
    <linearGradient id={id + n} gradientUnits="userSpaceOnUse" {...dir}>{c.map(([at, color, o]) => <stop key={at} offset={at} stopColor={color} stopOpacity={o ?? 1} />)}</linearGradient>
  );
  return (
    <>
      {stops("skin", { x1: "20", y1: "0", x2: "400", y2: "80" }, [["0", "#E8B796"], [".5", "#D9A080"], ["1", "#B97F62"]])}
      {stops("tongue", { x1: "0", y1: "110", x2: "0", y2: "310" }, [["0", "#F6AEA9"], [".5", "#EC9593"], ["1", "#D58382"]])}
      {stops("lip", { x1: "60", y1: "0", x2: "106", y2: "0" }, [["0", "#E59C94"], ["1", "#D08079"]])}
      {stops("in", { x1: "74", y1: "0", x2: "118", y2: "0" }, [["0", IN, 0], ["1", IN]])}
    </>
  );
}

export function MouthSide({ f, className = "", label }: { f: Frame; className?: string; label: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const { jaw: j, tongue, round: r, shut, bite, nose, under } = f.shape;
  const out = 15 * r;
  const upY = 150 + 6 * shut + 3 * r;
  const upX = 80 - out;
  const loX = 82 - out + 13 * bite;
  const open = 180 + j * 0.95;
  const loY = open + (174 - open) * Math.max(shut, bite * 1.02) + (176 + j * 0.3 - open) * r * 0.85 * (1 - shut) - 7 * shut;
  const [t, b, fr, d, k] = tongue as P[];
  const base: P = [148 + under * 14, 214 + j * 0.75];
  const tip: P = [t[0] - 5, t[1] + 7];
  // under the tip, round it, along the top to the throat
  const top = curve([base, [t[0] + 16 + under * 12, t[1] + 16], tip, t, b, fr, d, k, [303, 214], [306, 300]]);
  // the soft roof: up and shut for speech, down for the nose
  const v: P[] = [[250, 97], [282 - 2 * nose, 101 + 16 * nose], [318 - 18 * nose, 108 + 34 * nose], [312 - 14 * nose, 128 + 38 * nose]];
  const soft = `M250 82L250 97${curve(v)}C${318 - 6 * nose} ${120 + 38 * nose} ${330 - 10 * nose} ${104 + 30 * nose} ${300 - 6 * nose} ${88 + 14 * nose}C280 80 262 80 250 82Z`;
  const floor = `C250 ${270 + j * 0.3} 190 ${246 + j * 0.7} 150 ${214 + j}C136 ${206 + j} 122 ${204 + j} 104 ${200 + j}`;
  const airway = `M100 130L122 120L150 97L200 85L250 87L336 96L338 400H308L306 262${floor}Z`;
  const noseway = "M52 106C74 92 84 60 118 40C170 18 262 20 306 44C330 58 338 84 338 122H318L250 84C200 74 150 88 112 106C92 114 66 114 52 106Z";
  return (
    <svg viewBox="0 -84 404 424" className={className} preserveAspectRatio="xMidYMid meet" role="img" aria-label={label}>
      <defs>
        <Paint id={id} />
        <linearGradient id={id + "x"} x1="0" x2="1"><stop offset=".72" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
        <linearGradient id={id + "y"} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#000" /><stop offset=".14" stopColor="#fff" /><stop offset=".86" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
        <mask id={id + "a"} maskUnits="userSpaceOnUse" x="0" y="-84" width="404" height="424"><rect y="-84" width="404" height="424" fill={`url(#${id}x)`} /></mask>
        <mask id={id + "b"} maskUnits="userSpaceOnUse" x="0" y="-84" width="404" height="424"><rect y="-84" width="404" height="424" fill={`url(#${id}y)`} /></mask>
      </defs>
      <g mask={`url(#${id}a)`}><g mask={`url(#${id}b)`}>
        {/* the face: forehead, nose, upper lip; then chin and neck, which swing with the jaw */}
        <path d="M74 -90C66 -74 62 -62 66 -52C74 -40 80 -32 76 -18C68 10 44 46 28 74C20 88 28 100 44 104C54 108 62 108 68 112C74 118 66 126 66 138L110 170L410 190V-90Z" fill={`url(#${id}skin)`} />
        <path d={`M${78 - out * 0.4} ${200 + j}C76 ${212 + j} 84 ${218 + j} 78 ${230 + j}C64 ${248 + j} 68 ${284 + j} 106 ${292 + j}C156 ${298 + j * 0.9} 206 ${292 + j * 0.6} 226 ${312 + j * 0.3}C238 326 236 360 232 400H410V150H300L120 ${196 + j}Z`} fill={`url(#${id}skin)`} />
        {/* resting eye, brow, the wing of the nose, the line of the jaw */}
        <path d="M94 -30C104 -22 120 -22 132 -30" fill="none" stroke="#5B3526" strokeWidth="4" strokeLinecap="round" />
        <path d="M84 -58C102 -70 128 -70 148 -58" fill="none" stroke="#4A2A1E" strokeWidth="7" strokeLinecap="round" opacity=".85" />
        {/* cut through the middle: a rim of flesh round every space */}
                <path d={`M126 128L250 92L336 96L338 400H308L306 262C250 ${270 + j * 0.3} 190 ${246 + j * 0.7} 150 ${214 + j}L126 ${206 + j}Z`} fill={FLESH} stroke={FLESH} strokeWidth="20" strokeLinejoin="round" />
        <path d={`M118 ${212 + j}C150 ${222 + j} 200 ${256 + j * 0.7} 300 276L300 340H252C240 ${300 + j * 0.3} 190 ${282 + j * 0.7} 130 ${268 + j}Z`} fill="#DB9C88" />
        <path d={noseway} fill="#A8705E" opacity={0.34 + 0.4 * nose} />
        <path d={airway} fill={`url(#${id}in)`} />
        {/* lower teeth and gum, lower lip */}
        <path d={`M101 ${190 + j}C98 ${204 + j} 102 ${214 + j} 112 ${216 + j}C124 ${216 + j} 132 ${210 + j} 126 ${196 + j}Z`} fill={GUM} />
        <path d={`M104 ${171 + j}C100 ${182 + j} 101 ${193 + j} 106 ${200 + j}Q114 ${204 + j} 121 ${198 + j}C117 ${188 + j} 114 ${180 + j} 111 ${171 + j}Q107 ${166 + j} 104 ${171 + j}Z`} fill={TEETH} />
        <path d={`M106 ${214 + j}C98 ${218 + j} 82 ${216 + j} 78 ${206 + j}C${loX - 26} ${loY + 24} ${loX - 26} ${loY - 2} ${loX - 3} ${loY - 5}C${loX + 12} ${loY - 6} ${loX + 16} ${loY + 6} 103 ${198 + j}Z`} fill={`url(#${id}lip)`} />
        <path d={`M${loX - 15} ${loY + 8}Q${loX - 12} ${loY + 1} ${loX - 3} ${loY}`} fill="none" stroke="#F9D3CA" strokeWidth="3" strokeLinecap="round" />
        {/* tongue */}
        <path d={`M${base[0]} ${base[1]}${top}L308 330C260 ${290 + j * 0.3} 190 ${262 + j * 0.6} ${base[0]} ${base[1]}Z`} fill={`url(#${id}tongue)`} />
        <path d={`M${tip[0]} ${tip[1]}${curve([tip, t, b, fr, d, k, [303, 214]])}`} fill="none" stroke="#FFD3CC" strokeWidth="4" strokeLinecap="round" />
        {/* the roof, hard then soft, upper teeth and lip */}
        <path d="M100 108C116 104 128 96 142 89C176 74 218 72 252 80V97C216 90 176 98 152 114C142 122 138 132 126 136C112 138 98 128 100 108Z" fill={GUM} />
        <path d={soft} fill={GUM} stroke={GUM} strokeWidth="6" strokeLinejoin="round" />
        <path d="M103 128C97 140 93 153 95 164Q99 170 103 165C108 154 117 144 123 132Q113 124 103 128Z" fill={TEETH} />
        <path d={`M66 122C62 134 ${upX - 21} ${upY - 12} ${upX - 19} ${upY + 2}C${upX - 16} ${upY + 14} ${upX + 6} ${upY + 13} ${upX + 13} ${upY + 6}C96 ${upY - 2} 102 138 102 126Z`} fill={`url(#${id}lip)`} />
        <path d={`M${upX - 12} ${upY + 1}Q${upX - 11} ${upY - 7} ${upX - 5} ${upY - 13}`} fill="none" stroke="#F9D3CA" strokeWidth="3" strokeLinecap="round" />
        {/* the voice, at the throat */}
        {f.voice && [0, 1, 2].map((i) => <path key={i} className="mouth-hum" style={{ animationDelay: `${i * 90}ms` }} d={`M${312 - i * 7} ${288 - i * 13}q${12 + i * 6} -9 ${24 + i * 12} 0`} fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" />)}
      </g></g>
      {/* air, out of the mouth or the nose */}
      {f.shape.nose > 0.6 && f.voice && <path className="mouth-air" d="M326 150C326 82 300 50 220 48C150 46 104 78 38 122" fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray="10 14" />}
      {f.air === "flow" && [-1, 0, 1].map((i) => <path key={i} className="mouth-air" d={`M${58 - out} ${168 + i * 5}L10 ${168 + i * 18}`} stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray="10 10" />)}
      {f.air === "pop" && [-1, 0, 1].map((i) => <path key={i} d={`M${50 - out} ${168 + i * 9}L12 ${168 + i * 26}`} stroke="var(--accent)" strokeWidth="7" strokeLinecap="round" />)}
      {f.touch && <circle cx={f.touch[0]} cy={f.touch[1]} r="15" fill="none" stroke="var(--accent)" strokeWidth="5" />}
    </svg>
  );
}

/** The lips from the front, as in a mirror. */
export function MouthFront({ f, className = "" }: { f: Frame; className?: string }) {
  const { jaw: j, round: r, spread: s, shut, bite, tongue } = f.shape;
  const w = 62 + 13 * s - 30 * r;
  const h = Math.max(0, (5 + j * 1.15) * (1 - 0.45 * r) * (1 - shut) * (1 - 0.55 * bite)); // half the gap
  const thick = 13 + 5 * r;
  const [tip] = tongue;
  const out = tip[0] < 100; // between the teeth
  const up = tip[1] < 150 && tip[0] < 135; // behind the top teeth
  const id = "m" + [w, h, thick].map((x) => x.toFixed(1)).join("-").replace(/\./g, "_");
  const inner = `M${100 - w} 70Q100 ${70 - h * 1.5} ${100 + w} 70Q100 ${70 + h * 2} ${100 - w} 70Z`;
  return (
    <svg viewBox="12 6 176 134" className={className} aria-hidden>
      <rect x="12" y="6" width="176" height="134" rx="14" fill="#DDA686" />
      <path d="M90 6Q100 26 110 6" fill="#C48B6C" /><path d={`M70 ${112 + j * 0.5}Q100 ${122 + j * 0.5} 130 ${112 + j * 0.5}`} fill="none" stroke="#C48B6C" strokeWidth="5" strokeLinecap="round" />
      <path d={`M${88 - w} 70C${100 - w * 0.6} ${66 - h - thick} ${100 - w * 0.25} ${58 - h - thick} 100 ${64 - h - thick}C${100 + w * 0.25} ${58 - h - thick} ${100 + w * 0.6} ${66 - h - thick} ${112 + w} 70C${100 + w * 0.6} ${76 + h * 1.2 + thick * 1.3} ${100 - w * 0.6} ${76 + h * 1.2 + thick * 1.3} ${88 - w} 70Z`} fill={LIP} />
      {h < 1.2 ? <path d={`M${100 - w} 70Q100 73 ${100 + w} 70`} fill="none" stroke="#9A5B58" strokeWidth="3" /> : (
        <>
          <clipPath id={id}><path d={inner} /></clipPath>
          <g clipPath={`url(#${id})`}>
            <path d={inner} fill={IN} />
            {!out && <ellipse cx="100" cy={up ? 62 - h * 0.1 : 82 + h * 0.45} rx={w * 0.62} ry={8 + h * 0.4} fill={TONGUE} />}
            {!out && <rect x={100 - w} y={70 + h * 1.05 - (j < 9 ? 5 : 0)} width={w * 2} height="16" fill="#F1ECE4" />}
            <rect x={100 - w} y={70 - h * 0.75 - 14} width={w * 2} height={14 + Math.min(9, h * 0.75)} fill={TEETH} />
            {[-2, -1, 0, 1, 2].map((i) => <path key={i} d={`M${100 + i * 14} 30V${70 - h * 0.75 + Math.min(9, h * 0.75)}`} stroke="#E4DCD0" strokeWidth="1" />)}
            {out && <ellipse cx="100" cy={70 + h * 0.2} rx={w * 0.45} ry={6 + h * 0.4} fill={TONGUE} />}
          </g>
        </>
      )}
      {bite > 0.5 && <rect x={100 - w * 0.45} y={64} width={w * 0.9} height="11" rx="3" fill={TEETH} />}
    </svg>
  );
}

/** Looking in from the front, as if the lips and front teeth were out of the way: which part of the tongue goes up, and what it touches. */
export function TongueFront({ f, className = "" }: { f: Frame; className?: string }) {
  const { sides, mid, under } = f.shape;
  const sy = 104 - sides * 50, my = 106 - mid * 74;
  const p: P[] = [[26, 128], [35, sy + 9], [51, sy], [74, (sy + my * 2) / 3 + 2], [100, my], [126, (sy + my * 2) / 3 + 2], [149, sy], [165, sy + 9], [174, 128]];
  const edge = `M${p[0][0]} ${p[0][1]}${curve(p)}`;
  const touch = { fill: "none", stroke: "var(--accent)", strokeWidth: 5, strokeLinecap: "round" as const };
  const id = useId().replace(/[^a-z0-9]/gi, "") + "t";
  return (
    <svg viewBox="12 6 176 134" className={className} aria-hidden>
      <clipPath id={id}><rect x="12" y="6" width="176" height="134" rx="14" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x="12" y="6" width="176" height="134" fill={GUM} />
        <path d="M22 150V72C22 40 58 27 100 27C142 27 178 40 178 72V150Z" fill={IN} />
        {[0, 1].map((m) => <path key={m} transform={m ? "translate(200 0) scale(-1 1)" : undefined} d="M24 36Q42 26 60 31L61 45Q60 53 52 51Q46 47 42 52Q32 58 26 52Z" fill={TEETH} />)}
        <path d={`${edge}Z`} fill={TONGUE} />
        <path d={edge} fill="none" stroke="#FFD3CC" strokeWidth="4" />
        {under > 0.05 && (
          <g opacity={Math.min(1, under * 1.4)}>
            <path d={`M66 142C66 ${112 - under * 14} 78 ${98 - under * 42} 100 ${98 - under * 42}C122 ${98 - under * 42} 134 ${112 - under * 14} 134 142Z`} fill="#DE807F" stroke="#FFD3CC" strokeWidth="4" />
            {under > 0.9 && <path d="M100 118V80M89 90L100 78L111 90" {...touch} strokeLinejoin="round" />}
          </g>
        )}
        {sides > 0.96 && <path d="M34 60Q46 52 60 55M166 60Q154 52 140 55" {...touch} />}
        {mid > 0.96 && <path d="M82 33Q100 27 118 33" {...touch} />}
      </g>
    </svg>
  );
}
