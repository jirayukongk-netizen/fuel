// POST   /api/log  { text?, images?: [{ mime, data(base64) }], audio?: { mime, data }, quick?: result, sofar?, replaces?: id, stream: true }
//        -> the answer comes in pieces while Gemini writes it, is saved in Fuel, and then goes to Notion
// POST   /api/log  { sync: true } -> finishes what still has to go to Notion
// DELETE /api/log?id=...  -> undoes a meal logged by the app (also removes its Notion rows)
// Header x-sync-key. At most FOOD_DAILY_LIMIT Gemini calls a day (default 40).
import { randomUUID } from "node:crypto";
import { syncKeyOk, dayOf, timeLabel, json } from "../lib/common.mjs";
import { analyze, parseResult, cleanOnly, keepOnly } from "../lib/gemini.mjs";
import { notionOn, spendOn, removeFromNotion, removeSpends } from "../lib/notion.mjs";
import { syncOn, syncPending } from "../lib/sync.mjs";
import { buildToday } from "../lib/today.mjs";
import { saveEntry, findEntry, deleteEntry, takeCall, lock, limitOn, saveThai } from "../lib/store.mjs";
import { isThai, inThai, pairs } from "../lib/thai.mjs";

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

const n0 = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 20000) : 0; };
const words = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
// What the app already shows for today, so Gemini can judge the day without waiting for Notion.
function soFar(x) {
  if (!x || !Array.isArray(x.food) || !Array.isArray(x.drinks)) return null;
  return {
    food: x.food.slice(0, 60).map((r) => ({ time: words(r?.time, 20), name: words(r?.name, 160), kcal: n0(r?.kcal), protein: n0(r?.protein) })),
    drinks: x.drinks.slice(0, 60).map((r) => ({ time: words(r?.time, 20), name: words(r?.name, 160), ml: n0(r?.ml) })),
    spent: n0(x.spent)
  };
}
// Keeps the function running until `p` ends, even when the app is closed meanwhile (Vercel).
const keepAlive = (p) => { try { globalThis[Symbol.for("@vercel/request-context")]?.get?.()?.waitUntil?.(p); } catch {} };

// Works out one log and saves it in Fuel's own log. Notion comes afterwards (lib/sync.mjs).
// Answers { status, body }; `emit` gets the pieces as they come in.
async function makeLog(body, emit, th) {
  // A log saved a little later (the phone was offline) keeps the time it was made.
  const at = new Date(typeof body?.at === "string" ? body.at : NaN), age = Date.now() - at;
  const now = age >= 0 && age < 36 * 3600000 ? at : new Date(), today = dayOf(now), time = timeLabel(now);
  const text = words(body?.text, 1000).trim();
  const images = (Array.isArray(body?.images) ? body.images : []).slice(0, 4).map((x) => media(x, IMG)).filter(Boolean);
  const audio = media(body?.audio, AUD);
  const quick = body?.quick && typeof body.quick === "object" ? body.quick : null;
  const only = cleanOnly(body?.only); // Food, Water or Money tapped in the app: only those are logged
  if (!text && !images.length && !audio && !quick) return { status: 400, body: { error: "nothing to log" } };
  if (images.reduce((s, x) => s + x.data.length, 0) + (audio?.data.length || 0) > MAX_TOTAL) return { status: 413, body: { error: "too big" } };

  // The app picks the id, so sending the same log twice saves it once.
  const id = UUID.test(body?.id) ? body.id : randomUUID();
  const have = quick && body.id ? await findEntry(id) : null;
  if (have) return { status: 200, body: { entry: { id, ...have.data } } };

  // "Not correct": this log replaces an earlier one, which comes out only once the new answer is in.
  const replacesId = UUID.test(body?.replaces) ? body.replaces : null;
  const old = replacesId ? await findEntry(replacesId) : null;

  let model = words(body?.model, 60) || "app", result = null;
  if (quick) {
    // An answer the person has confirmed: from Gemini a moment ago, or something the app recognised by itself.
    try { result = keepOnly(parseResult(JSON.stringify(quick)), only); } catch {}
    if (!result || result.notFood) return { status: 400, body: { error: "nothing to log" } };
  } else {
    if (!process.env.GEMINI_API_KEY) return { status: 503, body: { error: "no gemini key" } };
    if (!(await takeCall(today, LIMIT))) return { status: 429, body: { error: "daily limit", limit: LIMIT } };
    let sofar = soFar(body?.sofar);
    if (!sofar) { const t = await buildToday(today, { history: false }); sofar = { food: t.food, drinks: t.drinks, spent: t.spent }; }
    const ask = { text, images, audio: audio || null, photos: images.length, hasAudio: !!audio, now: `${today} ${time}`, eaten: sofar.food, drunk: sofar.drinks, spentToday: sofar.spent, limit: await limitOn(today), th, only };
    const part = (p) => emit({ t: "part", ...p }), t0 = Date.now();
    try { ({ model, result } = await analyze(ask, part)); }
    catch (e) {
      console.error("gemini error", e.message);
      return { status: 502, body: { error: e.busy ? "gemini busy" : "gemini failed", detail: e.message, tries: e.tries || 1 } };
    }
    // A photo should be enough. If Gemini still asks for more, ask it once more, firmly, to log what it sees (same daily count).
    const left = (process.env.VERCEL ? 50000 : 24000) - (Date.now() - t0);
    if (result.notFood && images.length && !audio && left > 9000 && (!only || only.includes("food") || only.includes("water"))) {
      console.error("photo came back asking:", result.question);
      try { const again = await analyze({ ...ask, firm: true, budgetMs: left - 3000 }, part); if (!again.result.notFood) ({ model, result } = again); }
      catch (e) { console.error("gemini photo retry", e.message); }
    }
    result = keepOnly(result, only);
    if (result.notFood || body?.hold) return { status: 200, body: { model, entry: { result, saved: false } } }; // hold: nothing is saved until they say it's correct
  }

  await saveThai(pairs(result));
  const data = { time, model, input: { text, photos: images.length || n0(body?.photos), voice: !!audio || !!body?.voice }, result, notion: { foodRows: [], waterRows: [], spendRows: [] }, pending: syncOn() };
  if (old) {
    // The old log's Notion rows (and any it still had to take off) go when this one is synced.
    const release = await lock("sync", 58, 20000);
    if (!release) return { status: 503, body: { error: "busy" } };
    try {
      const o = (await findEntry(old.id)) || old, a = o.data.notion || {}, b = o.data.dropRows || {};
      const all = (k) => [...(a[k] || []), ...(b[k] || [])].filter(Boolean);
      data.dropRows = { foodRows: all("foodRows"), waterRows: all("waterRows"), spendRows: all("spendRows") };
      await saveEntry({ id, day: o.day, at: now.toISOString(), data });
      await deleteEntry(o);
    } finally { await release(); }
  } else await saveEntry({ id, day: today, at: now.toISOString(), data });
  return { status: 200, body: { entry: { id, ...data, saved: false } } };
}

// After a log: onto Notion, then today's numbers from there.
async function finish(id, req) {
  await syncPending(dayOf());
  const e = id ? await findEntry(id) : null;
  return { today: await inThai(req, await buildToday(dayOf())), pending: !!e?.data.pending, saved: e?.data.saved || null, notionError: e?.data.notionError || null };
}

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { error: "not configured" });
  if (!syncKeyOk(req)) return json(401, { error: "unauthorized" });
  try {
    if (req.method === "DELETE") {
      const id = new URL(req.url).searchParams.get("id") || "";
      if (!UUID.test(id)) return json(404, { error: "not found" });
      const release = await lock("sync", 58, 25000); // not while it's on its way to Notion
      if (!release) return json(503, { error: "busy" });
      try {
        const entry = await findEntry(id);
        if (!entry) return json(404, { error: "not found" });
        for (const n of [entry.data.notion || {}, entry.data.dropRows || {}]) {
          if (notionOn() && (n.foodRows?.length || n.waterRows?.length)) await removeFromNotion(entry.day, n.foodRows, n.waterRows);
          if (spendOn() && n.spendRows?.length) await removeSpends(entry.day, n.spendRows);
        }
        await deleteEntry(entry);
      } catch (e) { console.error("notion undo error", e.message); return json(502, { error: "notion failed", detail: e.message }); }
      finally { await release(); }
      return json(200, { ok: true, today: await inThai(req, await buildToday(dayOf())) });
    }
    if (req.method !== "POST") return json(405, { error: "method not allowed" }, { allow: "POST, DELETE" });

    let body;
    try { body = await req.json(); } catch { return json(400, { error: "bad body" }); }
    if (body?.sync) return json(200, await finish(null, req));

    if (!body?.stream) { // a copy of the app from before 4.6 that is still open
      const r = await makeLog(body, () => {}, isThai(req));
      if (r.status !== 200) return json(r.status, r.body);
      const f = await finish(r.body.entry.id, req);
      if (r.body.entry.id) Object.assign(r.body.entry, { saved: f.saved || {}, notionError: f.notionError });
      return json(200, { ...r.body, today: f.today });
    }

    // One JSON object per line: { t: "part" } while Gemini writes, { t: "done" } when it's logged, { t: "synced" } after Notion.
    const enc = new TextEncoder();
    let job;
    const out = new ReadableStream({
      start(c) {
        const emit = (x) => { try { c.enqueue(enc.encode(JSON.stringify(x) + "\n")); } catch {} };
        job = (async () => {
          try {
            const r = await makeLog(body, emit, isThai(req));
            emit(r.status === 200 ? { t: "done", ...r.body } : { t: "error", _status: r.status, ...r.body });
            if (r.status === 200 && r.body.entry.id) emit({ t: "synced", ...(await finish(r.body.entry.id, req)) });
          } catch (e) { console.error("log error", e); emit({ t: "error", _status: 500, error: "server error" }); }
          try { c.close(); } catch {}
        })();
      }
    });
    keepAlive(job);
    return new Response(out, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
  } catch (e) {
    console.error("log error", e);
    return json(500, { error: "server error" });
  }
};
