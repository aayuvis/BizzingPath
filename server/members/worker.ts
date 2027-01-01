/** The host's wrapper (Cloudflare Workers). Setting it up: server/members/README.md. */
import { handle, type Env } from "./handler";
import { lawsKey, lawsOk, type LawsEnv } from "./laws";
import { media, type MediaEnv } from "./media";

const worker = {
  fetch: (req: Request, env: Env & MediaEnv & LawsEnv): Promise<Response> => {
    const path = new URL(req.url).pathname;
    return path.startsWith("/media/") ? media(req, env) : path === "/laws-key" && req.method === "GET" ? lawsKey(env) : path === "/laws-ok" && req.method === "GET" ? lawsOk(env) : handle(req, env);
  },
};
export default worker;
