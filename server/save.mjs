// Kept and Sprout (public/kept.js). Header x-sync-key.
// GET  /api/save               -> { records: { id: record } }
// POST /api/save { id, data }  -> saves one record; data null deletes it
// Ids: "settings", or "e-..." for money that came in, was saved, taken out or invested.
import { syncKeyOk, json } from "../lib/common.mjs";
import { savings, putSaving } from "../lib/store.mjs";

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { error: "not configured" });
  if (!syncKeyOk(req)) return json(401, { error: "unauthorized" });
  try {
    if (req.method === "GET") return json(200, { records: await savings() });
    if (req.method !== "POST") return json(405, { error: "method not allowed" }, { allow: "GET, POST" });
    const text = await req.text();
    if (text.length > 8000) return json(413, { error: "too big" });
    let b; try { b = JSON.parse(text); } catch { return json(400, { error: "bad json" }); }
    const id = b?.id, data = b?.data;
    if (typeof id !== "string" || !/^(settings|e-[a-z0-9-]{1,60})$/.test(id) || data === undefined || typeof data !== "object" || Array.isArray(data)) return json(400, { error: "bad record" });
    await putSaving(id, data);
    return json(200, { ok: true });
  } catch (e) {
    console.error("save error", e);
    return json(500, { error: "server error" });
  }
};
