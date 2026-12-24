// /api/wrapped on Vercel: the month or year in stories.
import handler from "../server/wrapped.mjs";
import { storeOn } from "../lib/store.mjs";

export default {
  async fetch(req) {
    if (!storeOn()) return new Response(JSON.stringify({ error: "no storage" }), { status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" } });
    return handler(req);
  }
};
