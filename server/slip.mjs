// POST /api/slip { text, at?, image? }  -> reads a bank slip the iPhone just saved and logs it as a spend
// POST /api/slip { id, for }             -> answers "What was it for?" for a slip logged a moment ago
// Header x-sync-key. Made for an iPhone Shortcut that runs when the SCB or Krungthai app closes (see SLIPS.md).
// Every answer is JSON for the Shortcut: { status, say, ask?, choices?, id? }. It shows `say` when it isn't empty
// and asks `ask` with `choices` when there is one. Nothing is said for a picture that isn't a slip or a slip seen before.
import { randomUUID } from "node:crypto";
import { syncKeyOk, dayOf, timeLabel, json, baht } from "../lib/common.mjs";
import { parseResult, SPEND_CATS } from "../lib/gemini.mjs";
import { readSlip, scrub, hash } from "../lib/slip.mjs";
import { spendOn, removeSpends, editSpends } from "../lib/notion.mjs";
import { syncOn, syncPending } from "../lib/sync.mjs";
import { saveEntry, findEntry, deleteEntry, takeCall, lock, claimSlip, setSlip, forgetSlip, payeeRules, savePayeeRule } from "../lib/store.mjs";

const LIMIT = Math.max(1, parseInt(process.env.FOOD_DAILY_LIMIT, 10) || 40);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const IMG = new Set(["image/jpeg", "image/png", "image/heic", "image/heif", "image/webp"]);
const NOT = "Not spending", KEEP = "Count it as spending";
const CHOICES = [...SPEND_CATS.filter((c) => c !== "Gas"), NOT];
const EMOJI = { Food: "🍽️", Drinks: "🥤", "Food and drinks": "🏪", Groceries: "🛒", Gas: "⛽", Transport: "🚕", "Online purchases": "📦", Miscellaneous: "💸" };
const quiet = (status) => json(200, { status, say: "" });
const dot = (s) => s.replace(/\.+$/, "") + "."; // "Somchai J." doesn't get a second full stop
const keepAlive = (p) => { try { globalThis[Symbol.for("@vercel/request-context")]?.get?.()?.waitUntil?.(p); } catch {} };
const sync = () => { if (syncOn()) keepAlive(syncPending(dayOf()).catch((e) => console.error("slip sync", e.message))); };
// "19:42" -> "7:42 PM"
const clock = (hm) => { const [h, m] = hm.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

async function newSlip(body) {
  const text = scrub(typeof body.text === "string" ? body.text.normalize("NFC") : "");
  const img = body.image && typeof body.image === "object" && IMG.has(String(body.image.mime).toLowerCase()) && typeof body.image.data === "string" && /^[A-Za-z0-9+/=\s]+$/.test(body.image.data) && body.image.data.length < 3_800_000
    ? { mime: String(body.image.mime).toLowerCase(), data: body.image.data.replace(/\s/g, "") } : null;
  // A slip always has digits and words. Little or no text (and no picture to look at) is not a slip.
  if ((text.replace(/\s/g, "").length < 25 || !/\d/.test(text)) && !img) return quiet("none");
  // The same picture again (the app was closed twice): no need to ask Gemini.
  const th = text ? hash("text|" + text.replace(/\s+/g, " ").trim()) : null;
  if (th && (await claimSlip(th, "?"))) return quiet("seen");

  const day = dayOf();
  if (!process.env.GEMINI_API_KEY) return json(503, { status: "error", say: "Fuel's Gemini key isn't set up, so I couldn't read that slip." });
  if (!(await takeCall(day, LIMIT))) return json(200, { status: "limit", say: "Fuel reached today's limit for reading, so log that payment in Fuel." });
  let s;
  try { s = await readSlip({ text, image: text.length >= 25 ? null : img }); }
  catch (e) {
    console.error("slip gemini", e.message);
    if (th) await forgetSlip(th).catch(() => {}); // lets the same picture be tried again
    return json(200, { status: "error", say: "Gemini is busy, so I couldn't read your slip. Open Fuel to log it." });
  }
  if (!s.isSlip) return quiet("none");
  if (s.unsure) return json(200, { status: "unsure", say: `I couldn't read the amount on your slip for sure. Open Fuel to log it.` });

  // One slip, one log: its reference number (or its details when there's none) is the key.
  const sh = hash("slip|" + (s.ref ? s.bank + "|" + s.ref : [s.bank, s.amount, s.date, s.time, s.payee].join("|")));
  const ph = hash("payee|" + s.payee.toLowerCase());
  const rule = (await payeeRules())[ph];
  const id = randomUUID();
  const seen = await claimSlip(sh, id);
  if (seen) { if (th) await setSlip(th, seen); return quiet("seen"); }
  if (th) await setSlip(th, id);

  const amt = baht(s.amount) + " baht";
  if (s.kind === "own" || rule === "skip") {
    await setSlip(sh, "-");
    return json(200, { status: "skipped", say: s.kind === "own" ? `↔️ ${amt} to your own account. Not counted as spending.` : `↔️ ${dot(amt + " to " + s.payee)} Not counted, like last time.` });
  }
  const category = s.kind === "wallet" && SPEND_CATS.includes(rule) ? rule : s.category;
  const what = s.kind === "wallet" ? `Top-up: ${s.payee || "e-wallet"}` : s.what;
  const now = new Date(), time = s.date === day && s.time ? clock(s.time) : timeLabel(now);
  let result;
  try { result = parseResult(JSON.stringify({ title: what, emoji: EMOJI[category] || "💸", items: [], spend: [{ what, emoji: EMOJI[category] || "💸", category, baht: s.amount }] })); }
  catch { return json(500, { status: "error", say: "" }); }
  const data = {
    time, model: "slip", input: { text: "", photos: 0, voice: false, slip: true }, result,
    notion: { foodRows: [], waterRows: [], spendRows: [] }, pending: syncOn(),
    slip: { h: sh, payee: ph, kind: s.kind, bank: s.bank }
  };
  await saveEntry({ id, day, at: now.toISOString(), data });
  sync();

  const to = s.payee ? ` to ${s.payee}` : "";
  if (s.kind === "person") return json(200, { status: "ask", id, say: dot(`💸 Logged ${amt}${to}`), ask: `What was the ${amt}${to} for?`, choices: CHOICES });
  if (s.kind === "wallet" && !rule) return json(200, { status: "ask", id, say: dot(`💸 Logged ${amt}, a top-up${to}`), ask: `Should top-ups${to} count as spending? I'll remember.`, choices: [KEEP, NOT] });
  return json(200, { status: "logged", id, say: `${EMOJI[category] || "💸"} Logged ${amt} · ${what} (${category}).` });
}

// "What was it for?": a category, or not spending at all.
async function answer(body) {
  const pick = typeof body.for === "string" ? body.for.trim() : "";
  if (!CHOICES.includes(pick) && pick !== KEEP && pick !== "Gas") return json(400, { status: "error", say: "" });
  const release = await lock("sync", 58, 25000); // not while it's on its way to Notion
  if (!release) return json(503, { status: "error", say: "Fuel is busy. Change it in Fuel if it needs it." });
  try {
    const e = await findEntry(body.id);
    if (!e || !e.data.slip) return json(404, { status: "error", say: "I couldn't find that payment. It may have been deleted in Fuel." });
    const sp = e.data.result.spend?.[0], row = e.data.notion?.spendRows?.[0], amt = baht(sp?.baht || 0) + " baht";
    if (e.data.slip.kind === "wallet") await savePayeeRule(e.data.slip.payee, pick === NOT ? "skip" : sp?.category || "Miscellaneous");
    if (pick === NOT) {
      if (spendOn() && row) await removeSpends(e.day, [row]);
      await deleteEntry(e);
      await setSlip(e.data.slip.h, "-");
      return json(200, { status: "removed", say: `👍 Taken off. The ${amt} isn't counted as spending.` });
    }
    if (pick === KEEP || !sp) return json(200, { status: "kept", say: "👍 Kept as spending." });
    if (spendOn() && row) await editSpends(e.day, [{ id: row, cells: { 1: pick } }]);
    sp.category = pick; sp.emoji = EMOJI[pick] || sp.emoji;
    await saveEntry(e);
    return json(200, { status: "kept", say: `${EMOJI[pick] || "💸"} Got it: ${amt} for ${pick}.` });
  } finally { await release(); }
}

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { status: "error", say: "Fuel isn't set up yet." });
  if (!syncKeyOk(req)) return json(401, { status: "error", say: "Fuel didn't accept the app key in your shortcut." });
  if (req.method !== "POST") return json(405, { status: "error", say: "" }, { allow: "POST" });
  let body;
  try { body = await req.json(); } catch { return json(400, { status: "error", say: "" }); }
  if (!body || typeof body !== "object") return json(400, { status: "error", say: "" });
  try { return UUID.test(body.id) && typeof body.for === "string" ? await answer(body) : await newSlip(body); }
  catch (e) { console.error("slip error", e); return json(500, { status: "error", say: "Something went wrong with that slip. Check it in Fuel." }); }
};
