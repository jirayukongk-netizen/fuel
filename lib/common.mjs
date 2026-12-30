// Shared helpers for Fuel's functions (not a function itself).
import { createHash, timingSafeEqual } from "node:crypto";

// The app's version. Keep it the same as APP_V and the header label in public/index.html:
// an open app that is older than this reloads itself.
export const VERSION = 7.14;

export const TZ = process.env.APP_TZ || "Asia/Bangkok";
const num = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : d; };
export const GOALS = {
  kcal: num(process.env.CAL_GOAL, 1900),
  protein: num(process.env.PROTEIN_GOAL, 100),
  water: num(process.env.WATER_GOAL, 2400),
  budget: num(process.env.DAILY_BUDGET, 240)
};
// Exercise gives half of what it burned back: burned 400 kcal, and that day's calorie limit goes up by 200.
export const kcalLimit = (burned) => GOALS.kcal + Math.round((burned || 0) / 2);
// "2,059.99" or "160": baht the way the spending page writes them.
export const baht = (n) => {
  const v = Math.round((n || 0) * 100) / 100;
  return v.toLocaleString("en-US", Number.isInteger(v) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// Compares a key from a request header with a secret from the environment.
export function keyMatches(given, expected) {
  if (!expected || expected.length < 16 || typeof given !== "string" || !given) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
export const syncKeyOk = (req) => keyMatches(req.headers.get("x-sync-key"), process.env.SYNC_KEY || "");

export const json = (status, body, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...extra } });

// "YYYY-MM-DD" for a moment in the app's time zone.
export function dayOf(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
export function addDays(day, n) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
// "Tue Dec 22", the heading style used on the Notion page.
export function dayLabel(day) {
  const d = new Date(day + "T12:00:00Z");
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).formatToParts(d);
  const g = (t) => p.find((x) => x.type === t)?.value || "";
  return `${g("weekday")} ${g("month")} ${g("day")}`;
}
// "7:25 PM" in the app's time zone.
export function timeLabel(d = new Date()) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(d);
}
export const fmt = (n) => Math.round(n).toLocaleString("en-US");
