// What each change does to the ideas. The page uses it to show a change at once, the server (server/seed.mjs) to save it,
// so both always agree.
// An idea: { id, src, title, gist, said, kind, imgs, at, status, started, seen, into,
//            steps: [{ id, text, done }], questions: [{ id, text, answer }], tables: [{ id, name, cols, rows }], notes: [{ id, text, at }] }
//   status: "stream"  a bubble               "growing" a project           "built"  a finished project
//           "joined"  a bubble that was added to the project `into`        "compost" let go, can be brought back
// Ideas from before 2027 also hold cat, emoji and water. Nothing shows them any more; they stay as they are.
const MAX = { steps: 60, questions: 60, notes: 200, tables: 12, cols: 12, rows: 200 };
const SUB = /^[a-zA-Z0-9-]{4,64}$/;
const bad = (why, status = 400) => Object.assign(new Error(why), { status });
export const clip = (s, n) => (typeof s === "string" ? s.replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, n) : "");
export const one = (s, n) => clip(s, 6000).replace(/\s+/g, " ").slice(0, n);
export const blank = (o) => ({ src: o.id, title: "", gist: "", said: "", kind: "text", imgs: [], at: "", status: "stream", started: "", seen: "", steps: [], questions: [], tables: [], notes: [], ...o });

// Adds, changes, moves or removes one thing in a list. `make` checks what came in and gives the new thing (from the old one, when there is one).
function tend(x, list, id, o, make) {
  const l = x[list] = x[list] || [], i = l.findIndex((y) => y.id === id);
  if (typeof id !== "string" || !SUB.test(id)) throw bad("bad " + list);
  if (o.remove) { if (i >= 0) l.splice(i, 1); return; }
  if (i < 0 && l.length >= MAX[list]) throw bad("too many " + list);
  const y = make(i < 0 ? null : l[i]);
  if (i < 0) l.push(y); else l[i] = y;
  if (Number.isInteger(o.pos) && o.pos >= 0) { l.splice(l.indexOf(y), 1); l.splice(o.pos, 0, y); }
}
const wake = (x, now) => { if (x.status !== "built") x.status = "growing"; x.started = x.started || now; };
const float = (x) => { x.status = "stream"; x.started = ""; delete x.into; delete x.built; delete x.composted; };

// Changes g.ideas and returns what to save: { put: [ideas], drop: [ids] }. Doing the same change twice does no harm.
export function apply(g, o) {
  const x = g.ideas.find((y) => y.id === o.id), now = o.when, put = new Set(), drop = [], inside = () => g.ideas.filter((y) => y.into === o.id);
  if (o.op === "add") {
    const text = clip(o.text, 6000); if (!text) throw bad("nothing in it");
    if (x || g.ideas.some((y) => y.src === o.id)) return { put: [], drop };
    const n = blank({ id: o.id, title: one(text, 90), said: text, at: now });
    g.ideas.unshift(n); return { put: [n], drop };
  }
  if (!x) { if (o.op === "remove") return { put: [], drop }; throw bad("gone", 404); }
  const ops = {
    start() { wake(x, now); delete x.into; },
    join() {
      const p = g.ideas.find((y) => y.id === o.to); if (!p || p === x || (p.status !== "growing" && p.status !== "built")) throw bad("no such project");
      for (const y of inside()) { y.into = p.id; put.add(y); }
      float(x); x.status = "joined"; x.into = p.id; p.seen = now; put.add(p);
    },
    step() {
      tend(x, "steps", o.step, o, (s) => {
        const text = one(o.text, 200) || s?.text; if (!text) throw bad("empty step");
        return { ...s, id: o.step, text, done: typeof o.done === "boolean" ? (o.done ? s?.done || now : "") : s?.done || "" };
      });
      if (o.done) wake(x, now);
    },
    question: () => tend(x, "questions", o.question, o, (q) => {
      const text = one(o.text, 300) || q?.text; if (!text) throw bad("empty question");
      return { ...q, id: o.question, text, answer: typeof o.answer === "string" ? clip(o.answer, 2000) : q?.answer || "" };
    }),
    table: () => tend(x, "tables", o.table, o, (t) => {
      const row = (r) => (Array.isArray(r) ? r : []).slice(0, MAX.cols).map((c) => clip(c, 500)), cols = row(o.cols);
      if (!cols.length || !Array.isArray(o.rows) || o.rows.length > MAX.rows) throw bad("bad table");
      return { ...t, id: o.table, name: one(o.name, 80), cols, rows: o.rows.map((r) => { const c = row(r); return cols.map((_, i) => c[i] || ""); }) };
    }),
    note: () => tend(x, "notes", o.note, o, (n) => { const text = clip(o.text, 3000); if (!text) throw bad("empty note"); return { ...n, id: o.note, text, at: n?.at || now }; }),
    edit() { const t = one(o.title, 90); if (t) x.title = t; if (typeof o.gist === "string") x.gist = clip(o.gist, 600); },
    status() {
      if (o.to === "built") { x.status = "built"; x.started = x.started || now; x.built = now; }
      else if (o.to === "compost") { x.status = "compost"; x.composted = now; }
      else if (o.to === "back") { x.status = x.started ? "growing" : "stream"; delete x.built; delete x.composted; }
      else if (o.to === "stream") { float(x); for (const y of inside()) { float(y); put.add(y); } } // what was added to it floats again too
      else throw bad("bad status");
    },
    remove() { g.ideas = g.ideas.filter((y) => y !== x); drop.push(x.id); for (const y of g.ideas) if (y.into === x.id) { float(y); put.add(y); } }
  };
  if (!Object.hasOwn(ops, o.op)) throw bad("bad request");
  ops[o.op]();
  if (!drop.length) { x.seen = now; put.add(x); }
  return { put: [...put], drop };
}
