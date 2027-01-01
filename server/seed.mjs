// /api/seed: Seed's one endpoint. Header x-sync-key, the same key as Fuel.
//   GET               { ideas }          GET ?img=<id>   one photo
//   POST { op, ... }  add, start, join, step, question, table, note, edit, status, remove (public/seed/garden.js says what each does)
//                     add with a voice note or photos, and plan, ask Gemini
// Changes answer with every idea, so every phone ends up showing the same thing. Repeating a call does no harm.
import { randomUUID } from "node:crypto";
import { syncKeyOk, json } from "../lib/common.mjs";
import { storeOn } from "../lib/store.mjs";
import { garden, putIdeas, dropIdea, putImg, getImg, dropImg, turn, takeCall, read, plan } from "../lib/seed.mjs";
import { apply, blank, clip, one } from "../public/seed/garden.js";

const ID = /^[a-zA-Z0-9-]{8,64}$/, B64 = /^[A-Za-z0-9+/]+=*$/;
const audioOk = (a) => a && a.mime === "audio/wav" && typeof a.data === "string" && a.data.length < 4e6 && B64.test(a.data);
const imgOk = (d) => typeof d === "string" && d.length < 700000 && d.startsWith("/9j/") && B64.test(d);
// When it happened on the phone, which can be a while ago without internet. Never later than now.
const when = (t) => (typeof t === "string" && Date.parse(t) <= Date.now() ? new Date(t) : new Date()).toISOString();
const bad = (status, msg) => Object.assign(new Error(msg), { status });

const change = (b) => turn(async () => {
  const g = await garden(), gone = g.ideas.find((x) => x.id === b.id), r = apply(g, { ...b, when: when(b.when) });
  if (r.put.length) await putIdeas(r.put);
  for (const id of r.drop) await dropIdea(id);
  if (r.drop.length) for (const i of gone.imgs || []) if (!g.ideas.some((y) => (y.imgs || []).includes(i))) await dropImg(i); // unless another idea from the same drop shows it
});

// A voice note or photos. Typed words don't come here: they're saved as they are.
async function addMedia(b) {
  const text = clip(b.text, 6000), images = Array.isArray(b.images) ? b.images : [];
  if (images.length > 4 || !images.every(imgOk)) throw bad(400, "bad photo");
  if (b.audio && !audioOk(b.audio)) throw bad(400, "bad audio");
  const have = (await garden()).ideas.filter((x) => x.src === b.id); if (have.length) return { planted: have.map((x) => x.id) }; // already saved: the answer got lost
  const may = await takeCall(); if (!may && b.audio) throw bad(429, "daily limit");
  let r = may ? await read({ text, audio: b.audio, images }) : null;
  if (b.audio) { if (!r) throw bad(502, "ai"); if (!r.ideas.length) throw bad(422, "nothing heard"); }
  else if (!r?.ideas.length) r = { said: "", ideas: [{ title: one(text, 90) || "Photo", gist: "" }] }; // a photo is kept even when nobody could describe it
  const imgs = images.map((_, i) => b.id + "-p" + i);
  await Promise.all(images.map((d, i) => putImg(imgs[i], d)));
  const list = r.ideas.map((x, i) => blank({ id: b.id + (i ? "-" + i : ""), src: b.id, title: x.title, gist: x.gist, said: r.said || text, kind: b.audio ? "voice" : "photo", imgs, at: when(b.at) }));
  await turn(() => putIdeas(list));
  return { planted: list.map((x) => x.id) };
}

// Adds steps, questions or both. A project that began as typed words also gets a short name; the words stay in it.
async function think(b) {
  const g = await garden(), x = g.ideas.find((y) => y.id === b.id); if (!x) throw bad(404, "gone");
  if (!(await takeCall())) throw bad(429, "daily limit");
  const p = await plan(x, g.ideas.filter((y) => y.into === x.id)); if (!p || !(p.steps.length + p.questions.length)) throw bad(502, "ai");
  await turn(async () => {
    const h = await garden(), y = h.ideas.find((z) => z.id === b.id); if (!y) throw bad(404, "gone");
    const add = (list, texts, more) => { const l = y[list] = y[list] || [], had = new Set(l.map((s) => s.text.toLowerCase())); for (const t of texts) if (!had.has(t.toLowerCase()) && l.length < 60) l.push({ id: randomUUID().slice(0, 8), text: t, ...more }); };
    if (b.want !== "questions") add("steps", p.steps, { done: "" });
    if (b.want !== "steps") add("questions", p.questions, { answer: "" });
    if (!b.want && y.kind === "text" && !y.gist && y.title === x.title && y.title === one(y.said, 90)) { if (p.name && y.title.length > 40) y.title = p.name; y.gist = p.about; }
    y.seen = new Date().toISOString();
    await putIdeas([y]);
  });
}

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
    if (!b || typeof b.id !== "string" || !ID.test(b.id)) return json(400, { error: "bad request" });
    const extra = b.op === "add" && (b.audio || b.images?.length) ? await addMedia(b) : b.op === "plan" ? await think(b) : await change(b);
    return json(200, { ok: true, ...extra, ...(await garden()) });
  } catch (e) {
    if (e.status) return json(e.status, { error: e.message });
    console.error("seed error", e);
    return json(500, { error: "server error" });
  }
};
