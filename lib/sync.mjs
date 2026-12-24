// Puts logged entries on the Notion pages after the app has already shown them. An entry stays `pending`
// until that worked, so nothing is lost if the app is closed or Notion is slow: the next visit finishes the job.
import { addDays } from "./common.mjs";
import { notionOn, spendOn, addToNotion, removeFromNotion, addSpends, removeSpends } from "./notion.mjs";
import { entries, saveEntry, lock } from "./store.mjs";

export const syncOn = () => notionOn() || spendOn();

async function syncOne(e) {
  const d = e.data, n = (d.notion = d.notion || { foodRows: [], waterRows: [], spendRows: [] });
  const items = d.result?.items || [], spend = (d.result?.spend || []).filter((x) => !x.removed);
  // "Not correct": the rows of the log this one replaced come off first.
  if (d.dropRows) {
    const o = d.dropRows;
    if (notionOn() && (o.foodRows?.length || o.waterRows?.length)) await removeFromNotion(e.day, o.foodRows, o.waterRows);
    if (spendOn() && o.spendRows?.length) await removeSpends(e.day, o.spendRows);
    d.dropRows = null; await saveEntry(e);
  }
  const live = items.map((it, i) => i).filter((i) => !items[i].removed);
  if (notionOn() && items.length && (!n.foodRows.length || !n.waterRows.length)) {
    // What was written before a failure is kept, so trying again doesn't add it twice.
    const out = { foodRows: n.foodRows.length ? live.map((i) => n.foodRows[i]) : [], waterRows: n.waterRows };
    try { await addToNotion(e.day, d.time, live.map((i) => items[i]), items.filter((it) => it.waterMl > 0), out); }
    finally { if (out.foodRows.length) n.foodRows = items.map((_, i) => (live.includes(i) ? out.foodRows[live.indexOf(i)] : null)); n.waterRows = out.waterRows; }
  }
  if (spendOn() && spend.length && !n.spendRows.length) n.spendRows = (await addSpends(e.day, spend)).spendRows;
}

// Saves everything still pending from today and yesterday. False when another request is busy with it for too long.
export async function syncPending(day, wait = 25000) {
  if (!syncOn()) return true;
  const release = await lock("sync", 58, wait);
  if (!release) return false;
  try {
    for (let round = 0; round < 12; round++) {
      const todo = [...(await entries(day)), ...(await entries(addDays(day, -1)))].filter((e) => e.data.pending).reverse();
      if (!todo.length) return true;
      const e = todo[0], d = e.data;
      try { await syncOne(e); d.pending = false; d.notionError = null; }
      catch (err) {
        console.error("notion sync", err.message);
        d.syncTries = (d.syncTries || 0) + 1; d.notionError = err.message;
        if (d.syncTries >= 6) d.pending = false; // keeps the entry in Fuel and stops trying
        await saveEntry(e);
        return false;
      }
      d.saved = { food: notionOn() && !!d.result?.items?.length, money: spendOn() && !!d.result?.spend?.length };
      await saveEntry(e);
    }
    return true;
  } finally { await release(); }
}
