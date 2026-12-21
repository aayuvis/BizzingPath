"use client";
/**
 * The device's own voice (Web Speech API): free, offline, no audio leaves the
 * device. It stands in until the TTS vendor of BUILD.md §3 (Phase 5).
 */

import { plain } from "../text";
export { plain };

let voice: SpeechSynthesisVoice | null = null;
function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === "undefined") return null;
  if (voice) return voice;
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => v.lang === "en-US" && /natural|neural|premium|enhanced/i.test(v.name)) ?? vs.find((v) => v.lang === "en-US") ?? vs.find((v) => v.lang.startsWith("en")) ?? null;
  return voice;
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Speak one line; resolves when it ends (or is cancelled). */
export function speak(text: string, rate = 1): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak()) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = v?.lang ?? "en-US";
    u.rate = rate;
    let done = false;
    const end = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    u.onend = end;
    u.onerror = end;
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (canSpeak()) speechSynthesis.cancel();
}
