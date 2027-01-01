import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import sealed from "@/data/laws/sealed.json";
import { seal } from "@/scripts/seal-laws";
import { handle } from "@/server/members/handler";
import { laws, lawsKey, lawsOk, sha } from "@/server/members/laws";
import { media } from "@/server/members/media";
import { steps, whereAt } from "@/lib/laws";
import { SAMPLE } from "../members/laws-sample";
import { FakeBox } from "../members/box";
import { CODE, ENV, Fake } from "../members/fake";

const COURSE = JSON.stringify({ secret: "the whole course" });
describe("the 24 Laws, for members only", () => {
  const ask = (f: Fake, box: FakeBox, path: string, body = {}, token = "") => handle(new Request(`https://w.test${path}`, { method: "POST", body: JSON.stringify(body), headers: { origin: "http://localhost:3100", ...(token && { authorization: `Bearer ${token}` }) } }), { ...ENV, MEDIA: box } as unknown as typeof ENV, f.fetch);
  it("opens for a member, and for nobody else", async () => {
    const f = new Fake(), box = new FakeBox();
    expect((await ask(f, box, "/laws")).status).toBe(401);
    await ask(f, box, "/code", { email: "ana@example.com" });
    const s = await (await ask(f, box, "/verify", { email: "ana@example.com", code: CODE })).json();
    const no = await ask(f, box, "/laws", {}, s.access);
    expect([no.status, await no.json()]).toEqual([403, { error: "members" }]);
    f.rows.get([...f.rows.keys()][0])!.access_until = new Date(Date.now() - 1000).toISOString();
    expect((await ask(f, box, "/laws", {}, s.access)).status).toBe(403); // it ended
    f.rows.get([...f.rows.keys()][0])!.access_until = new Date(Date.now() + 1e6).toISOString();
    expect((await ask(f, box, "/laws", {}, s.access)).status).toBe(503); // a member, and this bucket has no course
  });
  it("is sealed so that only the server can open it", async () => {
    const box = new FakeBox(), env = { MEDIA: box, MEDIA_SOURCE: "https://src.test" };
    const pub = await (await lawsKey(env)).json();
    expect(pub.d).toBeUndefined();
    expect(await (await lawsKey(env)).json()).toEqual(pub); // made once
    const bin = await seal(COURSE, pub), id = await sha(bin);
    expect(Buffer.from(bin).includes("whole course")).toBe(false);
    let asked = 0;
    const go = async () => { asked++; return new Response(bin); };
    expect(gunzipSync(Buffer.from(await laws(env, go, id))).toString()).toBe(COURSE);
    await laws(env, go, id);
    expect(asked).toBe(1);
    await expect(laws(env, go, "another")).rejects.toThrow();
    const look = await lawsOk(env, go); // the bucket holds another course than the one in the repository
    expect([look.status, await look.json()]).toEqual([503, { ok: false, id: sealed.id }]);
    for (const k of box.all.keys()) expect((await media(new Request(`https://w.test/media/${k}`), { MEDIA: box } as never)).status).toBe(404); // the films' door never hands out the key
  });
  it("is nowhere in the repository to read", async () => {
    expect(execSync("git ls-files docs/private").toString()).toBe("");
    if (!existsSync("public/members/laws.bin")) return;
    const bin = readFileSync("public/members/laws.bin");
    expect(await sha(new Uint8Array(bin).buffer)).toBe(sealed.id);
  });
});
describe("the way through the laws", () => {
  it("goes through every screen, and a broken address still opens something", () => {
    const law = SAMPLE.pages[1], all = steps(law);
    expect(all.map((s) => s.href)).toEqual(["#sample-law", "#sample-law/why/2", "#sample-law/what/1", "#sample-law/how/1", "#sample-law/practice/1", "#sample-law/practice/2", "#sample-law/practice/3"]);
    for (const [i, s] of all.entries()) expect(whereAt(SAMPLE, s.href)).toMatchObject({ i, view: "step" });
    expect(whereAt(SAMPLE, "#sample-law/how/99")!.i).toBe(0);
    expect(whereAt(SAMPLE, "#nobody")).toBeNull();
    expect(whereAt(SAMPLE, "#start/extras")!.view).toBe("step");
  });
});
