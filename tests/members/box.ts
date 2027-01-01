import type { Box } from "../../server/members/laws";
/** The private bucket, in memory. */
export class FakeBox implements Box {
  all = new Map<string, ArrayBuffer>();
  async get(k: string) { const b = this.all.get(k); return b ? { arrayBuffer: async () => b } : null; }
  async put(k: string, b: ArrayBuffer | string, o?: { onlyIf?: unknown }) { if (!(o?.onlyIf && this.all.has(k))) this.all.set(k, typeof b === "string" ? (new TextEncoder().encode(b).buffer as ArrayBuffer) : b); }
}
