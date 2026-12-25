"use client";
/**
 * Reading aloud. The recorded American English clip if there is one (public/audio,
 * tools/voice/record.py); otherwise the device's own en-US voice. Nothing is recorded
 * or sent anywhere.
 */
import { asset } from "../base";
import { plain } from "../text";
import { clipId, NARRATOR } from "./clips";
export { plain };

let index: Promise<Set<string>> | null = null;
const clips = () =>
  (index ??= fetch(asset("/audio/index.json"))
    .then((r) => (r.ok ? r.json() : []))
    .then((ids: string[]) => new Set(ids))
    .catch(() => {
      index = null; // offline just now: ask again next time
      return new Set<string>();
    }));
const url = (id: string) => asset(`/audio/${id}.mp3`);

/** One element for everything: once a tap has started it, iPhones let it carry on by itself (Drive, stories). */
let el: HTMLAudioElement | null = null;
let run = 0;
let settle: (() => void) | null = null;

export const canSpeak = () => typeof window !== "undefined" && ("Audio" in window || "speechSynthesis" in window);

/** The device has one voice, so two people can only talk to each other in recorded clips. */
export const recorded = async (text: string, voice: string) => (await clips()).has(clipId(text, voice));

/** Speak one line; resolves true when it was heard to the end, false when it was cut off. */
export async function speak(text: string, rate = 1, voice: string = NARRATOR): Promise<boolean> {
  stopSpeaking();
  const me = run;
  const id = clipId(text, voice);
  const has = (await clips()).has(id);
  if (run !== me) return false;
  if (has && (await play(url(id), rate))) return run === me;
  if (run !== me) return false;
  for (const part of chunk(text)) {
    await say(part, rate);
    if (run !== me) return false;
  }
  return true;
}

function play(src: string, rate: number): Promise<boolean> {
  return new Promise((resolve) => {
    const a = (el ??= new Audio());
    const end = (ok: boolean) => {
      a.onended = a.onerror = null;
      settle = null;
      resolve(ok);
    };
    settle = () => end(true); // stopped on purpose: not a reason to fall back
    a.onended = () => end(true);
    a.onerror = () => end(false);
    a.src = src;
    a.defaultPlaybackRate = a.playbackRate = rate;
    a.play().catch(() => settle && end(false));
  });
}

/** Where the clip being spoken is, in ms; null when none is playing. */
export const heardAt = () => (el && settle && !el.paused && el.currentTime > 0 ? el.currentTime * 1000 : null);

/** Fetch the next lines early, so a tunnel doesn't stop a drive. */
export async function preload(texts: string[]) {
  const have = await clips();
  texts.map((t) => clipId(t)).filter((id) => have.has(id)).forEach((id) => void fetch(url(id)).catch(() => {}));
}
/** Have the list of clips ready before the first tap. */
export const warm = () => void clips();

let voice: SpeechSynthesisVoice | null = null;
function pickVoice(): SpeechSynthesisVoice | null {
  if (voice) return voice;
  const vs = speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-") === "en-US");
  voice = vs.find((v) => /natural|neural|premium|enhanced/i.test(v.name)) ?? vs[0] ?? null;
  return voice;
}
/** Some device voices stop after ~15 seconds: cut at sentence ends. */
export function chunk(text: string, max = 220): string[] {
  const s = plain(text);
  if (s.length <= max) return s ? [s] : [];
  const out: string[] = [];
  let buf = "";
  for (const x of s.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) ?? [s]) {
    if ((buf + x).length > max && buf) {
      out.push(buf.trim());
      buf = "";
    }
    buf += x;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}
function say(text: string, rate: number): Promise<void> {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = "en-US";
    u.rate = rate;
    settle = resolve;
    u.onend = u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  run++;
  el?.pause();
  if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
  settle?.();
  settle = null;
}
