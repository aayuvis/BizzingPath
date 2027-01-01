/** The one place that talks to Supabase: sign-in codes, and one small table. */
import type { Count } from "../../lib/usage";
import type { Fetch } from "./stripe";

export interface Row {
  user_id: string; email: string; plan: string | null; status: string;
  access_until: string | null; renews_at: string | null; ends_at: string | null; consent_at: string | null; synced_at: string | null;
  stripe_customer_id: string | null; stripe_subscription_id: string | null;
  news_at?: string | null; news_words?: string | null;
}
export interface Session { access: string; refresh: string; expires: number; user: { id: string; email: string } }
export class SupabaseError extends Error {
  constructor(public status: number, what: string) { super(`supabase ${what} ${status}`); }
}
const enc = encodeURIComponent;

export function supabase(url: string, key: string, go: Fetch) {
  // forgive a paste with spaces, or with a path after the address
  key = key.trim();
  const root = /^https?:\/\/[^/\s]+/.exec(url.trim())?.[0] ?? "";
  /** New keys (sb_secret_…) go in apikey only; the older long ones are also a bearer token. */
  const head = (token?: string): Record<string, string> => ({ apikey: key, "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : key.startsWith("sb_") ? {} : { authorization: `Bearer ${key}` }) });
  async function call(what: string, method: string, path: string, body?: unknown, more: { token?: string; prefer?: string } = {}) {
    const r = await go(`${root}${path}`, { method, headers: { ...head(more.token), ...(more.prefer ? { prefer: more.prefer } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    if (!r.ok) throw new SupabaseError(r.status, what);
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }
  const session = (j: { access_token: string; refresh_token: string; expires_in: number; user: { id: string; email: string } }): Session => ({ access: j.access_token, refresh: j.refresh_token, expires: j.expires_in, user: { id: j.user.id, email: j.user.email } });
  return {
    sendCode: (email: string) => call("otp", "POST", "/auth/v1/otp", { email, create_user: true, data: {} }),
    verify: async (email: string, token: string) => session(await call("verify", "POST", "/auth/v1/verify", { email, token, type: "email" })),
    /** Signs in one known address without an email: makes the account if it isn't there, then uses a fresh code itself. */
    enter: async (email: string) => {
      await call("user", "POST", "/auth/v1/admin/users", { email, email_confirm: true }).catch((e) => { if (!(e instanceof SupabaseError && (e.status === 422 || e.status === 409))) throw e; }); // it exists
      const { email_otp } = await call("link", "POST", "/auth/v1/admin/generate_link", { type: "magiclink", email });
      return session(await call("verify", "POST", "/auth/v1/verify", { email, token: email_otp, type: "email" }));
    },
    refresh: async (refresh_token: string) => session(await call("refresh", "POST", "/auth/v1/token?grant_type=refresh_token", { refresh_token })),
    user: async (token: string): Promise<{ id: string; email: string }> => call("user", "GET", "/auth/v1/user", undefined, { token }),
    remove: (id: string) => call("delete", "DELETE", `/auth/v1/admin/users/${enc(id)}`, { should_soft_delete: false }),
    add: (user_id: string, email: string) => call("add", "POST", "/rest/v1/members?on_conflict=user_id", { user_id, email }, { prefer: "resolution=ignore-duplicates,return=minimal" }),
    row: async (user_id: string): Promise<Row | null> => (await call("row", "GET", `/rest/v1/members?user_id=eq.${enc(user_id)}&select=*`))[0] ?? null,
    byCustomer: async (cus: string): Promise<Row | null> => (await call("row", "GET", `/rest/v1/members?stripe_customer_id=eq.${enc(cus)}&select=*`))[0] ?? null,
    save: (user_id: string, v: Partial<Row>) => call("save", "PATCH", `/rest/v1/members?user_id=eq.${enc(user_id)}`, v, { prefer: "return=minimal" }),
    /** Only if nothing asked Stripe later than `at`: an answer that arrives late can't undo a newer one. */
    saveSynced: (user_id: string, v: Partial<Row>, at: string) => call("save", "PATCH", `/rest/v1/members?user_id=eq.${enc(user_id)}&or=(synced_at.is.null,synced_at.lte.%22${enc(at)}%22)`, { ...v, synced_at: at }, { prefer: "return=minimal" }),
    /** Count one try; false when there have been too many in this window. */
    hit: async (k: string, secs: number, most: number): Promise<boolean> => (await call("hit", "POST", "/rest/v1/rpc/members_hit", { k, secs, most })) === true,
    /** Totals for a day (0003_usage.sql). */
    count: (p_items: Count[]) => call("count", "POST", "/rest/v1/rpc/usage_add", { p_items }, { prefer: "return=minimal" }),
    /** Null when the code is wrong. */
    report: (p_code: string, p_days: number) => call("report", "POST", "/rest/v1/rpc/usage_report", { p_code, p_days }),
    tester: async (o: { p_user: string; p_code: string; p_email: string; p_max: number; p_months: number }): Promise<string> => call("tester", "POST", "/rest/v1/rpc/members_take_tester", o),
  };
}
