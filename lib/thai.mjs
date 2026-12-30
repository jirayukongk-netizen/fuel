// Fuel in Thai. Logs and Notion stay in English; answers to an app in Thai mode (header x-lang: th) bring a list
// with the Thai of every name in them, and the app shows those.
import { cachedThai, saveThai } from "./store.mjs";
import { thaiFor, englishFor } from "./gemini.mjs";

export const isThai = (req) => req.headers.get("x-lang") === "th";
export const hasThai = (s) => /[\u0E00-\u0E7F]/.test(s || "");

export async function thaiMap(names) {
  const want = [...new Set(names.filter((n) => typeof n === "string" && /[A-Za-z]/.test(n) && !hasThai(n)))].slice(0, 160);
  if (!want.length) return {};
  try {
    const have = await cachedThai(want), ask = want.filter((n) => !have[n]);
    // A few at a time, side by side, so a first visit with a long day doesn't take long.
    const parts = []; for (let i = 0; i < ask.length && parts.length < 5; i += 16) parts.push(ask.slice(i, i + 16));
    const got = Object.assign({}, ...(await Promise.all(parts.map((p) => thaiFor(p)))));
    await saveThai(got);
    return Object.assign(have, got);
  } catch (e) { console.error("thai names", e.message); return {}; }
}
// Today's numbers, with the Thai names when they're needed.
export async function inThai(req, today) {
  if (!isThai(req) || !today) return today;
  const names = [...today.food.flatMap((x) => [x.name, x.dish]), ...today.drinks.map((x) => x.name), ...today.spends.map((x) => x.what), ...today.meals.map((x) => x.title)];
  return { ...today, th: await thaiMap(names) };
}
// The pairs an answer brought along.
export function pairs(r) {
  const out = {}, put = (en, th) => { if (en && hasThai(th)) out[en] = th; };
  put(r.title, r.titleTh);
  for (const x of r.items || []) { put(x.name, x.nameTh); put(x.dish, x.dishTh); }
  for (const x of r.spend || []) put(x.what, x.whatTh);
  return out;
}
// A name typed in Thai: kept in English, with the typed one as its Thai. When that doesn't work, the Thai name itself is kept.
export async function toEnglish(name) {
  if (!hasThai(name)) return name;
  const en = await englishFor(name);
  if (!en) return name;
  await saveThai({ [en]: name });
  return en;
}
