/** The host's wrapper (Cloudflare Workers). Setting it up: server/members/README.md. */
import { handle, type Env } from "./handler";

const worker = { fetch: (req: Request, env: Env): Promise<Response> => handle(req, env) };
export default worker;
