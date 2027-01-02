// /api/version on Vercel: the version tracker at /version.
import handler from "../server/version.mjs";

export default { fetch: (req) => handler(req) };
