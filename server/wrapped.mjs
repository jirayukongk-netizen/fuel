// GET /api/wrapped?period=2026-12 (a month) or 2026 (a year). Header x-sync-key.
// Reads the food and water log from Notion. Days already read are kept, so only new or changed days are fetched.
// When there is too much to read in one go it answers { partial: true, done, total } and the app asks again.
import { syncKeyOk, dayOf, json, kcalLimit } from "../lib/common.mjs";
import { notionOn, logDays, readLogDay } from "../lib/notion.mjs";
import { keptDays, keepDay, moves, burnedIn } from "../lib/store.mjs";
import { isThai, thaiMap } from "../lib/thai.mjs";
import { wrapUp } from "../lib/wrapped.mjs";

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { error: "not configured" });
  if (!syncKeyOk(req)) return json(401, { error: "unauthorized" });
  if (req.method !== "GET") return json(405, { error: "method not allowed" }, { allow: "GET" });
  if (!notionOn()) return json(503, { error: "no notion" });
  const today = dayOf(), period = new URL(req.url).searchParams.get("period") || today.slice(0, 7);
  if (!/^\d{4}(-\d{2})?$/.test(period)) return json(400, { error: "bad period" });
  try {
    const end = Date.now() + 22000;
    let all = await logDays(today);
    // Today isn't finished, so it stays out until tomorrow (unless it's all there is).
    if (all.some((d) => d.day < today)) all = all.filter((d) => d.day < today);
    const months = [...new Set(all.map((d) => d.day.slice(0, 7)))].reverse();
    const want = all.filter((d) => d.day.startsWith(period));
    const kept = await keptDays(want.map((d) => d.day)), got = new Map();
    const queue = [];
    for (const d of want) { const k = kept.get(d.day); if (k && k.sig === d.sig) got.set(d.day, k); else queue.push(d); }
    // Two days at a time keeps within Notion's speed limit.
    await Promise.all([0, 1].map(async () => {
      while (queue.length && Date.now() < end) { const d = await readLogDay(queue.shift()); got.set(d.day, d); await keepDay(d).catch(() => {}); }
    }));
    if (got.size < want.length) return json(200, { partial: true, done: got.size, total: want.length });
    const moved = await moves().catch(() => ({}));
    const w = wrapUp(want.map((d) => ({ ...got.get(d.day), limit: kcalLimit(burnedIn(moved[d.day])) })));
    const foods = [w.closest, w.almost, w.chaos].flatMap((d) => (d?.foods || []).map((f) => f.name));
    return json(200, { period, months, ...w, ...(isThai(req) ? { th: await thaiMap([...foods, w.biggest?.name]) } : {}) });
  } catch (e) {
    console.error("wrapped error", e);
    return json(502, { error: "notion failed" });
  }
};
