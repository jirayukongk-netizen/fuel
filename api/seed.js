// /api/seed on Vercel: Seed, the idea garden at /seed.
import handler from "../server/seed.mjs";

export default { fetch: (req) => handler(req) };
