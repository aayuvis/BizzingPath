import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import films from "@/public/watch/films.json";
import { DRESS, Dress } from "@/lib/dress/data";

describe("Dress Sharp", () => {
  it("holds its shape", () => expect(() => Dress.parse(DRESS)).not.toThrow());
  it("has every photograph", () => {
    const missing = DRESS.occasions.flatMap((o) => ["room", "a", "b", "over", "under"].map((k) => `public/dress/${o.id}-${k}.webp`)).filter((f) => !existsSync(f));
    expect(missing).toEqual([]);
  });
  it("judges the clothes, never the person or where they are from", () => expect(JSON.stringify(DRESS)).not.toMatch(/\b(wrong|ugly|foreign|backward|your culture)\b/i));
});

describe("films", () => {
  it("have their sound, their cover and every picture", () => {
    const missing = films.map((f) => JSON.parse(readFileSync(`public/watch/film/${f.id}.json`, "utf8")) as { id: string; poster: string; beats: { i?: string }[] }).flatMap((f) => [`public/watch/${f.id}.mp3`, ...new Set([f.poster, ...f.beats.map((b) => b.i)])].map((k) => (k!.endsWith(".mp3") ? k! : `public/watch/img/${k}.webp`))).filter((f) => !existsSync(f));
    expect(missing).toEqual([]);
  });
});
