// Reads and writes the "Water and Calories tracking" Notion page, keeping the layout the chat and the
// Water Today widget already use:
//   ## Tue Dec 22                      (water, one section per day, newest on top, before the Food part)
//   Drunk: 2,010 ml / Left to goal: 390 ml
//   | Time | What | ml |
//   ## Food (calories and protein)
//   ### Tue Dec 22                     (food, newest on top)
//   Calories eaten / Calories left / Protein eaten / Protein left
//   | Time | Food | kcal | Protein g |
// Newest rows go right under the table's header row. Totals are always recounted from the rows,
// so rows added from the chat count too.
import { GOALS, dayLabel, addDays, fmt, baht } from "./common.mjs";
import { limitOn } from "./store.mjs";

const BASE = process.env.NOTION_BASE_URL || "https://api.notion.com";
const VERSION = process.env.NOTION_VERSION || "2022-06-28";
const PAGE = (process.env.NOTION_PAGE_ID || "").replace(/[^0-9a-fA-F]/g, "").slice(-32);
const DAY_RE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) [A-Z][a-z]{2} \d{1,2}$/;

const SPEND_PAGE = (process.env.NOTION_SPEND_PAGE_ID || "").replace(/[^0-9a-fA-F]/g, "").slice(-32);

export const notionOn = () => !!(process.env.NOTION_TOKEN && PAGE.length === 32);
export const spendOn = () => !!(process.env.NOTION_TOKEN && SPEND_PAGE.length === 32);

async function call(method, path, body, tries = 2) {
  for (let i = 0; ; i++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 7000);
    let r;
    try {
      r = await fetch(BASE + "/v1" + path, {
        method,
        headers: {
          authorization: "Bearer " + process.env.NOTION_TOKEN,
          "notion-version": VERSION,
          "content-type": "application/json"
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: ctl.signal
      });
    } catch (e) {
      if (i + 1 < tries) continue;
      throw new Error("notion " + (e.name === "AbortError" ? "timeout" : "network error"));
    } finally { clearTimeout(timer); }
    if (r.status === 429 && i + 1 < tries) {
      const wait = Math.min(5, parseFloat(r.headers.get("retry-after")) || 1);
      await new Promise((ok) => setTimeout(ok, wait * 1000));
      continue;
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`notion ${r.status} ${j.code || ""}`.trim());
    return j;
  }
}

async function children(id) {
  const out = [];
  let cursor;
  do {
    const j = await call("GET", `/blocks/${id}/children?page_size=100${cursor ? "&start_cursor=" + encodeURIComponent(cursor) : ""}`);
    out.push(...(j.results || []));
    cursor = j.has_more ? j.next_cursor : null;
  } while (cursor);
  return out;
}

const plain = (rt) => (rt || []).map((t) => t.plain_text ?? t.text?.content ?? "").join("");
const textOf = (b) => plain(b?.[b?.type]?.rich_text).trim();
const t = (content, bold) => ({ type: "text", text: { content: String(content).slice(0, 1900) }, ...(bold ? { annotations: { bold: true } } : {}) });
const numIn = (s) => { const m = String(s || "").replace(/,/g, "").match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : 0; };

// Finds the water part, the food part and today's sections in the page's top-level blocks.
function layout(blocks, label) {
  const foodAt = blocks.findIndex((b) => b.type === "heading_2" && /^food/i.test(textOf(b)));
  const end = foodAt < 0 ? blocks.length : foodAt;
  const section = (from, to, type) => {
    const i = blocks.findIndex((b, k) => k >= from && k < to && b.type === type && textOf(b) === label);
    if (i < 0) return null;
    let j = i + 1;
    while (j < to && blocks[j].type !== type && !(type === "heading_3" && blocks[j].type === "heading_2")) j++;
    const part = blocks.slice(i + 1, j);
    return { heading: blocks[i], para: part.find((b) => b.type === "paragraph"), table: part.find((b) => b.type === "table") };
  };
  // Where a new day section goes: before the newest day section that exists, or at the end of that part.
  const insertAfter = (from, to, type) => {
    const i = blocks.findIndex((b, k) => k >= from && k < to && b.type === type && DAY_RE.test(textOf(b)));
    if (i > 0) return blocks[i - 1].id;
    if (i < 0 && to > 0) return blocks[to - 1].id;
    return null;
  };
  return {
    foodAt,
    water: section(0, end, "heading_2"),
    food: foodAt < 0 ? null : section(foodAt + 1, blocks.length, "heading_3"),
    waterAfter: insertAfter(0, end, "heading_2"),
    foodAfter: foodAt < 0 ? null : insertAfter(foodAt + 1, blocks.length, "heading_3")
  };
}

async function rowsOf(tableId) {
  const rows = await children(tableId);
  const cells = (r) => (r.table_row?.cells || []).map(plain);
  return { header: rows[0], rows: rows.slice(1).map((r) => ({ id: r.id, cells: cells(r) })) };
}

function foodPara(kcal, protein, limit) {
  const left = limit - kcal, pLeft = GOALS.protein - protein;
  return [
    t("Calories eaten:", true), t(` ${fmt(kcal)} kcal\n`),
    t("Calories left:", true), t(left >= 0 ? ` ${fmt(left)} kcal\n` : ` 0 kcal (${fmt(-left)} over)\n`),
    t("Protein eaten:", true), t(` ${fmt(protein)} g\n`),
    t("Protein left:", true), t(pLeft > 0 ? ` ${fmt(pLeft)} g` : " 0 g (goal reached)")
  ];
}
function waterPara(ml) {
  const left = GOALS.water - ml;
  return [t("Drunk:", true), t(` ${fmt(ml)} ml\n`), t("Left to goal:", true), t(left > 0 ? ` ${fmt(left)} ml` : " 0 ml (goal reached)")];
}
const row = (cells) => ({ object: "block", type: "table_row", table_row: { cells: cells.map((c) => [t(c)]) } });

async function makeSection(after, headingType, label, para, header) {
  const made = await call("PATCH", `/blocks/${PAGE}/children`, {
    ...(after ? { after } : {}),
    children: [
      { object: "block", type: headingType, [headingType]: { rich_text: [t(label)] } },
      { object: "block", type: "paragraph", paragraph: { rich_text: para } },
      { object: "block", type: "table", table: { table_width: header.length, has_column_header: true, has_row_header: false, children: [row(header)] } }
    ]
  });
  const [h, p, tb] = made.results || [];
  return { heading: h, para: p, table: tb };
}

const sum = (rows, col) => rows.reduce((s, r) => s + numIn(r.cells[col]), 0);

async function writeTotals(sec, kind, day) {
  const { rows } = await rowsOf(sec.table.id);
  const totals = kind === "food" ? { kcal: sum(rows, 2), protein: sum(rows, 3) } : { water: sum(rows, 2) };
  const rich = kind === "food" ? foodPara(totals.kcal, totals.protein, await limitOn(day)) : waterPara(totals.water);
  if (sec.para) await call("PATCH", `/blocks/${sec.para.id}`, { paragraph: { rich_text: rich } });
  else await call("PATCH", `/blocks/${PAGE}/children`, { after: sec.heading.id, children: [{ object: "block", type: "paragraph", paragraph: { rich_text: rich } }] });
  return { ...totals, rows };
}

// Adds a logged meal: one food row per item, and one water row per drink that counts as water.
// The new rows' ids go into `out` as they are written; a part that already has rows there is skipped.
export async function addToNotion(day, time, items, drinks, out) {
  const label = dayLabel(day);
  const blocks = await children(PAGE);
  const lay = layout(blocks, label);
  if (lay.foodAt < 0) throw new Error("no Food heading on the Notion page");
  let header;
  if (items.length && !out.foodRows.length) {
  let food = lay.food;
  if (!food || !food.table) food = await makeSection(lay.foodAfter, "heading_3", label, foodPara(0, 0, GOALS.kcal), ["Time", "Food", "kcal", "Protein g"]);
  ({ header } = await rowsOf(food.table.id));
  const foodCells = items.map((it) => [time, it.dish ? `${it.name} [${it.dish}]` : it.name, fmt(it.kcal), fmt(it.protein)]);
  const addedF = await call("PATCH", `/blocks/${food.table.id}/children`, { after: header.id, children: foodCells.map(row) });
  // With `after`, Notion can also send back the rows below the new ones. Only the first ones are this log's own.
  out.foodRows = (addedF.results || []).slice(0, foodCells.length).map((b) => b.id);
  await writeTotals(food, "food", day);
  }
  if (drinks.length && !out.waterRows.length) {
    let water = lay.water;
    if (!water || !water.table) {
      water = await makeSection(lay.waterAfter, "heading_2", label, waterPara(0), ["Time", "What", "ml"]);
    }
    ({ header } = await rowsOf(water.table.id));
    const addedW = await call("PATCH", `/blocks/${water.table.id}/children`, {
      after: header.id, children: drinks.map((d) => row([time, d.name, fmt(d.waterMl)]))
    });
    out.waterRows = (addedW.results || []).slice(0, drinks.length).map((b) => b.id);
    await writeTotals(water, "water");
  }
  return out;
}

// Removes rows added by an earlier log (Undo) and recounts the totals.
export async function removeFromNotion(day, foodRows = [], waterRows = []) {
  for (const id of [...foodRows, ...waterRows].filter(Boolean)) {
    await call("DELETE", `/blocks/${id}`).catch((e) => { if (!/ 404/.test(e.message)) throw e; });
  }
  const lay = layout(await children(PAGE), dayLabel(day));
  if (lay.food?.table) await writeTotals(lay.food, "food", day);
  if (lay.water?.table) await writeTotals(lay.water, "water");
}

// The calories left on the page, after the day's limit changed (exercise). Nothing to do before the first food of the day.
export async function recountFood(day) {
  const { food } = layout(await children(PAGE), dayLabel(day));
  if (food?.table) await writeTotals(food, "food", day);
}

// Changes cells of rows that are already there: [{ id, cells: { column: value } }]. The other cells stay as they are,
// and a food keeps the name of the plate it belongs to.
async function changeRows(rows) {
  for (const x of rows) {
    const old = ((await call("GET", `/blocks/${x.id}`)).table_row?.cells || []).map(plain);
    const cells = old.map((c, i) => (x.cells[i] === undefined ? c : String(x.cells[i])));
    const dish = splitDish(old[1] || "").dish;
    if (dish && x.keepDish && x.cells[1] !== undefined) cells[1] = `${x.cells[1]} [${dish}]`;
    await call("PATCH", `/blocks/${x.id}`, { table_row: row(cells).table_row });
  }
}
export async function editInNotion(day, rows) {
  await changeRows(rows);
  await removeFromNotion(day); // nothing to remove: recounts the totals
}
export async function editSpends(day, rows) {
  await changeRows(rows);
  const { sec } = spendLayout(await children(SPEND_PAGE), dayLabel(day));
  if (sec?.table) await writeSpendTotals(sec);
}

// Parts of one plate carry its name in square brackets: "Steamed rice, 1 plate [Rice with pork leg]".
function splitDish(cell) {
  const m = cell.match(/^(.+?)\s*\[([^\[\]]+)\]\s*$/);
  return m ? { name: m[1], dish: m[2].trim() } : { name: cell, dish: "" };
}

// Today's rows (from the chat and the app) plus daily totals for the last `days` days.
export async function readNotion(day, days = 7) {
  const blocks = await children(PAGE);
  const lay = layout(blocks, dayLabel(day));
  const [food, water] = await Promise.all([lay.food, lay.water].map(async (x) => (x?.table ? (await rowsOf(x.table.id)).rows : [])));

  // History: read the totals lines under each day heading.
  const labels = new Map();
  for (let i = 0; i < days; i++) { const d = addDays(day, -i); labels.set(dayLabel(d), d); }
  const hist = {};
  let inFood = false;
  blocks.forEach((b, i) => {
    if (b.type === "heading_2" && /^food/i.test(textOf(b))) { inFood = true; return; }
    const isDay = (inFood ? b.type === "heading_3" : b.type === "heading_2") && labels.has(textOf(b));
    if (!isDay) return;
    const d = labels.get(textOf(b));
    const para = blocks.slice(i + 1, i + 3).find((x) => x.type === "paragraph");
    const txt = textOf(para);
    hist[d] = hist[d] || { day: d };
    if (inFood) {
      hist[d].kcal = numIn((txt.match(/Calories eaten:\s*([\d,.]+)/i) || [])[1]);
      hist[d].protein = numIn((txt.match(/Protein eaten:\s*([\d,.]+)/i) || [])[1]);
    } else {
      hist[d].water = numIn((txt.match(/Drunk:\s*([\d,.]+)/i) || [])[1]);
    }
  });
  return {
    food: food.map((r) => ({ id: r.id, time: r.cells[0] || "", ...splitDish(r.cells[1] || ""), kcal: numIn(r.cells[2]), protein: numIn(r.cells[3]) })),
    water: water.map((r) => ({ id: r.id, time: r.cells[0] || "", name: r.cells[1] || "", ml: numIn(r.cells[2]) })),
    history: Object.values(hist).sort((a, b) => (a.day < b.day ? 1 : -1))
  };
}

// ---------------- Spending page ("Weekly spending") ----------------
//   Budget: 240 baht a day...
//   ## Tue Dec 22                      (one section per day, newest on top)
//   Spent: 2,059.99 baht / Left: 0 baht (1,819.99 over)
//   | What | Category | Baht |          (oldest first; new rows go at the bottom)
//   By category: Food 834 · ... / Total: 2,059.99 baht · ❌ Failed (1,819.99 over 240)
// Other lines in that last paragraph (like a refund note) are kept.

function spendLayout(blocks, label) {
  const i = blocks.findIndex((b) => b.type === "heading_2" && textOf(b) === label);
  const firstDay = blocks.findIndex((b) => b.type === "heading_2" && DAY_RE.test(textOf(b)));
  const after = firstDay > 0 ? blocks[firstDay - 1].id : firstDay < 0 && blocks.length ? blocks[blocks.length - 1].id : null;
  if (i < 0) return { after };
  let j = i + 1;
  while (j < blocks.length && blocks[j].type !== "heading_2") j++;
  const part = blocks.slice(i + 1, j);
  const t = part.findIndex((b) => b.type === "table");
  return {
    after,
    sec: {
      heading: blocks[i],
      para: part.slice(0, t < 0 ? part.length : t).find((b) => b.type === "paragraph"),
      table: t < 0 ? null : part[t],
      totals: t < 0 ? null : part.slice(t + 1).find((b) => b.type === "paragraph")
    }
  };
}

function spendParas(rows, extraLines) {
  const total = rows.reduce((s, r) => s + numIn(r.cells[2]), 0);
  const left = GOALS.budget - total;
  const cats = new Map();
  for (const r of rows) { const c = r.cells[1] || "Other"; cats.set(c, (cats.get(c) || 0) + numIn(r.cells[2])); }
  const top = [
    t("Spent:", true), t(` ${baht(total)} baht\n`),
    t("Left:", true), t(left >= 0 ? ` ${baht(left)} baht` : ` 0 baht (${baht(-left)} over)`)
  ];
  const status = left >= 0 ? `✅ Success (${baht(left)} under ${GOALS.budget})` : `❌ Failed (${baht(-left)} over ${GOALS.budget})`;
  const bottom = [
    t("By category:", true), t(" " + ([...cats].map(([c, v]) => `${c} ${baht(v)}`).join(" · ") || "none") + "\n"),
    t("Total:", true), t(` ${baht(total)} baht · ${status}`),
    ...extraLines.map((l) => t("\n" + l))
  ];
  return { top, bottom, total };
}

async function writeSpendTotals(sec) {
  const { rows } = await rowsOf(sec.table.id);
  const extra = textOf(sec.totals).split("\n").map((l) => l.trim()).filter((l) => l && !/^(By category|Total):/i.test(l));
  const p = spendParas(rows, extra);
  if (sec.para) await call("PATCH", `/blocks/${sec.para.id}`, { paragraph: { rich_text: p.top } });
  if (sec.totals) await call("PATCH", `/blocks/${sec.totals.id}`, { paragraph: { rich_text: p.bottom } });
  else await call("PATCH", `/blocks/${SPEND_PAGE}/children`, { after: sec.table.id, children: [{ object: "block", type: "paragraph", paragraph: { rich_text: p.bottom } }] });
  return { total: p.total, rows };
}

export async function addSpends(day, spends) {
  const label = dayLabel(day);
  let { sec, after } = spendLayout(await children(SPEND_PAGE), label);
  if (!sec || !sec.table) {
    const empty = spendParas([], []);
    const made = await call("PATCH", `/blocks/${SPEND_PAGE}/children`, {
      ...(after ? { after } : {}),
      children: [
        { object: "block", type: "heading_2", heading_2: { rich_text: [t(label)] } },
        { object: "block", type: "paragraph", paragraph: { rich_text: empty.top } },
        { object: "block", type: "table", table: { table_width: 3, has_column_header: true, has_row_header: false, children: [row(["What", "Category", "Baht"])] } },
        { object: "block", type: "paragraph", paragraph: { rich_text: empty.bottom } }
      ]
    });
    const [h, p, tb, tot] = made.results || [];
    sec = { heading: h, para: p, table: tb, totals: tot };
  }
  const added = await call("PATCH", `/blocks/${sec.table.id}/children`, { children: spends.map((x) => row([x.what, x.category, baht(x.baht)])) });
  const tot = await writeSpendTotals(sec);
  return { spendRows: (added.results || []).map((b) => b.id), spent: tot.total };
}

export async function removeSpends(day, ids = []) {
  ids = ids.filter(Boolean);
  if (!ids.length) return;
  for (const id of ids) await call("DELETE", `/blocks/${id}`).catch((e) => { if (!/ 404/.test(e.message)) throw e; });
  const { sec } = spendLayout(await children(SPEND_PAGE), dayLabel(day));
  if (sec?.table) await writeSpendTotals(sec);
}

export async function readSpends(day, days = 7) {
  const blocks = await children(SPEND_PAGE);
  const { sec } = spendLayout(blocks, dayLabel(day));
  const rows = sec?.table ? (await rowsOf(sec.table.id)).rows : [];
  const labels = new Map();
  for (let i = 0; i < days; i++) { const d = addDays(day, -i); labels.set(dayLabel(d), d); }
  const history = [];
  blocks.forEach((b, i) => {
    if (b.type !== "heading_2" || !labels.has(textOf(b))) return;
    const para = blocks.slice(i + 1, i + 3).find((x) => x.type === "paragraph");
    const m = textOf(para).match(/Spent:\s*([\d,.]+)/i);
    if (m) history.push({ day: labels.get(textOf(b)), spent: numIn(m[1]) });
  });
  return { rows: rows.map((r) => ({ id: r.id, what: r.cells[0] || "", category: r.cells[1] || "", baht: numIn(r.cells[2]) })), history };
}

// ---------------- Whole log, for Wrapped ----------------
// Every day on the page: [{ day, food: tableId, water: tableId, sig }]. `sig` is the day's own totals text,
// so a kept copy of a day is thrown away when that day's numbers change.
export async function logDays(today) {
  const blocks = await children(PAGE);
  const days = new Map();
  let inFood = false;
  blocks.forEach((b, i) => {
    const txt = textOf(b);
    if (b.type === "heading_2" && /^food/i.test(txt)) { inFood = true; return; }
    if (b.type !== (inFood ? "heading_3" : "heading_2") || !DAY_RE.test(txt)) return;
    // Headings have no year: take the latest date up to today that has this weekday, month and day.
    let day = "";
    for (let y = +today.slice(0, 4), k = 0; k < 7 && !day; k++) {
      const d = new Date(`${txt.slice(4)}, ${y - k} 12:00:00Z`);
      if (isNaN(d)) return;
      const iso = d.toISOString().slice(0, 10);
      if (iso <= today && dayLabel(iso) === txt) day = iso;
    }
    if (!day) return;
    const part = [];
    for (let j = i + 1; j < blocks.length && !/^heading_/.test(blocks[j].type); j++) part.push(blocks[j]);
    const rec = days.get(day) || { day, sig: "" };
    rec[inFood ? "food" : "water"] = part.find((x) => x.type === "table")?.id;
    rec.sig += (inFood ? "F" : "W") + (textOf(part.find((x) => x.type === "paragraph")).replace(/[^\d]+/g, "-"));
    days.set(day, rec);
  });
  return [...days.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
}
export async function readLogDay(rec) {
  const food = rec.food ? (await rowsOf(rec.food)).rows : [], water = rec.water ? (await rowsOf(rec.water)).rows : [];
  return {
    day: rec.day, sig: rec.sig,
    food: food.map((r) => ({ ...splitDish(r.cells[1] || ""), kcal: numIn(r.cells[2]), protein: numIn(r.cells[3]) })),
    water: water.map((r) => ({ name: r.cells[1] || "", ml: numIn(r.cells[2]) }))
  };
}
