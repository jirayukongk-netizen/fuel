// Fuel's own log, kept in Upstash Redis (added to the Vercel project from the Storage tab).
//   fuel:log:<YYYY-MM-DD>   that day's logs: [{ id, day, at, data }]
//   fuel:idx:<id>           which day a log is in
//   fuel:calls:<YYYY-MM-DD> Gemini calls made that day
//   fuel:emoji              emoji picked for food names: { name: emoji }
//   fuel:drink              warnings for drinks: { name: { sugary, soda, caffeine } }
//   fuel:move               exercise (server/exercise.mjs): { "YYYY-MM-DD|id": { kcal, at } }
//   fuel:rate               fat and verdict for foods: { "name|kcal": { fatAmount, fat, verdict } }
import { kcalLimit } from "./common.mjs";

const URL_ = () => (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").replace(/\/+$/, "");
const TOKEN = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
export const storeOn = () => !!(URL_() && TOKEN());

export async function cmd(...args) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(URL_(), { method: "POST", headers: { authorization: "Bearer " + TOKEN(), "content-type": "application/json" }, body: JSON.stringify(args), signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error("redis " + r.status + " " + (j.error || ""));
    return j.result;
  } finally { clearTimeout(timer); }
}
// Exercise, by day: { "YYYY-MM-DD": [{ id, kcal, at }] }, oldest first. One field per workout, so nothing is overwritten.
export async function moves() {
  const flat = (await cmd("HGETALL", "fuel:move")) || [], out = {};
  for (let i = 0; i < flat.length; i += 2) {
    const [day, id] = flat[i].split("|");
    (out[day] = out[day] || []).push({ id, ...JSON.parse(flat[i + 1]) });
  }
  for (const list of Object.values(out)) list.sort((a, b) => (a.at < b.at ? -1 : 1));
  return out;
}
export const burnedIn = (list) => (list || []).reduce((s, x) => s + (x.kcal || 0), 0);
export const putMove = (day, id, kcal) => (kcal ? cmd("HSET", "fuel:move", day + "|" + id, JSON.stringify({ kcal, at: new Date().toISOString() })) : cmd("HDEL", "fuel:move", day + "|" + id));
// That day's calorie limit, exercise included. The plain limit when the store doesn't answer.
export const limitOn = async (day) => kcalLimit(burnedIn((await moves().catch(() => ({})))[day]));
const getJSON = async (k) => { const v = await cmd("GET", k); return v == null ? null : JSON.parse(v); };
// Logs from before 6.93 can hold the ids of older drinks after their own, and undoing one took those drinks off too:
// only a log's own drinks are kept.
const ownRows = (e) => {
  const n = e.data?.notion;
  if (n?.waterRows) n.waterRows = n.waterRows.slice(0, (e.data.result?.items || []).filter((it) => it.waterMl > 0).length);
  return e;
};
const dayList = async (day) => ((await getJSON("fuel:log:" + day)) || []).map(ownRows);

// One request at a time for `name`. Returns a function that lets go, or null when it stayed busy for `wait` ms.
export async function lock(name, ttl, wait) {
  const key = "fuel:lock:" + name, me = Math.random().toString(36).slice(2), end = Date.now() + wait;
  for (;;) {
    if ((await cmd("SET", key, me, "NX", "EX", String(ttl))) === "OK") return async () => { try { if ((await cmd("GET", key)) === me) await cmd("DEL", key); } catch {} };
    if (Date.now() > end) return null;
    await new Promise((ok) => setTimeout(ok, 150 + Math.random() * 150));
  }
}
// A day's log is one list, so two logs saved at the same moment take turns.
async function changeDay(day, fn) {
  const release = await lock("day:" + day, 10, 9000);
  if (!release) throw new Error("day busy");
  try { await cmd("SET", "fuel:log:" + day, JSON.stringify(fn(await dayList(day)))); } finally { await release(); }
}

export async function saveEntry(entry) {
  let isNew = false;
  await changeDay(entry.day, (list) => {
    const i = list.findIndex((e) => e.id === entry.id);
    if (i >= 0) list[i] = entry; else { list.push(entry); isNew = true; }
    return list;
  });
  if (isNew) await cmd("SET", "fuel:idx:" + entry.id, entry.day);
}
export async function findEntry(id) {
  const day = await cmd("GET", "fuel:idx:" + id);
  if (!day) return null;
  return (await dayList(day)).find((e) => e.id === id) || null;
}
export async function deleteEntry(entry) {
  await changeDay(entry.day, (list) => list.filter((e) => e.id !== entry.id));
  await cmd("DEL", "fuel:idx:" + entry.id);
}
// All entries whose day starts with `prefix` ("2026-12-22" for one day, "2026-12" for a month), newest first.
export async function entries(prefix) {
  let all;
  if (/^\d{4}-\d{2}-\d{2}$/.test(prefix)) all = await dayList(prefix);
  else {
    const keys = []; let cursor = "0";
    do { const [next, found] = await cmd("SCAN", cursor, "MATCH", "fuel:log:" + prefix + "*", "COUNT", "200"); keys.push(...found); cursor = next; } while (cursor !== "0");
    const vals = keys.length ? await cmd("MGET", ...keys) : [];
    all = vals.filter(Boolean).map((v) => JSON.parse(v)).flat();
  }
  return all.sort((a, b) => (a.at < b.at ? 1 : -1));
}
// Counts one Gemini call; returns false when today's limit is reached.
export async function takeCall(day, limit) {
  const key = "fuel:calls:" + day;
  const n = await cmd("INCR", key);
  if (n === 1) await cmd("EXPIRE", key, String(3 * 86400));
  if (n > limit) { await cmd("DECR", key); return false; }
  return true;
}
// Emoji picked for a food or drink name, kept so each name is asked about once.
export async function cachedEmojis(names) {
  const map = (await getJSON("fuel:emoji").catch(() => null)) || {};
  const out = {};
  for (const n of names) if (map[n.toLowerCase()]) out[n] = map[n.toLowerCase()];
  return out;
}
export async function saveEmojis(got) {
  if (!Object.keys(got).length) return;
  const map = (await getJSON("fuel:emoji").catch(() => null)) || {};
  for (const [n, e] of Object.entries(got)) map[n.toLowerCase().slice(0, 120)] = e;
  await cmd("SET", "fuel:emoji", JSON.stringify(map)).catch(() => {});
}
// Fat and verdict per food, kept so each food is asked about once. The calories are part of the key,
// because a bigger portion of the same food can rate differently.
const rateKey = (f) => f.name.toLowerCase().slice(0, 120) + "|" + (f.kcal || 0);
export async function cachedRatings(foods) {
  const map = (await getJSON("fuel:rate").catch(() => null)) || {};
  const out = {};
  for (const f of foods) if (map[rateKey(f)]) out[f.name] = map[rateKey(f)];
  return out;
}
export async function saveRatings(foods, got) {
  if (!Object.keys(got).length) return;
  const map = (await getJSON("fuel:rate").catch(() => null)) || {};
  for (const f of foods) if (got[f.name]) map[rateKey(f)] = got[f.name];
  await cmd("SET", "fuel:rate", JSON.stringify(map)).catch(() => {});
}
// Thai names, by their English one: fuel:th { "basil chicken on rice, 1 plate": "ข้าวกะเพราไก่ 1 จาน" }
const thKey = (n) => n.toLowerCase().slice(0, 160);
export async function cachedThai(names) {
  if (!names.length) return {};
  const vals = await cmd("HMGET", "fuel:th", ...names.map(thKey)), out = {};
  names.forEach((n, i) => { if (vals?.[i]) out[n] = vals[i]; });
  return out;
}
export async function saveThai(got) {
  const flat = Object.entries(got).filter(([k, v]) => k && v).flatMap(([k, v]) => [thKey(k), v]);
  if (flat.length) await cmd("HSET", "fuel:th", ...flat).catch(() => {});
}
// Sugary, soda and caffeine per drink name, kept so each drink is asked about once.
export async function cachedDrinks(names) {
  const map = (await getJSON("fuel:drink").catch(() => null)) || {};
  const out = {};
  for (const n of names) if (map[n.toLowerCase().slice(0, 120)]) out[n] = map[n.toLowerCase().slice(0, 120)];
  return out;
}
export async function saveDrinks(got) {
  if (!Object.keys(got).length) return;
  const map = (await getJSON("fuel:drink").catch(() => null)) || {};
  for (const [n, v] of Object.entries(got)) map[n.toLowerCase().slice(0, 120)] = v;
  await cmd("SET", "fuel:drink", JSON.stringify(map)).catch(() => {});
}
// Days already read from Notion for Wrapped: fuel:wrap:<YYYY-MM-DD>
export async function keptDays(days) {
  const vals = days.length ? await cmd("MGET", ...days.map((d) => "fuel:wrap:" + d)) : [];
  return new Map(vals.filter(Boolean).map((v) => { const d = JSON.parse(v); return [d.day, d]; }));
}
// "Crap or useful" for purchases that were added from the chat, by Notion row: fuel:worth { rowId: "crap" | "useful" }
export const worths = async () => (await getJSON("fuel:worth")) || {};
export async function saveWorth(id, v) { const m = await worths(); if (v) m[id] = v; else delete m[id]; await cmd("SET", "fuel:worth", JSON.stringify(m)); }
export const forgetDay = (day) => cmd("DEL", "fuel:wrap:" + day);
export const keepDay = (d) => cmd("SET", "fuel:wrap:" + d.day, JSON.stringify(d));
// Bank slips (server/slip.mjs). Only hashes are kept, never the slip's text or account numbers:
//   fuel:slip:<hash>   the log a slip became, so the same slip is never logged twice ("-" when it wasn't spending)
//   fuel:payee         what to do with a payee next time: { hash: "skip" | category }
const SLIP_DAYS = 120 * 86400;
// Marks a slip as seen. Returns null the first time, or what was kept for it before.
export async function claimSlip(h, val) {
  if ((await cmd("SET", "fuel:slip:" + h, val, "NX", "EX", String(SLIP_DAYS))) === "OK") return null;
  return (await cmd("GET", "fuel:slip:" + h)) || "-";
}
export const setSlip = (h, val) => cmd("SET", "fuel:slip:" + h, val, "EX", String(SLIP_DAYS));
export const payeeRules = async () => (await getJSON("fuel:payee").catch(() => null)) || {};
export async function savePayeeRule(h, v) { const m = await payeeRules(); m[h] = v; await cmd("SET", "fuel:payee", JSON.stringify(m)); }
export const forgetSlip = (h) => cmd("DEL", "fuel:slip:" + h);
// Kept and Sprout (server/save.mjs): fuel:save is a hash with one field per record, so two devices never overwrite each other's list.
export async function savings() {
  const flat = (await cmd("HGETALL", "fuel:save")) || [], out = {};
  for (let i = 0; i < flat.length; i += 2) out[flat[i]] = JSON.parse(flat[i + 1]);
  return out;
}
export const putSaving = (id, data) => (data ? cmd("HSET", "fuel:save", id, JSON.stringify(data)) : cmd("HDEL", "fuel:save", id));
