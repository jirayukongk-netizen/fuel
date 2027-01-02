// How a version is counted and what each change does. The page uses it to show a change at once, the server (server/version.mjs)
// to save it, so both always agree. Nothing about the version itself is stored: it is always worked out from the log below.
//
//   me   { birthday: "YYYY-MM-DD", from: "YYYY-MM-DD", n }   counting starts on `from`, at n hundredths (31.02 is n 2, 31.1 is n 10)
//   log  [{ id, kind, day, at, title, note, habit }]
//        kind "small" +0.01   "big" +0.1
//        habits: "start" +0.01   "stick" +0.1 (once, after 30 days on)   "pause" 0, a bug note   "resume" +0.01, the bug fix
//        `habit` is the id of the habit's own "start". The title of a habit is on its start.
//
// The number before the dot is the age, so it only moves on a birthday, which starts again at .0. The part after the dot counts
// hundredths: ten small ones are worth a big one (31.09 then 31.1), and after 31.99 it goes on to 31.100, never into the next age.
export const STEP = { small: 1, big: 10, start: 1, stick: 10, pause: 0, resume: 1 };
export const STICK = 30;
const DAY = /^\d{4}-\d\d-\d\d$/, ID = /^[a-zA-Z0-9-]{8,64}$/;
const bad = (why, status = 400) => Object.assign(new Error(why), { status });
export const one = (s, n) => (typeof s === "string" ? s.replace(/[\u0000-\u001f\s]+/g, " ").trim().slice(0, n) : "");
export const clip = (s, n) => (typeof s === "string" ? s.replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, n) : "");
export const isDay = (d) => typeof d === "string" && DAY.test(d) && !isNaN(Date.parse(d + "T00:00:00Z")) && new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d;
export const daysFrom = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
export const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

export const ageOn = (birthday, day) => +day.slice(0, 4) - +birthday.slice(0, 4) - (day.slice(5) < birthday.slice(5) ? 1 : 0);
// The first day someone has turned `age`. Born on 29 February, that is 1 March in other years.
export const birthdayAt = (birthday, age) => { const d = +birthday.slice(0, 4) + age + birthday.slice(4); return isDay(d) ? d : d.slice(0, 4) + "-03-01"; };
export const show = (age, n) => age + "." + (n < 100 && n % 10 === 0 ? n / 10 : String(n).padStart(2, "0"));
// What someone typed after the dot: "1" is 31.1, so 10. "02" is 2, "12" is 12, "104" is 104.
export const typed = (s) => { const t = String(s).trim(); return /^\d{1,3}$/.test(t) ? (t.length === 1 ? +t * 10 : +t) : null; };

const order = (a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
// Every release, oldest first, with the version it brought. Birthdays up to `today` are put in between.
export function releases(g, today) {
  const { birthday, from, n: first } = g.me; let age = ageOn(birthday, from), n = first, total = 0;
  const out = [{ kind: "first", id: "first", day: from, age, n, add: 0, total, ver: show(age, n) }];
  const until = (day) => { for (let d; (d = birthdayAt(birthday, age + 1)) <= day; ) { age++; n = 0; out.push({ kind: "birthday", id: "b" + age, day: d, age, n, add: 0, total, ver: show(age, 0) }); } };
  for (const x of g.log.map((y) => (y.day < from ? { ...y, day: from } : y)).sort(order)) { until(x.day); const add = STEP[x.kind] || 0; n += add; total += add; out.push({ ...x, age, n, add, total, ver: show(age, n) }); }
  until(today);
  return { list: out, age, n, total, ver: show(age, n), next: birthdayAt(birthday, age + 1) };
}

// A habit's story from its log lines, or null when the lines don't make sense in that order.
function replay(lines) {
  let on = false, since = "", days = 0, stuck = "";
  for (const [i, x] of lines.entries()) {
    if ((x.kind === "start") !== (i === 0)) return null;
    if (x.kind === "start" || x.kind === "resume") { if (on) return null; on = true; since = x.day; }
    else if (!on) return null;
    else if (x.kind === "pause") { days += daysFrom(since, x.day); on = false; since = x.day; }
    else if (x.kind === "stick") { if (stuck || days + daysFrom(since, x.day) < STICK) return null; stuck = x.day; }
  }
  return lines.length ? { on, since, stuck, days } : null;
}
const linesOf = (log, id) => log.filter((x) => x.habit === id).sort(order);
export function habits(g, today) {
  return g.log.filter((x) => x.kind === "start").sort(order).map((s) => {
    const lines = linesOf(g.log, s.habit), h = replay(lines) || { on: true, since: s.day, stuck: "", days: 0 };
    const days = h.days + (h.on ? Math.max(0, daysFrom(h.since, today)) : 0); // a pause stops the clock, it doesn't wipe it
    return { id: s.habit, title: s.title, lines, ...h, days, ready: h.on && !h.stuck && days >= STICK };
  });
}
// Can this line be taken out (or changed to `to`) and leave the habit making sense?
export function fits(g, x, to) { const l = linesOf(g.log.filter((y) => y !== x).concat(to ? [to] : []), x.habit); return !x.habit || !!replay(l); }

// Changes g and returns what to save: { me, put: [lines], drop: [ids] }. `last` is the newest day allowed. Doing the same change twice does no harm.
export function apply(g, o, last) {
  const none = { put: [], drop: [] }, when = (d) => { if (!isDay(d) || d > last || d < "1900-01-01") throw bad("bad day"); return d; };
  if (o.op === "setup") {
    const b = when(o.birthday), from = when(o.from), age = ageOn(b, from);
    if (age < 1 || age > 120 || !Number.isInteger(o.n) || o.n < 0 || o.n > 999) throw bad("bad setup");
    g.me = { birthday: b, from, n: o.n }; return { ...none, me: g.me };
  }
  if (typeof o.id !== "string" || !ID.test(o.id)) throw bad("bad request");
  const x = g.log.find((y) => y.id === o.id), add = (y) => { if (g.log.length >= 5000) throw bad("log is full"); g.log.push(y); return { put: [y], drop: [] }; };
  if (o.op === "add") {
    if (x) return none;
    if (!["small", "big", "start"].includes(o.kind)) throw bad("bad kind");
    const title = one(o.title, 120); if (!title) throw bad("nothing in it");
    return add({ id: o.id, kind: o.kind, day: when(o.day), at: o.when, title, note: clip(o.note, 600), ...(o.kind === "start" ? { habit: o.id } : {}) });
  }
  if (o.op === "habit") {
    if (x) return none;
    const h = habits(g, when(o.day)).find((y) => y.id === o.habit); if (!h) throw bad("gone", 404);
    const prev = h.lines[h.lines.length - 1]; if (o.day < prev.day) throw bad("bad day");
    if ((o.to === "pause" && !h.on) || (o.to === "resume" && h.on) || (o.to === "stick" && h.stuck)) return none; // another phone was first
    if (!["pause", "resume", "stick"].includes(o.to)) throw bad("bad request");
    if (o.to === "stick" && !h.ready) throw bad("not a month yet");
    if (o.to === "resume" && prev.day === o.day) { g.log = g.log.filter((y) => y !== prev); return { put: [], drop: [prev.id] }; } // picked up again the same day: it never broke
    return add({ id: o.id, kind: o.to, day: o.day, at: o.when > prev.at ? o.when : new Date(Date.parse(prev.at) + 1).toISOString(), habit: h.id, title: "", note: "" });
  }
  if (!x) { if (o.op === "remove") return none; throw bad("gone", 404); }
  if (o.op === "edit") {
    const y = { ...x };
    if (o.title !== undefined && (x.kind === "start" || !x.habit)) { y.title = one(o.title, 120); if (!y.title) throw bad("nothing in it"); }
    if (o.note !== undefined) y.note = clip(o.note, 600);
    if (o.day !== undefined) y.day = when(o.day);
    if (o.kind !== undefined && o.kind !== x.kind) { if (x.habit || !["small", "big"].includes(o.kind)) throw bad("bad kind"); y.kind = o.kind; }
    if (!fits(g, x, y)) throw bad("the days don't fit");
    g.log[g.log.indexOf(x)] = y; return { put: [y], drop: [] };
  }
  if (o.op === "remove") {
    const drop = x.kind === "start" ? g.log.filter((y) => y.habit === x.habit) : [x];
    if (x.kind !== "start" && !fits(g, x)) throw bad("later changes need it");
    g.log = g.log.filter((y) => !drop.includes(y)); return { put: [], drop: drop.map((y) => y.id) };
  }
  throw bad("bad request");
}
