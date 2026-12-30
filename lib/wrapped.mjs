// Turns a month (or a year) of logged days into the numbers Wrapped shows.
import { GOALS, addDays } from "./common.mjs";

// "Sushiro: salmon nigiri, 1 plate (photo estimate)" -> "Salmon nigiri"
export function shortName(name) {
  let s = String(name || "").replace(/\s*\([^()]*\)/g, "").trim();
  const m = s.match(/^([^:]{2,30}):\s*(.+)$/);
  if (m) s = /^(cafeteria|sushiro|7-eleven|canteen)$/i.test(m[1]) ? m[2] : m[1];
  if (s.length > 30 || /, *\d/.test(s)) s = s.split(",")[0];
  s = s.trim().slice(0, 44);
  return s.charAt(0).toUpperCase() + s.slice(1);
}
const KINDS = [
  ["Rice", "🍚", /\brice\b(?! noodle)|\bkhao\b|\bdon\b|gyudon/i], ["Protein shakes", "💪", /protein (powder|shake|milk|drink)/i],
  ["Sushi", "🍣", /sushi|nigiri|sashimi/i], ["Noodles", "🍜", /noodle|ramyun|ramen|spaghetti|pasta|yen ta fo|pad thai|mala tang|udon|soba/i],
  ["Coffee", "☕", /coffee|espresso|latte|americano|cappuccino|mocha/i], ["Eggs", "🥚", /\beggs?\b|omelet|tamago/i],
  ["Pork", "🐷", /pork|kha moo|\bmoo\b|bacon|\bham\b/i], ["Chicken", "🍗", /chicken|wings?\b|karaage/i], ["Beef", "🥩", /beef|steak(?! & more)|gyudon|big mac|burger/i],
  ["Fish and seafood", "🐟", /salmon|tuna|tilapia|\bfish\b|shrimp|squid|unagi|\baji\b/i], ["Ice cream", "🍨", /ice cream|sorbet|gelato/i],
  ["Cookies and cake", "🍪", /cookie|cake|pastry|croissant|donut|crepe|ferrero/i], ["Fried snacks", "🍟", /fries|tempura|fried banana|kluay tod|tater|chips|potato snack/i], ["Bread and sandwiches", "🥪", /sandwich|bread|toast|hot dog/i]
];
const sum = (a, k) => a.reduce((s, x) => s + (x[k] || 0), 0);

function streak(days, ok) {
  let best = null, run = null;
  for (const d of days) {
    if (!ok(d)) { run = null; continue; }
    run = run && addDays(run.to, 1) === d.day ? { from: run.from, to: d.day, n: run.n + 1 } : { from: d.day, to: d.day, n: 1 };
    if (!best || run.n > best.n) best = run;
  }
  return best;
}
// What a day's calories came from, biggest first; the same thing eaten twice counts together.
function plate(d, n) {
  const m = new Map();
  for (const f of d.food) if (f.kcal > 0) { const k = shortName(f.dish || f.name); const x = m.get(k) || { name: k, kcal: 0 }; x.kcal += f.kcal; m.set(k, x); }
  return [...m.values()].sort((a, b) => b.kcal - a.kcal).slice(0, n);
}

// Each day can bring its own calorie `limit` (exercise raises it).
export function wrapUp(logged) {
  const days = logged.map((d) => ({ ...d, limit: d.limit || GOALS.kcal, kcal: sum(d.food, "kcal"), protein: Math.round(sum(d.food, "protein")), ml: sum(d.water, "ml") }));
  const eaten = days.filter((d) => d.kcal > 0), foods = eaten.flatMap((d) => d.food.filter((f) => f.kcal > 0).map((f) => ({ ...f, day: d.day })));
  // A day with very little logged is an unfinished log, not a day on target.
  const full = eaten.filter((d) => d.kcal >= GOALS.kcal * 0.6);
  const pick = (d, n = 4) => d && { day: d.day, kcal: d.kcal, protein: d.protein, limit: d.limit, diff: d.kcal - d.limit, foods: plate(d, n) };
  const under = full.filter((d) => d.kcal <= d.limit).sort((a, b) => (b.kcal - b.limit) - (a.kcal - a.limit)), over = full.filter((d) => d.kcal > d.limit).sort((a, b) => (a.kcal - a.limit) - (b.kcal - b.limit));
  const big = over[over.length - 1];
  const okP = (d) => d.protein >= GOALS.protein, okW = (d) => d.ml >= GOALS.water, okK = (d) => d.kcal >= GOALS.kcal * 0.6 && d.kcal <= d.limit;

  const favs = KINDS.map(([name, emoji, re]) => ({ name, emoji, days: eaten.filter((d) => d.food.some((f) => f.kcal > 0 && re.test(f.name + " " + (f.dish || "")))).length, times: foods.filter((f) => re.test(f.name)).length }))
    .filter((f) => f.days).sort((a, b) => b.days - a.days || b.times - a.times).slice(0, 5);
  const soda = days.map((d) => ({ day: d.day, ml: sum(d.water.filter((w) => /coke|cola|pepsi|sprite|soda|fanta/i.test(w.name)), "ml") })).filter((d) => d.ml);
  const item = [...foods].sort((a, b) => b.kcal - a.kcal)[0];
  const wet = days.filter((d) => d.ml).sort((a, b) => b.ml - a.ml);

  // With enough days, which month went best (a year only).
  const byMonth = new Map();
  for (const d of eaten) { const k = d.day.slice(0, 7); byMonth.set(k, [...(byMonth.get(k) || []), d]); }
  const months = [...byMonth].filter(([, v]) => v.length >= 10).map(([month, v]) => ({ month, days: v.length, hits: v.filter((d) => okP(d) || okK(d)).length })).sort((a, b) => b.hits / b.days - a.hits / a.days);

  return {
    days: eaten.length, from: days[0]?.day, to: days[days.length - 1]?.day, goals: GOALS,
    totals: { foods: foods.length, kcal: sum(eaten, "kcal"), protein: sum(eaten, "protein"), ml: sum(days, "ml") },
    protein: { hits: eaten.filter(okP).length, streak: streak(eaten, okP), best: [...eaten].sort((a, b) => b.protein - a.protein).map((d) => ({ day: d.day, protein: d.protein }))[0] },
    water: { days: wet.length, hits: days.filter(okW).length, streak: streak(days, okW), best: wet[0] && { day: wet[0].day, ml: wet[0].ml } },
    kcal: { hits: eaten.filter(okK).length, streak: streak(eaten, okK) },
    favs, soda: { ml: sum(soda, "ml"), days: soda.length, best: [...soda].sort((a, b) => b.ml - a.ml)[0] || null },
    closest: pick(under[0]), almost: pick(over[0], 8),
    chaos: eaten.length >= 3 && big && big.kcal > big.limit * 1.25 ? pick(big, 6) : null,
    biggest: item ? { name: shortName(item.name), kcal: item.kcal, day: item.day } : null,
    bestMonth: months.length > 1 ? months[0] : null
  };
}
