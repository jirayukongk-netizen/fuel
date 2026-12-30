// Press and hold a row of today's lists in the app:
// DELETE /api/item?list=food|drinks|spends&i=<row number>&id=<row id>&entry=<log id>&ix=<item number>&name=<label> -> removes it
// PATCH  /api/item  { list, i, id, entry, ix, name, set } -> changes it. set: { name, kcal, protein }, { name, ml }, { what, category, baht } or { worth: "crap" | "useful" | "" } (purchases)
// Header x-sync-key. With Notion set up, the row on the Notion page changes and the totals lines are recounted;
// the app's own log always changes too.
import { syncKeyOk, dayOf, json, fmt, baht } from "../lib/common.mjs";
import { SPEND_CATS } from "../lib/gemini.mjs";
import { removeFromNotion, removeSpends, editInNotion, editSpends } from "../lib/notion.mjs";
import { buildToday } from "../lib/today.mjs";
import { inThai, toEnglish } from "../lib/thai.mjs";
import { entries, saveEntry, lock, forgetDay, saveWorth } from "../lib/store.mjs";

const LISTS = { food: "food", drinks: "drinks", spends: "spends" };

function recount(r) {
  const items = (r.items || []).filter((x) => !x.removed);
  r.kcal = items.reduce((s, x) => s + (x.kcal || 0), 0);
  r.protein = items.reduce((s, x) => s + (x.protein || 0), 0);
  r.waterMl = (r.items || []).reduce((s, x) => s + (x.waterMl || 0), 0);
  r.baht = Math.round((r.spend || []).filter((x) => !x.removed).reduce((s, x) => s + (x.baht || 0), 0) * 100) / 100;
}

const KEY = { food: "foodRows", drinks: "waterRows", spends: "spendRows" };
// The parts of a log in the order their Notion rows are in (see lib/sync.mjs).
const parts = (e, list) => {
  const r = e.data.result || {};
  return list === "spends" ? (r.spend || []).filter((x) => !x.removed) : list === "drinks" ? (r.items || []).filter((x) => x.waterMl > 0) : r.items || [];
};
// The row the person pressed. The list may have changed since the app drew it, and a row that was still on its way
// to Notion may have its own id by now. Null when it can't be told for sure.
function find(rows, todays, list, q) {
  if (q.id) return rows.find((r) => r.id === q.id) || null;
  if (q.entry && Number.isInteger(q.ix)) {
    const e = todays.find((x) => x.id === q.entry); if (!e) return null;
    const own = rows.find((r) => !r.id && r.entry === q.entry && r.ix === q.ix); if (own) return own;
    const it = (list === "spends" ? e.data.result?.spend : e.data.result?.items)?.[q.ix], id = it && e.data.notion?.[KEY[list]]?.[parts(e, list).indexOf(it)];
    return (id && rows.find((r) => r.id === id)) || null;
  }
  const r = rows[q.i];
  return r && !r.id && (!q.name || q.name.startsWith(r.name || r.what)) ? r : null;
}
// The log and the item in it that a row came from. Null for rows added from the chat.
function source(todays, list, row) {
  for (const e of todays) {
    if (row.id) { const j = (e.data.notion?.[KEY[list]] || []).indexOf(row.id); if (j >= 0) return { e, it: parts(e, list)[j] }; }
    else if (e.id === row.entry) return { e, it: (list === "spends" ? e.data.result?.spend : e.data.result?.items)?.[row.ix] };
  }
  return null;
}
// What may be changed, cleaned up. Null when something isn't right.
function cleanSet(list, s) {
  const name = (v) => (typeof v === "string" ? v.replace(/\[/g, "(").replace(/\]/g, ")").replace(/\s+/g, " ").trim().slice(0, 160) : "");
  const num = (v, min, max) => { const n = typeof v === "number" ? v : NaN; return n >= min && n <= max ? n : null; };
  if (!s || typeof s !== "object") return null;
  if (list === "spends" && "worth" in s) return ["crap", "useful", ""].includes(s.worth) ? { worth: s.worth } : null;
  let out;
  if (list === "food") out = { name: name(s.name), kcal: num(s.kcal, 0, 10000), protein: num(s.protein, 0, 1000) };
  else if (list === "drinks") out = { name: name(s.name), ml: num(s.ml, 1, 10000) };
  else out = { what: name(s.what), category: name(s.category), baht: num(s.baht, 0.01, 1e6) };
  for (const k of ["kcal", "protein", "ml"]) if (typeof out[k] === "number") out[k] = Math.round(out[k]);
  if (typeof out.baht === "number") out.baht = Math.round(out.baht * 100) / 100;
  return Object.values(out).every((v) => v !== null && v !== "") && out.ml !== 0 && out.baht !== 0 ? out : null;
}

async function change(day, todays, list, row, set) {
  const src = source(todays, list, row), it = src?.it, n = src?.e.data.notion || {};
  if ("worth" in set) { // only kept in Fuel, not on the Notion page
    if (it) { it.worth = set.worth; await saveEntry(src.e); } else if (row.id) await saveWorth(row.id, set.worth);
    return;
  }
  const renamed = set.name !== undefined && set.name !== row.name;
  const rows = row.id ? [{ id: row.id, keepDish: list === "food",
    cells: list === "food" ? { 1: set.name, 2: fmt(set.kcal), 3: fmt(set.protein) } : list === "drinks" ? { 1: set.name, 2: fmt(set.ml) } : { 0: set.what, 1: set.category, 2: baht(set.baht) } }] : [];
  // A latte is on both the food and the water list: a new name goes on both.
  if (it && renamed && list !== "spends") {
    const other = list === "food" ? "drinks" : "food", id = (n[KEY[other]] || [])[parts(src.e, other).indexOf(it)];
    if (id) rows.push({ id, keepDish: other === "food", cells: { 1: set.name } });
  }
  if (rows.length) await (list === "spends" ? editSpends : editInNotion)(day, rows);
  if (!it) return;
  if (list === "spends") { if (set.what !== it.what) delete it.emoji; Object.assign(it, set); }
  else {
    const counted = list === "food" && (set.kcal !== it.kcal || set.protein !== it.protein);
    if (list === "food") Object.assign(it, { name: set.name, kcal: set.kcal, protein: set.protein });
    else Object.assign(it, { name: set.name, waterMl: set.ml });
    if (counted) delete it.label; // no longer what the pack says
    if (counted || renamed) for (const k of ["verdict", "fat", "fatAmount"]) delete it[k]; // rated again by lib/today.mjs
    if (renamed) for (const k of ["emoji", "drink", "sugary", "soda", "caffeine"]) delete it[k];
  }
  recount(src.e.data.result);
  await saveEntry(src.e);
}

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { error: "not configured" });
  if (!syncKeyOk(req)) return json(401, { error: "unauthorized" });
  if (req.method !== "DELETE" && req.method !== "PATCH") return json(405, { error: "method not allowed" }, { allow: "DELETE, PATCH" });
  let release = null;
  try {
    const edit = req.method === "PATCH", p = new URL(req.url).searchParams;
    let q;
    if (edit) { try { q = await req.json(); } catch {} if (!q || typeof q !== "object") return json(400, { error: "bad request" }); }
    else q = { list: p.get("list"), i: Number(p.get("i")), id: p.get("id"), entry: p.get("entry"), ix: p.get("ix") ? Number(p.get("ix")) : null, name: p.get("name") };
    const list = Object.hasOwn(LISTS, q.list) ? LISTS[q.list] : null, set = edit && list ? cleanSet(list, q.set) : null;
    if (!list || !Number.isInteger(q.i) || q.i < 0 || q.i > 500 || (edit && !set)) return json(400, { error: "bad request" });
    if (typeof q.name !== "string") q.name = "";
    // A name typed in Thai is kept in English underneath, like all the others.
    for (const k of ["name", "what"]) if (set?.[k]) set[k] = (await toEnglish(set[k])).replace(/\[/g, "(").replace(/\]/g, ")").slice(0, 160);
    release = await lock("sync", 58, 20000); // not while a log is on its way to Notion
    if (!release) return json(503, { error: "busy" });
    const day = dayOf();
    const t = await buildToday(day, { history: false });
    const todays = await entries(day);
    const row = find(t[list], todays, list, q);
    if (!row) return json(409, { error: "changed", today: await inThai(req, await buildToday(day)) });
    if (edit) {
      // One of Fuel's own categories, or the one the row already has (the chat uses a few more).
      if (set.category && set.category !== row.category && !SPEND_CATS.includes(set.category)) return json(400, { error: "bad request" });
      await change(day, todays, list, row, set);
      await forgetDay(day).catch(() => {});
      return json(200, { ok: true, today: await inThai(req, await buildToday(day)) });
    }
    if (row.id) {
      if (list === "spends") await removeSpends(day, [row.id]);
      else await removeFromNotion(day, list === "food" ? [row.id] : [], list === "drinks" ? [row.id] : []);
      // Forget the row in the log entry that added it, so Undo or Not correct won't try it again.
      const key = KEY[list];
      for (const e of todays) {
        const ids = e.data.notion?.[key];
        const j = ids ? ids.indexOf(row.id) : -1;
        if (j >= 0) { ids[j] = null; await saveEntry(e); }
      }
    } else {
      const e = todays.find((x) => x.id === row.entry);
      const r = e?.data?.result;
      const it = list === "spends" ? r?.spend?.[row.ix] : r?.items?.[row.ix];
      if (!it) return json(409, { error: "changed", today: await inThai(req, await buildToday(day)) });
      if (list === "drinks") it.waterMl = 0; else it.removed = true;
      recount(r);
      await saveEntry(e);
    }
    return json(200, { ok: true, today: await inThai(req, await buildToday(day)) });
  } catch (e) {
    console.error("item", req.method, "error", e.message);
    return json(502, { error: req.method === "PATCH" ? "edit failed" : "delete failed", detail: e.message });
  } finally { if (release) await release(); }
};

