// Builds today's summary: totals, what was eaten and drunk, and this month's days.
// With Notion set up, the Notion page is the record (so meals logged from the chat count too);
// otherwise the app's own log is.
import { GOALS, addDays, kcalLimit } from "./common.mjs";
import { notionOn, readNotion, spendOn, readSpends } from "./notion.mjs";
import { entries, cachedEmojis, saveEmojis, cachedRatings, saveRatings, cachedDrinks, saveDrinks, worths, moves, burnedIn } from "./store.mjs";
import { emojisFor, ratingsFor, drinkFlagsFor } from "./gemini.mjs";

// Food rows with no emoji of their own (logged from the chat, or before emoji were kept) get one the AI picks.
async function fillEmojis(food) {
  const need = [...new Set(food.filter((r) => r.name && (!r.emoji || r.emoji === "🍽️")).map((r) => r.name))].slice(0, 30);
  if (!need.length) return;
  try {
    const have = await cachedEmojis(need);
    const ask = need.filter((n) => !have[n]);
    if (ask.length) { const got = await emojisFor(ask); Object.assign(have, got); await saveEmojis(got); }
    for (const r of food) if ((!r.emoji || r.emoji === "🍽️") && have[r.name]) r.emoji = have[r.name];
  } catch (e) { console.error("emoji fill", e.message); }
}

// Same for the fat lines and the thumbs icon: rows without their own rating get one from the AI, once per food.
async function fillRatings(food) {
  const seen = new Map();
  for (const r of food) if (r.name && !r.verdict && !seen.has(r.name)) seen.set(r.name, { name: r.name, kcal: r.kcal || 0, protein: r.protein || 0 });
  const need = [...seen.values()].slice(0, 30);
  if (!need.length) return;
  let have = {};
  try {
    have = await cachedRatings(need);
    const ask = need.filter((f) => !have[f.name]);
    if (ask.length) { const got = await ratingsFor(ask); Object.assign(have, got); await saveRatings(ask, got); }
  } catch (e) { console.error("rating fill", e.message); }
  // No answer from the AI: a best guess from the name, not kept, so the AI is asked again next time.
  for (const r of food) if (r.name && !r.verdict) Object.assign(r, have[r.name] || guessRating(r));
}
function guessRating({ name, kcal, protein }) {
  const n = name.toLowerCase();
  if (!kcal) return { fatAmount: "almost none", fat: "hardly any", verdict: /water/.test(n) ? "good" : "okay" };
  const bad = /fried|tempura|karaage|fries|pork leg|kha moo|belly|bacon|sausage|curry|panang|coconut|cream|cake|cookie|pastry|croissant|donut|chips|burger|pizza|mayo|cheese|butter/.test(n);
  const good = /salmon|tuna|fish|mackerel|avocado|nuts?\b|almond|egg|olive/.test(n);
  const lean = /\brice for|steamed (jasmine )?rice|fruit|banana|apple|protein (powder|shake)|chicken breast|vegetable/.test(n);
  if (/^(steamed |jasmine |plain )*rice( for|,|$)/.test(n) || (lean && !bad)) return { fatAmount: "almost none", fat: "hardly any", verdict: protein * 10 >= kcal ? "good" : "okay" };
  const verdict = bad && kcal >= 700 ? "poor" : !bad && protein * 10 >= kcal ? "good" : "okay";
  return { fatAmount: bad ? "a lot" : good ? "a little" : "moderate", fat: bad && good ? "mixed" : bad ? "mostly unhealthy" : good ? "mostly healthy" : "mixed", verdict };
}

// And for drinks: sugary, soda, caffeine. While the AI hasn't answered, the name gives a best guess.
const flagsOf = (it) => (typeof it?.caffeine === "boolean" ? { sugary: it.sugary, soda: it.soda, caffeine: it.caffeine } : {});
function guessFlags(name) {
  const n = name.toLowerCase(), cola = /coke|cola|pepsi/.test(n);
  return {
    sugary: /bubble tea|milk tea|thai (iced )?(tea|espresso)|frapp|sweetened|\bsyrup/.test(n) && !/unsweet|no sugar|zero/.test(n),
    soda: cola || /\bsoda|sprite|fanta|soft drink/.test(n),
    caffeine: cola || /coffee|espresso|latte|americano|cappuccino|mocha|\btea\b|matcha|energy drink|red bull/.test(n)
  };
}
async function fillDrinks(water) {
  const rows = water.filter((r) => r.name && typeof r.caffeine !== "boolean");
  // Plain water never needs a question.
  const need = [...new Set(rows.map((r) => r.name))].filter((n) => !/^(plain )?water\b/i.test(n)).slice(0, 30);
  let have = {};
  if (need.length) try {
    have = await cachedDrinks(need);
    const ask = need.filter((n) => !have[n]);
    if (ask.length) { const got = await drinkFlagsFor(ask); Object.assign(have, got); await saveDrinks(got); }
  } catch (e) { console.error("drink fill", e.message); }
  for (const r of rows) Object.assign(r, have[r.name] || (need.includes(r.name) ? guessFlags(r.name) : { sugary: false, soda: false, caffeine: false }));
}

// An item's own rating, or the whole meal's kind of fat for logs made before items were rated.
const rated = (it, result) => it.verdict
  ? { fat: it.fat, fatAmount: it.fatAmount, verdict: it.verdict }
  : { fat: it.kcal ? result?.fat?.kind : "hardly any" };

function fromEntries(list) {
  const food = [], water = [];
  for (const e of list) {
    (e.data.result?.items || []).forEach((it, ix) => {
      if (!it.removed) food.push({ time: e.data.time, name: it.name, dish: it.dish || "", kcal: it.kcal, protein: it.protein, emoji: it.emoji, ...rated(it, e.data.result), entry: e.id, ix });
      if (it.waterMl > 0) water.push({ time: e.data.time, name: it.name, ml: it.waterMl, drink: it.drink, emoji: it.emoji, ...flagsOf(it), entry: e.id, ix });
    });
  }
  return { food, water };
}

// Logged in the app but not on the Notion pages yet: shown right away, from the app's own log.
function waiting(todays) {
  const out = { food: [], water: [], spends: [], drop: new Set(), count: 0 };
  for (const e of todays) {
    if (!e.data.pending) continue;
    out.count++;
    const n = e.data.notion || {}, one = fromEntries([e]);
    if (notionOn() && !n.foodRows?.length) out.food.push(...one.food);
    if (notionOn() && !n.waterRows?.length) out.water.push(...one.water);
    if (spendOn() && !n.spendRows?.length) (e.data.result?.spend || []).forEach((x, ix) => { if (!x.removed) out.spends.push({ ...x, entry: e.id, ix }); });
    for (const id of Object.values(e.data.dropRows || {}).flat()) if (id) out.drop.add(id);
  }
  return out;
}

export async function buildToday(day, { history = true } = {}) {
  const [todays, moved] = await Promise.all([entries(day), moves().catch((e) => { console.error("exercise", e.message); return {}; })]), wait = waiting(todays);
  const meals = todays.map((e) => ({
    id: e.id, time: e.data.time, title: e.data.result?.title, emoji: e.data.result?.emoji, kcal: e.data.result?.kcal,
    protein: e.data.result?.protein, waterMl: e.data.result?.waterMl, meal: e.data.result?.meal?.verdict, notionError: e.data.notionError || null
  }));
  let food, water, hist = [], source = "app", notionError = null;
  // History covers this whole month (for the success calendar) and at least 7 days (for the chart).
  const span = history ? Math.max(7, parseInt(day.slice(8), 10)) : 1;
  const spendRead = spendOn() ? readSpends(day, span).catch((e) => ({ error: e.message })) : null; // both pages are read at the same time
  if (notionOn()) {
    try {
      const n = await readNotion(day, span);
      const byRow = new Map();
      for (const e of todays) {
        (e.data.notion?.foodRows || []).forEach((id, i) => {
          const it = e.data.result?.items?.[i];
          if (it) byRow.set(id, { ...it, ...rated(it, e.data.result), entry: e.id });
        });
        const drinks = (e.data.result?.items || []).filter((it) => it.waterMl > 0);
        (e.data.notion?.waterRows || []).forEach((id, i) => byRow.set(id, drinks[i]));
      }
      food = n.food.map((r) => ({ ...r, emoji: byRow.get(r.id)?.emoji || null, fat: byRow.get(r.id)?.fat || null, fatAmount: byRow.get(r.id)?.fatAmount || null, verdict: byRow.get(r.id)?.verdict || null, entry: byRow.get(r.id)?.entry || null }));
      water = n.water.map((r) => ({ ...r, drink: byRow.get(r.id)?.drink || null, emoji: byRow.get(r.id)?.emoji || null, ...flagsOf(byRow.get(r.id)) }));
      food = [...wait.food, ...food.filter((r) => !wait.drop.has(r.id))];
      water = [...wait.water, ...water.filter((r) => !wait.drop.has(r.id))];
      hist = n.history;
      source = "notion";
    } catch (e) {
      notionError = e.message;
    }
  }
  if (!food) {
    ({ food, water } = fromEntries(todays));
    if (history) {
      const from = addDays(day, -span);
      const months = [...new Set([from.slice(0, 7), day.slice(0, 7)])];
      const rows = (await Promise.all(months.map((m) => entries(m)))).flat().filter((e) => e.day > from && e.day <= day);
      const by = {};
      for (const e of rows) {
        const h = (by[e.day] = by[e.day] || { day: e.day, kcal: 0, protein: 0, water: 0 });
        h.kcal += e.data.result?.kcal || 0; h.protein += e.data.result?.protein || 0; h.water += e.data.result?.waterMl || 0;
      }
      hist = Object.values(by).sort((a, b) => (a.day < b.day ? 1 : -1));
    }
  }
  // Money: from the Notion spending page when set up, otherwise from the app's own log.
  let spends = null, spendHist = [], spendError = null;
  if (spendOn()) {
    try {
      const n = await spendRead;
      if (n.error) throw new Error(n.error);
      const said = await worths().catch(() => ({}));
      spends = n.rows.map((r) => {
        const e = todays.find((x) => (x.data.notion?.spendRows || []).includes(r.id));
        const j = e ? e.data.notion.spendRows.indexOf(r.id) : -1;
        const x = e?.data.result?.spend?.filter((y) => !y.removed)[j]; // the order they went to Notion in
        return { ...r, emoji: x?.emoji || null, worth: x?.worth || said[r.id] || null, entry: e?.id || null };
      });
      spends = [...spends.filter((r) => !wait.drop.has(r.id)), ...wait.spends];
      spendHist = n.history;
    } catch (e) { spendError = e.message; }
  }
  if (!spends) {
    spends = [];
    for (const e of [...todays].reverse()) (e.data.result?.spend || []).forEach((x, ix) => { if (!x.removed) spends.push({ ...x, entry: e.id, ix }); });
    if (history) {
      const from = addDays(day, -span);
      const months = [...new Set([from.slice(0, 7), day.slice(0, 7)])];
      const rows = (await Promise.all(months.map((m) => entries(m)))).flat().filter((e) => e.day > from && e.day <= day);
      const by = {};
      for (const e of rows) for (const x of e.data.result?.spend || []) if (!x.removed) by[e.day] = (by[e.day] || 0) + x.baht;
      spendHist = Object.entries(by).map(([d, v]) => ({ day: d, spent: v }));
    }
  }
  if (history) await Promise.all([fillEmojis(food), fillRatings(food), fillDrinks(water)]);
  const spent = Math.round(spends.reduce((s, x) => s + (x.baht || 0), 0) * 100) / 100;
  // Put each day's spending into the same history rows.
  for (const h of spendHist) {
    const row = hist.find((x) => x.day === h.day);
    if (row) row.spent = h.spent; else hist.push({ day: h.day, spent: h.spent });
  }
  hist.sort((a, b) => (a.day < b.day ? 1 : -1));
  const kcal = food.reduce((s, x) => s + (x.kcal || 0), 0);
  const protein = food.reduce((s, x) => s + (x.protein || 0), 0);
  const ml = water.reduce((s, x) => s + (x.ml || 0), 0);
  if (wait.count) {
    let row = hist.find((x) => x.day === day);
    if (!row) hist.unshift((row = { day }));
    Object.assign(row, { kcal, protein, water: ml }, spends.length ? { spent } : {});
  }
  // Days with exercise have a higher calorie limit of their own.
  for (const h of hist) if (moved[h.day]) h.limit = kcalLimit(burnedIn(moved[h.day]));
  const exercise = moved[day] || [];
  return { day, pending: wait.count, goals: { ...GOALS, kcal: kcalLimit(burnedIn(exercise)), kcalBase: GOALS.kcal }, exercise, kcal, protein, water: ml, food, drinks: water, spent, spends, meals, history: hist, source,
    notionError: notionError || spendError, notion: notionOn(), spendNotion: spendOn() };
}
