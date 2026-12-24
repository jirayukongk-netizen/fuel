// DELETE /api/item?list=food|drinks|spends&i=<row number>&id=<row id> -> removes one row of today's lists
// (press and hold in the app). Header x-sync-key. With Notion set up, the row comes off the Notion page and
// the totals lines are recounted; otherwise it comes off the app's own log.
import { syncKeyOk, dayOf, json } from "../lib/common.mjs";
import { removeFromNotion, removeSpends } from "../lib/notion.mjs";
import { buildToday } from "../lib/today.mjs";
import { entries, saveEntry, lock } from "../lib/store.mjs";

const LISTS = { food: "food", drinks: "drinks", spends: "spends" };

function recount(r) {
  const items = (r.items || []).filter((x) => !x.removed);
  r.kcal = items.reduce((s, x) => s + (x.kcal || 0), 0);
  r.protein = items.reduce((s, x) => s + (x.protein || 0), 0);
  r.waterMl = (r.items || []).reduce((s, x) => s + (x.waterMl || 0), 0);
  r.baht = Math.round((r.spend || []).filter((x) => !x.removed).reduce((s, x) => s + (x.baht || 0), 0) * 100) / 100;
}

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { error: "not configured" });
  if (!syncKeyOk(req)) return json(401, { error: "unauthorized" });
  if (req.method !== "DELETE") return json(405, { error: "method not allowed" }, { allow: "DELETE" });
  let release = null;
  try {
    release = await lock("sync", 58, 20000); // not while a log is on its way to Notion
    if (!release) return json(503, { error: "busy" });
    const u = new URL(req.url);
    const list = LISTS[u.searchParams.get("list")];
    const i = Number(u.searchParams.get("i"));
    const want = u.searchParams.get("id") || "";
    if (!list || !Number.isInteger(i) || i < 0 || i > 500) return json(400, { error: "bad request" });
    const day = dayOf();
    const t = await buildToday(day, { history: false });
    const row = t[list][i];
    // The list may have changed since the app drew it: only delete the row the person pressed.
    const name = u.searchParams.get("name");
    if (!row || (want && row.id !== want) || (!want && name && !name.startsWith(row.name || row.what))) return json(409, { error: "changed", today: await buildToday(day) });
    const todays = await entries(day);
    if (row.id) {
      if (list === "spends") await removeSpends(day, [row.id]);
      else await removeFromNotion(day, list === "food" ? [row.id] : [], list === "drinks" ? [row.id] : []);
      // Forget the row in the log entry that added it, so Undo or Not correct won't try it again.
      const key = { food: "foodRows", drinks: "waterRows", spends: "spendRows" }[list];
      for (const e of todays) {
        const ids = e.data.notion?.[key];
        const j = ids ? ids.indexOf(row.id) : -1;
        if (j >= 0) { ids[j] = null; await saveEntry(e); }
      }
    } else {
      const e = todays.find((x) => x.id === row.entry);
      const r = e?.data?.result;
      const it = list === "spends" ? r?.spend?.[row.ix] : r?.items?.[row.ix];
      if (!it) return json(409, { error: "changed", today: await buildToday(day) });
      if (list === "drinks") it.waterMl = 0; else it.removed = true;
      recount(r);
      await saveEntry(e);
    }
    return json(200, { ok: true, today: await buildToday(day) });
  } catch (e) {
    console.error("item delete error", e.message);
    return json(502, { error: "delete failed", detail: e.message });
  } finally { if (release) await release(); }
};

