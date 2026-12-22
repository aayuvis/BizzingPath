"use client";
/** From a recording to a scorecard: 16 kHz mono wav, one request, nothing kept. */
import type { Card } from "./pilot";

export type Fail = "code" | "today" | "month" | "offline" | "noscore";
const RATE = 16_000;

/** 16-bit mono wav bytes. */
export function wavOf(x: Float32Array, rate = RATE): Uint8Array {
  const b = new DataView(new ArrayBuffer(44 + x.length * 2));
  const s = (o: number, t: string) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  s(0, "RIFF"); b.setUint32(4, 36 + x.length * 2, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, "data"); b.setUint32(40, x.length * 2, true);
  x.forEach((v, i) => b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return new Uint8Array(b.buffer);
}
const b64 = (u: Uint8Array) => {
  let out = "";
  for (let i = 0; i < u.length; i += 0x6000) out += String.fromCharCode(...u.subarray(i, i + 0x6000));
  return btoa(out);
};
async function answerOf(blob: Blob) {
  // a context at 16 kHz decodes any recording format to 16 kHz
  const d = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer());
  return { audio: b64(wavOf(d.getChannelData(0))), secs: d.duration };
}

export async function judge(url: string, code: string, pack: string, blobs: Blob[]): Promise<Card | Fail> {
  try {
    const answers = await Promise.all(blobs.map(answerOf));
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, pack, answers }), signal: AbortSignal.timeout(45_000), credentials: "omit", referrerPolicy: "no-referrer" });
    const d = await r.json();
    return r.ok ? (d as Card) : (["code", "today", "month"].includes(d.error) ? d.error : "noscore");
  } catch {
    return navigator.onLine ? "noscore" : "offline";
  }
}
