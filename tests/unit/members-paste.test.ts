import { expect, test } from "vitest";
import { supabase } from "../../server/members/supabase";

test("a pasted address or key with extras still works", async () => {
  const seen: { url: string; key: string }[] = [];
  const db = supabase(" https://abc.supabase.co/rest/v1/ ", " sb_secret_x\n", async (url, init) => {
    seen.push({ url, key: new Headers(init?.headers).get("apikey")! });
    return new Response("true");
  });
  expect(await db.hit("k", 60, 1)).toBe(true);
  expect(seen).toEqual([{ url: "https://abc.supabase.co/rest/v1/rpc/members_hit", key: "sb_secret_x" }]);
});
