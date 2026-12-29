// /api/save on Vercel: Kept and Sprout, the saving and investing parts of Mint.
import handler from "../server/save.mjs";
import { storeOn } from "../lib/store.mjs";

export default {
  async fetch(req) {
    if (!storeOn()) return new Response(JSON.stringify({ error: "no storage" }), { status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" } });
    return handler(req);
  }
};
