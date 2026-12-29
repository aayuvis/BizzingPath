/** The host's wrapper (Cloudflare Workers). Setting it up: server/members/README.md. */
import { handle, type Env } from "./handler";
import { media, type MediaEnv } from "./media";

const worker = { fetch: (req: Request, env: Env & MediaEnv): Promise<Response> => (new URL(req.url).pathname.startsWith("/media/") ? media(req, env) : handle(req, env)) };
export default worker;
