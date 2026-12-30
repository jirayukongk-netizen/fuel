// /api/seed: Stream and Seed, the idea garden's one endpoint. Header x-sync-key, the same key as Fuel.
//   GET               { ideas, cats }          GET ?img=<id>   one photo
//   POST { op, ... }  add, start, plan, step, note, edit, move, status, water, seen, group, remove
// Changes answer with the whole garden, so every phone ends up showing the same thing. Repeating a call does no harm.
import { randomUUID } from "node:crypto";
import { syncKeyOk, json } from "../lib/common.mjs";
import { storeOn } from "../lib/store.mjs";
import { garden, getIdea, putIdeas, putCat, setCat, dropCat, dropIdea, putImg, getImg, dropImg, turn, takeCall, clip, sort, plan, hear } from "../lib/seed.mjs";

const ID = /^[a-zA-Z0-9-]{8,64}$/, B64 = /^[A-Za-z0-9+/]+=*$/;
const now = () => new Date().toISOString();
const audioOk = (a) => a && a.mime === "audio/wav" && typeof a.data === "string" && a.data.length < 4e6 && B64.test(a.data);
const imgOk = (d) => typeof d === "string" && d.length < 700000 && d.startsWith("/9j/") && B64.test(d);
const one = (s, n) => clip(s, n).replace(/\s+/g, " ");
class Bad extends Error { constructor(status, msg) { super(msg); this.status = status; } }

// Changes one idea, when nobody else is changing the garden.
const change = (id, fn) => turn(async () => {
  const x = await getIdea(id); if (!x) throw new Bad(404, "gone");
  if (await fn(x) !== false) await putIdeas([x]);
});
const wake = (x) => { if (x.status !== "built") x.status = "growing"; x.started = x.started || now(); x.seen = now(); };

const ops = {
  async add(b) {
    const text = clip(b.text, 6000), images = Array.isArray(b.images) ? b.images : [];
    if (images.length > 4 || !images.every(imgOk)) throw new Bad(400, "bad photo");
    if (b.audio && !audioOk(b.audio)) throw new Bad(400, "bad audio");
    if (!text && !b.audio && !images.length) throw new Bad(400, "nothing to plant");
    const g = await garden();
    if (g.ideas.some((x) => x.src === b.id)) return { planted: g.ideas.filter((x) => x.src === b.id).map((x) => x.id) }; // already planted: the answer got lost
    if (!(await takeCall())) throw new Bad(429, "daily limit");
    const cats = Object.fromEntries(Object.keys(g.cats).map((c) => [c, g.ideas.filter((x) => x.cat === c && x.status !== "compost").length]));
    const r = await sort({ text, audio: b.audio, images, cats });
    if (!r) throw new Bad(502, "ai");
    if (!r.ideas.length) throw new Bad(422, "nothing heard");
    const imgs = images.map((_, i) => b.id + "-p" + i);
    await Promise.all(images.map((d, i) => putImg(imgs[i], d)));
    const at = typeof b.at === "string" && !Number.isNaN(Date.parse(b.at)) && Date.parse(b.at) <= Date.now() ? new Date(b.at).toISOString() : now();
    const list = r.ideas.map((x, i) => ({ id: b.id + (i ? "-" + i : ""), src: b.id, title: x.title, gist: x.gist, cat: x.cat, emoji: x.emoji, kind: b.audio ? "voice" : images.length ? "photo" : "text",
      said: r.said || text, imgs, at, steps: x.step ? [{ id: randomUUID().slice(0, 8), text: x.step, done: "" }] : [], notes: [], status: "stream", started: "", seen: "" }));
    await turn(async () => { await putIdeas(list); for (const x of r.ideas) await putCat(x.cat, x.catEmoji); });
    return { planted: list.map((x) => x.id) };
  },
  start: (b) => change(b.id, wake),
  async plan(b) {
    const x = await getIdea(b.id); if (!x) throw new Bad(404, "gone");
    if (!(await takeCall())) throw new Bad(429, "daily limit");
    const steps = await plan(x); if (!steps?.length) throw new Bad(502, "ai");
    await change(b.id, (y) => { wake(y); const have = new Set(y.steps.map((s) => s.text.toLowerCase())); for (const t of steps) if (!have.has(t.toLowerCase()) && y.steps.length < 40) y.steps.push({ id: randomUUID().slice(0, 8), text: t, done: "" }); });
  },
  step: (b) => change(b.id, (x) => {
    const i = x.steps.findIndex((s) => s.id === b.step), text = one(b.text, 200);
    if (b.remove) { if (i < 0) return false; x.steps.splice(i, 1); return; }
    if (i < 0) { if (!text || !ID.test(b.step + "-------") || x.steps.length >= 40) throw new Bad(400, "bad step"); x.steps.push({ id: b.step, text, done: "" }); }
    else { if (text) x.steps[i].text = text; if (typeof b.done === "boolean") x.steps[i].done = b.done ? x.steps[i].done || now() : ""; }
    if (b.done) wake(x);
  }),
  async note(b) {
    if (typeof b.note !== "string" || !/^[a-zA-Z0-9-]{4,64}$/.test(b.note)) throw new Bad(400, "bad note");
    let text = clip(b.text, 3000);
    if (b.audio) {
      if (!audioOk(b.audio)) throw new Bad(400, "bad audio");
      if (!(await takeCall())) throw new Bad(429, "daily limit");
      text = await hear(b.audio);
      if (text === null) throw new Bad(502, "ai"); if (!text) throw new Bad(422, "nothing heard");
    }
    await change(b.id, (x) => {
      const i = x.notes.findIndex((n) => n.id === b.note);
      if (b.remove) { if (i < 0) return false; x.notes.splice(i, 1); return; }
      if (!text) throw new Bad(400, "empty note");
      if (i < 0) { if (x.notes.length >= 200) throw new Bad(400, "too many notes"); x.notes.push({ id: b.note, text, at: now() }); } else x.notes[i].text = text;
      x.seen = now();
    });
  },
  edit: (b) => change(b.id, (x) => { const t = one(b.title, 90); if (t) x.title = t; if (typeof b.gist === "string") x.gist = clip(b.gist, 600); }),
  move: (b) => { const c = one(b.cat, 40); if (!c) throw new Bad(400, "no group"); return change(b.id, async (x) => { const have = Object.keys((await garden()).cats).find((k) => k.toLowerCase() === c.toLowerCase()); x.cat = have || c; if (!have) await putCat(c, x.emoji); }); },
  status: (b) => change(b.id, (x) => {
    if (b.to === "built") { x.status = "built"; x.started = x.started || now(); x.built = now(); }
    else if (b.to === "compost") { x.status = "compost"; x.composted = now(); }
    else if (b.to === "back") { x.status = x.started ? "growing" : "stream"; delete x.built; delete x.composted; }
    else throw new Bad(400, "bad status");
    x.seen = now();
  }),
  // A little attention, once a day for each idea.
  water: (b) => {
    if (typeof b.day !== "string" || !/^\d{4}-\d\d-\d\d$/.test(b.day) || Math.abs(Date.parse(b.day) - Date.now()) > 7 * 864e5) throw new Bad(400, "bad day");
    return change(b.id, (x) => { x.water = [...new Set([...(x.water || []), b.day])].sort().slice(-400); x.seen = now(); });
  },
  seen: (b) => change(b.id, (x) => { x.seen = now(); }),
  // Renames a group. A name that exists already puts the two together.
  group: (b) => turn(async () => {
    const from = one(b.from, 40), to = one(b.to, 40); if (!from || !to) throw new Bad(400, "no name");
    const g = await garden(), have = Object.keys(g.cats).find((k) => k !== from && k.toLowerCase() === to.toLowerCase()), name = have || to;
    const list = g.ideas.filter((x) => x.cat === from).map((x) => ({ ...x, cat: name }));
    if (list.length) await putIdeas(list);
    if (!have) await setCat(name, g.cats[from]);
    if (name !== from) await dropCat(from);
  }),
  // For good. Its photos go too, unless another idea from the same drop still shows them.
  remove: (b) => turn(async () => {
    const g = await garden(), x = g.ideas.find((y) => y.id === b.id); if (!x) return;
    await dropIdea(x.id);
    const rest = g.ideas.filter((y) => y.id !== x.id);
    for (const i of x.imgs || []) if (!rest.some((y) => (y.imgs || []).includes(i))) await dropImg(i);
    if (!rest.some((y) => y.cat === x.cat)) await dropCat(x.cat);
  })
};

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { error: "not configured" });
  if (!syncKeyOk(req)) return json(401, { error: "unauthorized" });
  if (!storeOn()) return json(503, { error: "no storage" });
  try {
    if (req.method === "GET") {
      const img = new URL(req.url).searchParams.get("img");
      if (img === null) return json(200, await garden());
      const d = ID.test(img) ? await getImg(img) : null; if (!d) return json(404, { error: "no photo" });
      return new Response(Buffer.from(d, "base64"), { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=31536000, immutable" } });
    }
    if (req.method !== "POST") return json(405, { error: "method not allowed" }, { allow: "GET, POST" });
    let b; try { b = await req.json(); } catch { return json(400, { error: "bad json" }); }
    if (!b || !Object.hasOwn(ops, b.op) || (b.op !== "group" && (typeof b.id !== "string" || !ID.test(b.id)))) return json(400, { error: "bad request" });
    const extra = await ops[b.op](b);
    return json(200, { ok: true, ...extra, ...(await garden()) });
  } catch (e) {
    if (e instanceof Bad) return json(e.status, { error: e.message });
    console.error("seed error", e);
    return json(500, { error: "server error" });
  }
};
