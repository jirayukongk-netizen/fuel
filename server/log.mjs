// POST   /api/log  { text?, images?: [{ mime, data(base64) }], audio?: { mime, data }, replaces?: id }
//        -> asks Gemini, saves the meal (Netlify Blobs, and Notion when set up), returns { entry, today }
// DELETE /api/log?id=...  -> undoes a meal logged by the app (also removes its Notion rows)
// Header x-sync-key. At most FOOD_DAILY_LIMIT Gemini calls a day (default 40).
import { randomUUID } from "node:crypto";
import { syncKeyOk, dayOf, timeLabel, json } from "../lib/common.mjs";
import { analyze } from "../lib/gemini.mjs";
import { notionOn, spendOn, addToNotion, removeFromNotion, addSpends, removeSpends } from "../lib/notion.mjs";
import { buildToday } from "../lib/today.mjs";
import { saveEntry, findEntry, deleteEntry, takeCall } from "../lib/store.mjs";

const LIMIT = Math.max(1, parseInt(process.env.FOOD_DAILY_LIMIT, 10) || 40);
const IMG = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const AUD = new Set(["audio/wav", "audio/x-wav", "audio/mp4", "audio/aac", "audio/mpeg", "audio/mp3", "audio/ogg", "audio/webm", "audio/flac"]);
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_TOTAL = 3_800_000; // base64 characters; Vercel's request limit is 4.5 MB

function media(x, allowed) {
  if (!x || typeof x !== "object") return null;
  const mime = String(x.mime || "").toLowerCase().split(";")[0].trim();
  const data = typeof x.data === "string" ? x.data.replace(/\s/g, "") : "";
  if (!allowed.has(mime) || !data || !B64.test(data)) return null;
  return { mime, data };
}

// Takes an earlier log's rows out of both Notion pages.
async function removeRows(entry) {
  const n = entry.data.notion || {};
  if (notionOn() && (n.foodRows?.length || n.waterRows?.length)) await removeFromNotion(entry.day, n.foodRows, n.waterRows);
  if (spendOn() && n.spendRows?.length) await removeSpends(entry.day, n.spendRows);
}

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { error: "not configured" });
  if (!syncKeyOk(req)) return json(401, { error: "unauthorized" });
  try {
    const today = dayOf();

    if (req.method === "DELETE") {
      const id = new URL(req.url).searchParams.get("id") || "";
      if (!UUID.test(id)) return json(404, { error: "not found" });
      const entry = await findEntry(id);
      if (!entry) return json(404, { error: "not found" });
      try { await removeRows(entry); }
      catch (e) { console.error("notion undo error", e.message); return json(502, { error: "notion failed", detail: e.message }); }
      await deleteEntry(entry);
      return json(200, { ok: true, today: await buildToday(today) });
    }

    if (req.method !== "POST") return json(405, { error: "method not allowed" }, { allow: "POST, DELETE" });
    if (!process.env.GEMINI_API_KEY) return json(503, { error: "no gemini key" });

    let body;
    try { body = await req.json(); } catch { return json(400, { error: "bad body" }); }
    const text = typeof body?.text === "string" ? body.text.trim().slice(0, 1000) : "";
    const images = (Array.isArray(body?.images) ? body.images : []).slice(0, 4).map((x) => media(x, IMG)).filter(Boolean);
    const audio = media(body?.audio, AUD);
    if (!text && !images.length && !audio) return json(400, { error: "nothing to log" });
    const size = images.reduce((s, x) => s + x.data.length, 0) + (audio?.data.length || 0);
    if (size > MAX_TOTAL) return json(413, { error: "too big" });

    // "Not correct": this log replaces an earlier one, which comes out only once the new answer is in.
    const replacesId = typeof body?.replaces === "string" && UUID.test(body.replaces) ? body.replaces : null;
    const old = replacesId ? await findEntry(replacesId) : null;
    if (replacesId && !old) return json(404, { error: "not found" });

    if (!(await takeCall(today, LIMIT))) return json(429, { error: "daily limit", limit: LIMIT });

    const before = await buildToday(today, { history: false });
    if (old) {
      const skip = new Set([...(old.data.notion?.foodRows || []), ...(old.data.notion?.waterRows || [])]);
      before.food = before.food.filter((r) => !skip.has(r.id) && r.entry !== old.id);
      before.drinks = before.drinks.filter((r) => !skip.has(r.id) && r.entry !== old.id);
    }
    const now = new Date();
    const t0 = Date.now();
    const time = timeLabel(now);
    let model, result;
    try {
      ({ model, result } = await analyze({
        text, images, audio: audio || null, photos: images.length, hasAudio: !!audio,
        now: `${today} ${time}`, eaten: before.food, drunk: before.drinks,
        spentToday: before.spends.filter((x) => !old || x.entry !== old.id).reduce((t, x) => t + x.baht, 0)
      }));
    } catch (e) {
      console.error("gemini error", e.message);
      return json(502, { error: e.busy ? "gemini busy" : "gemini failed", detail: e.message, tries: e.tries || 1 });
    }
    // A photo should be enough (typed words are optional extra detail). If Gemini still asks for more, ask it once more, firmly, to log what it sees.
    // (Same daily count: this is one log.)
    const left = (process.env.VERCEL ? 50000 : 24000) - (Date.now() - t0);
    if (result.notFood && images.length && !audio && left > 9000) {
      console.error("photo came back asking:", result.question);
      try {
        const again = await analyze({
          text, images, audio: null, photos: images.length, hasAudio: false, firm: true, budgetMs: left - 3000,
          now: `${today} ${time}`, eaten: before.food, drunk: before.drinks,
          spentToday: before.spends.filter((x) => !old || x.entry !== old.id).reduce((t, x) => t + x.baht, 0)
        });
        if (!again.result.notFood) ({ model, result } = again);
      } catch (e) { console.error("gemini photo retry", e.message); }
    }
    if (result.notFood) return json(200, { entry: { result, saved: false }, today: before });

    if (old) {
      try { await removeRows(old); }
      catch (e) { console.error("notion replace error", e.message); return json(502, { error: "notion failed", detail: e.message }); }
      await deleteEntry(old);
    }

    const id = randomUUID();
    const data = { time, model, input: { text, photos: images.length, voice: !!audio }, result };
    data.notion = { foodRows: [], waterRows: [], spendRows: [] };
    if (notionOn() && result.items.length) {
      try {
        const n = await addToNotion(today, time, result.items);
        data.notion.foodRows = n.foodRows; data.notion.waterRows = n.waterRows;
      } catch (e) {
        console.error("notion add error", e.message);
        data.notionError = e.message;
      }
    }
    if (spendOn() && result.spend.length) {
      try { data.notion.spendRows = (await addSpends(today, result.spend)).spendRows; }
      catch (e) { console.error("notion spend error", e.message); data.spendError = e.message; }
    }
    data.saved = { food: notionOn() && !!result.items.length && !data.notionError, money: spendOn() && !!result.spend.length && !data.spendError };
    await saveEntry({ id, day: today, at: now.toISOString(), data });
    return json(200, { entry: { id, saved: true, ...data }, today: await buildToday(today) });
  } catch (e) {
    console.error("log error", e);
    return json(500, { error: "server error" });
  }
};

