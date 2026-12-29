import { describe, expect, it } from "vitest";
import saved from "@/data/watch/media.json";
import { mediaList } from "@/scripts/media";
import { media, piece, type Bucket } from "@/server/members/media";

const bytes = new TextEncoder().encode("0123456789"), file = "watch/clip/a.mp4", files = { [file]: ["v1", 10] as [string, number] };
class Box implements Bucket {
  kept = new Map<string, Uint8Array>();
  async get(k: string, o?: { range: { offset: number; length: number } }) {
    const b = this.kept.get(k);
    if (!b) return null;
    const x = o ? b.slice(o.range.offset, o.range.offset + o.range.length) : b;
    return { body: new Response(x as BodyInit).body, size: b.length };
  }
  async put(k: string, body: ReadableStream) { const b = new Uint8Array(await new Response(body).arrayBuffer()); this.kept.set(k, b); return { size: b.length }; }
  async delete(k: string) { this.kept.delete(k); }
}
const world = (body: Uint8Array | null = bytes) => {
  const box = new Box(), asked: string[] = [];
  const go = (async (u: string) => { asked.push(u); return body ? new Response(body as BodyInit) : new Response("", { status: 404 }); }) as unknown as typeof fetch;
  return { box, asked, ask: (name: string, headers: Record<string, string> = {}, method = "GET") => media(new Request(`https://w.test/media/${name}`, { headers, method }), { MEDIA: box, MEDIA_SOURCE: "https://src.test" }, go, files) };
};

describe("films from the bucket", () => {
  it("lists every film in public/watch, as it is now", () => expect(saved).toEqual(mediaList()), 30_000);
  it("copies a film once, then hands it out from the bucket", async () => {
    const w = world();
    for (let i = 0; i < 2; i++) {
      const r = await w.ask(file);
      expect([r.status, await r.text(), r.headers.get("content-type"), r.headers.get("content-length")]).toEqual([200, "0123456789", "video/mp4", "10"]);
    }
    expect(w.asked).toEqual([`https://src.test/${file}`]);
  });
  it("gives the piece a player asks for, so it can skip", async () => {
    const w = world(), r = await w.ask(file, { range: "bytes=2-4" });
    expect([r.status, await r.text(), r.headers.get("content-range"), r.headers.get("content-length")]).toEqual([206, "234", "bytes 2-4/10", "3"]);
    expect([piece("bytes=0-1", 10), piece("bytes=7-", 10), piece("bytes=-3", 10), piece("bytes=5-99", 10), piece("bytes=10-", 10), piece("bytes=-0", 10), piece("bytes=0-1,4-5", 10), piece(null, 10)])
      .toEqual([{ offset: 0, length: 2 }, { offset: 7, length: 3 }, { offset: 7, length: 3 }, { offset: 5, length: 5 }, "no", "no", null, null]);
    expect((await w.ask(file, { range: "bytes=50-" })).status).toBe(416);
  });
  it("answers in one line when nothing changed", async () => {
    const r = await world().ask(file, { "if-none-match": '"v1"' });
    expect([r.status, await r.text()]).toEqual([304, ""]);
  });
  it("hands out nothing else, and keeps nothing it can't trust", async () => {
    const w = world();
    for (const n of ["watch/clip/b.mp4", "watch/clip/../a.mp4", "constructor", ""]) expect((await w.ask(n)).status, n).toBe(404);
    expect((await w.ask(file, {}, "POST")).status).toBe(405);
    expect(w.asked).toEqual([]);
    for (const bad of [world(bytes.slice(0, 4)), world(null)]) { expect((await bad.ask(file)).status).toBe(502); expect(bad.box.kept.size).toBe(0); }
  });
});
