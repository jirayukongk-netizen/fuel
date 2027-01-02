// /api/version: the version tracker's one endpoint. Header x-sync-key, the same key as Fuel.
//   GET               { me, log }
//   POST { op, ... }  setup, add, habit, edit, remove (public/version/rules.js says what each does)
// Every answer holds the whole log, so every phone ends up showing the same thing. It keeps its own data in Redis:
//   version:me   { birthday, from, n }      version:log  { id: line }
import { syncKeyOk, json, dayOf, addDays } from "../lib/common.mjs";
import { storeOn, cmd, lock } from "../lib/store.mjs";
import { apply } from "../public/version/rules.js";

async function load() {
  const [me, flat] = await Promise.all([cmd("GET", "version:me"), cmd("HGETALL", "version:log")]);
  return { me: me ? JSON.parse(me) : null, log: (flat || []).filter((_, i) => i % 2).map((s) => JSON.parse(s)).sort((a, b) => (a.at < b.at ? -1 : 1)) };
}
// When it happened on the phone, which can be a while ago without internet. Never later than now.
const when = (t) => (typeof t === "string" && Date.parse(t) <= Date.now() ? new Date(t) : new Date()).toISOString();

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { error: "not configured" });
  if (!syncKeyOk(req)) return json(401, { error: "unauthorized" });
  if (!storeOn()) return json(503, { error: "no storage" });
  let release;
  try {
    if (req.method === "GET") return json(200, await load());
    if (req.method !== "POST") return json(405, { error: "method not allowed" }, { allow: "GET, POST" });
    let b; try { b = await req.json(); } catch { return json(400, { error: "bad json" }); }
    if (!b || typeof b !== "object") return json(400, { error: "bad request" });
    release = await lock("version", 15, 12000); // changes take turns, so two phones don't overwrite each other
    if (!release) return json(503, { error: "busy" });
    const g = await load(), r = apply(g, { ...b, when: when(b.when) }, addDays(dayOf(), 1)); // a day of room for a phone in another time zone
    if (r.me) await cmd("SET", "version:me", JSON.stringify(r.me));
    if (r.put.length) await cmd("HSET", "version:log", ...r.put.flatMap((x) => [x.id, JSON.stringify(x)]));
    if (r.drop.length) await cmd("HDEL", "version:log", ...r.drop);
    return json(200, { ok: true, ...g });
  } catch (e) {
    if (e.status) return json(e.status, { error: e.message });
    console.error("version error", e);
    return json(500, { error: "server error" });
  } finally { if (release) await release(); }
};
