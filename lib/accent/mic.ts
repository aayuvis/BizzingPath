"use client";
/**
 * The microphone, on this device only: a few seconds in memory, a loudness shape
 * measured from it, and gone when the word is left. Nothing is stored or sent.
 */
export interface Take { url: string; blob: Blob; shape: number[]; free: () => void }
const BINS = 48;

/** Loudness over the spoken part: 48 steps, the loudest is 1. */
export function shapeOf(x: Float32Array): number[] {
  const hop = Math.max(1, Math.floor(x.length / 400));
  const e: number[] = [];
  for (let i = 0; i + hop <= x.length; i += hop) {
    let s = 0;
    for (let j = i; j < i + hop; j++) s += x[j] * x[j];
    e.push(Math.sqrt(s / hop));
  }
  const top = Math.max(...e, 0);
  if (top < 0.01) return [];
  const on = e.map((v, i) => (v > top * 0.12 ? i : -1)).filter((i) => i >= 0);
  const cut = e.slice(on[0], on[on.length - 1] + 1);
  return Array.from({ length: BINS }, (_, i) => {
    const a = Math.floor((i / BINS) * cut.length);
    const b = Math.max(a + 1, Math.floor(((i + 1) / BINS) * cut.length));
    return cut.slice(a, b).reduce((p, v) => p + v, 0) / (b - a) / top;
  });
}
/** Where the loudest moment is, 0 to 1. */
export const peakOf = (s: number[]) => (s.length ? s.indexOf(Math.max(...s)) / (s.length - 1) : 0);

let ctx: AudioContext | null = null;
export async function decode(buf: ArrayBuffer): Promise<number[]> {
  ctx ??= new AudioContext();
  return shapeOf((await ctx.decodeAudioData(buf)).getChannelData(0));
}

/** Call from a tap. `done` arrives when stop() is called or after `max` ms; the track is closed at once. */
export async function record(max = 5000): Promise<{ stop: () => void; done: Promise<Take> }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream);
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => parts.push(e.data);
  const stop = () => rec.state !== "inactive" && rec.stop();
  const t = setTimeout(stop, max);
  const done = new Promise<Take>((resolve) => {
    rec.onstop = async () => {
      clearTimeout(t);
      stream.getTracks().forEach((k) => k.stop());
      const blob = new Blob(parts, { type: rec.mimeType });
      const url = URL.createObjectURL(blob);
      const shape = await blob.arrayBuffer().then(decode).catch(() => []);
      resolve({ url, blob, shape, free: () => URL.revokeObjectURL(url) });
    };
  });
  rec.start();
  return { stop, done };
}
