// /api/slip on Vercel: bank slips sent by the iPhone Shortcut (server/slip.mjs).
import handler from "../server/slip.mjs";
import { storeOn } from "../lib/store.mjs";

export default {
  async fetch(req) {
    if (!storeOn()) return new Response(JSON.stringify({ status: "error", say: "Fuel's storage isn't connected." }), { status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" } });
    return handler(req);
  }
};
