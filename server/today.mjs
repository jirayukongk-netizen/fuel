// GET /api/today -> today's totals, meals and drinks, and this month's days. Header x-sync-key.
import { syncKeyOk, dayOf, json, VERSION } from "../lib/common.mjs";
import { buildToday } from "../lib/today.mjs";
import { inThai } from "../lib/thai.mjs";

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { error: "not configured" });
  if (!syncKeyOk(req)) return json(401, { error: "unauthorized" });
  if (req.method !== "GET") return json(405, { error: "method not allowed" }, { allow: "GET" });
  try {
    return json(200, { ...(await inThai(req, await buildToday(dayOf()))), gemini: !!process.env.GEMINI_API_KEY, version: VERSION });
  } catch (e) {
    console.error("today error", e);
    return json(500, { error: "server error" });
  }
};

