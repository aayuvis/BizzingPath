/**
 * A mouth, cut in half and seen from the side, with the lips from the front.
 * Everything is drawn from one Frame: jaw, lips, tongue, the soft roof, the voice and the air.
 */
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
const SKIN = "#8A8F98", BONE = "#6B7079", LIP = "#D98A86", TONGUE = "#F0767A", TEETH = "#F4F5F6", IN = "#101216";

export function MouthSide({ f, className = "", label }: { f: Frame; className?: string; label: string }) {
  const { jaw: j, tongue, round: r, shut, bite, nose, under } = f.shape;
  const out = 15 * r;
  const upY = 150 + 6 * shut + 3 * r;
  const upX = 80 - out;
  const loX = 82 - out + 13 * bite;
  const open = 180 + j * 0.95;
  const loY = open + (174 - open) * Math.max(shut, bite * 1.02) + (176 + j * 0.3 - open) * r * 0.85 * (1 - shut);
  const [t, b, fr, d, k] = tongue as P[];
  const base: P = [148 + under * 14, 214 + j * 0.75];
  const tip: P = [t[0] - 5, t[1] + 7];
  // under the tip, round it, along the top to the throat
  const top = curve([base, [t[0] + 16 + under * 12, t[1] + 16], tip, t, b, fr, d, k, [303, 214], [306, 300]]);
  // the soft roof: up and shut for speech, down for the nose
  const v: P[] = [[250, 97], [282 - 2 * nose, 101 + 16 * nose], [318 - 18 * nose, 108 + 34 * nose], [312 - 14 * nose, 128 + 38 * nose]];
  const soft = `M250 82L250 97${curve(v)}C${318 - 6 * nose} ${120 + 38 * nose} ${330 - 10 * nose} ${104 + 30 * nose} ${300 - 6 * nose} ${88 + 14 * nose}C280 80 262 80 250 82Z`;
  return (
    <svg viewBox="8 18 372 336" className={className} preserveAspectRatio="xMaxYMid meet" role="img" aria-label={label}>
      {/* head */}
      <path d="M96 0C86 24 74 44 60 62C48 78 32 90 34 100C36 110 52 108 62 110C64 118 62 126 66 132L112 132L330 60L400 60L400 0Z" fill={SKIN} />
      <path d="M330 40H400V400H344C346 300 344 190 338 120Z" fill={SKIN} />
      {/* jaw, chin and neck swing with it */}
      <path d={`M${92 - out * 0.3} ${196 + j}C78 ${206 + j} 80 ${222 + j} 74 ${238 + j}C70 ${262 + j} 92 ${280 + j} 122 ${284 + j}C170 ${290 + j * 0.8} 214 318 222 400H400V330H310L306 262C250 ${270 + j * 0.3} 190 ${246 + j * 0.7} 150 ${214 + j}C136 ${206 + j} 122 ${204 + j} 116 ${198 + j}Z`} fill={SKIN} />
      {/* the space inside: nose, mouth, throat */}
      <path d="M58 104C90 84 130 58 200 46C270 38 326 52 338 90V120H320L250 84C200 74 150 88 112 112C94 116 74 112 58 104Z" fill={IN} />
      <path d={`M100 134L250 90L340 96L340 400H308L306 262C250 ${270 + j * 0.3} 190 ${246 + j * 0.7} 150 ${214 + j}C136 ${206 + j} 122 ${204 + j} 104 ${200 + j}Z`} fill={IN} />
      {/* lower lip and teeth */}
      <path d={`M${112} ${212 + j}C98 ${214 + j} 84 ${214 + j} 80 ${206 + j}C${loX - 20} ${loY + 22} ${loX - 20} ${loY - 1} ${loX - 2} ${loY - 5}C${loX + 12} ${loY - 6} ${loX + 16} ${loY + 6} 106 ${200 + j}Z`} fill={LIP} />
      <path d={`M104 ${171 + j}C100 ${186 + j} 102 ${200 + j} 110 ${212 + j}L124 ${208 + j}C118 ${194 + j} 114 ${182 + j} 111 ${171 + j}Q107 ${167 + j} 104 ${171 + j}Z`} fill={TEETH} />
      {/* tongue */}
      <path d={`M${base[0]} ${base[1]}${top}L308 330C260 ${290 + j * 0.3} 190 ${262 + j * 0.6} ${base[0]} ${base[1]}Z`} fill={TONGUE} />
      <path d={`M${tip[0]} ${tip[1]}${curve([tip, t, b, fr, d, k, [303, 214]])}`} fill="none" stroke="#FFB3B0" strokeWidth="4" strokeLinecap="round" />
      {/* hard roof, soft roof, upper teeth and lip */}
      <path d="M66 112C90 112 104 114 118 106C156 82 210 78 252 82V97C216 90 176 98 152 114C142 122 138 132 128 134C118 136 112 134 104 138C90 142 70 140 66 132Z" fill={BONE} />
      <path d={soft} fill="#C98A8C" />
      <path d="M104 130C97 142 94 154 95 164Q99 170 103 165C108 154 116 144 124 134Z" fill={TEETH} />
      <path d={`M66 124C62 134 ${upX - 16} ${upY - 12} ${upX - 14} ${upY + 2}C${upX - 12} ${upY + 13} ${upX + 6} ${upY + 13} ${upX + 13} ${upY + 6}C96 ${upY - 2} 102 138 104 128Z`} fill={LIP} />
      {/* the voice, at the throat */}
      <path d="M306 326l14 5l-14 6zM344 324l-12 7l12 7z" fill={BONE} />
      {f.voice && [0, 1, 2].map((i) => <path key={i} className="mouth-hum" style={{ animationDelay: `${i * 90}ms` }} d={`M${314 - i * 7} ${316 - i * 12}q${12 + i * 6} -9 ${24 + i * 12} 0`} fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />)}
      {/* air, out of the mouth or the nose */}
      {f.shape.nose > 0.6 && f.voice && <path className="mouth-air" d="M322 120C318 66 250 58 190 66C130 74 90 100 44 122" fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 14" />}
      {f.air === "flow" && [-1, 0, 1].map((i) => <path key={i} className="mouth-air" d={`M${64 - out} ${166 + i * 4}L22 ${166 + i * 16}`} stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 10" />)}
      {f.air === "pop" && [-1, 0, 1].map((i) => <path key={i} d={`M${54 - out} ${166 + i * 7}L${22} ${166 + i * 24}`} stroke="var(--accent)" strokeWidth="6" strokeLinecap="round" />)}
      {f.touch && <g><circle cx={f.touch[0]} cy={f.touch[1]} r="13" fill="none" stroke="var(--accent)" strokeWidth="4" /></g>}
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
      <path d={`M${88 - w} 70C${100 - w * 0.6} ${66 - h - thick} ${100 - w * 0.25} ${58 - h - thick} 100 ${64 - h - thick}C${100 + w * 0.25} ${58 - h - thick} ${100 + w * 0.6} ${66 - h - thick} ${112 + w} 70C${100 + w * 0.6} ${76 + h * 1.2 + thick * 1.3} ${100 - w * 0.6} ${76 + h * 1.2 + thick * 1.3} ${88 - w} 70Z`} fill={LIP} />
      {h < 1.2 ? <path d={`M${100 - w} 70Q100 73 ${100 + w} 70`} fill="none" stroke="#8C4A48" strokeWidth="3" /> : (
        <>
          <clipPath id={id}><path d={inner} /></clipPath>
          <g clipPath={`url(#${id})`}>
            <path d={inner} fill={IN} />
            {!out && <ellipse cx="100" cy={up ? 62 - h * 0.1 : 82 + h * 0.45} rx={w * 0.62} ry={8 + h * 0.4} fill={TONGUE} />}
            {!out && <rect x={100 - w} y={70 + h * 1.05 - (j < 9 ? 5 : 0)} width={w * 2} height="16" fill="#D9DCE0" />}
            <rect x={100 - w} y={70 - h * 0.75 - 14} width={w * 2} height={14 + Math.min(9, h * 0.75)} fill={TEETH} />
            {[-2, -1, 0, 1, 2].map((i) => <path key={i} d={`M${100 + i * 14} 30V${70 - h * 0.75 + Math.min(9, h * 0.75)}`} stroke="#C3C7CD" strokeWidth="1" />)}
            {out && <ellipse cx="100" cy={70 + h * 0.2} rx={w * 0.45} ry={6 + h * 0.4} fill={TONGUE} />}
          </g>
        </>
      )}
      {bite > 0.5 && <rect x={100 - w * 0.45} y={64} width={w * 0.9} height="11" rx="3" fill={TEETH} />}
    </svg>
  );
}
