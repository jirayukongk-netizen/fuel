// Sample ideas, kept only while the page is open. Stands in for the server.
import { apply, blank, one } from "./garden.js";
try { ["seed-garden", "seed-ops", "seed-draft"].forEach((k) => localStorage.removeItem(k)); if (window.indexedDB) indexedDB.deleteDatabase("seed"); } catch {}
const H = 36e5, D = 24 * H, now = Date.now(), at = (ms) => new Date(now - ms).toISOString(); let n = 0;
const mk = (title, ago, o) => blank({ id: "demo-" + (++n) + "-idea", title, said: title, at: at(ago), ...o });
const steps = (list, done) => list.map((text, i) => ({ id: "step" + (++n), text, done: i < done ? at((done - i) * D) : "" })), qs = (list) => list.map(([text, answer]) => ({ id: "ques" + (++n), text, answer: answer || "" })), notes = (...l) => l.map((text, i) => ({ id: "note" + (++n), text, at: at((i + 1) * D) }));
const walk = mk("Playlist app that follows your walk", 6 * D, { status: "growing", started: at(5 * D), seen: at(H), gist: "Songs speed up when you do, and slow down when you stop.", said: "A playlist that follows how fast I'm walking, so the songs speed up when I do.",
  steps: steps(["Write how the tempo should follow the steps", "Find 10 songs at 100 to 130 beats", "Test it on one walk", "Sketch the play screen", "Ask two friends who run to try it"], 2),
  questions: qs([["Would people notice the tempo change, or just feel the song is off?"], ["Running apps already do this. What's different about walking?"], ["Does it need the watch, or is the phone enough?", "The phone is enough. It already counts steps."]]),
  tables: [{ id: "tabl1", name: "Songs to try", cols: ["Song idea", "Beats", "Good for"], rows: [["Slow piano", "70", "Cooling down"], ["City pop", "112", "Walking"], ["Drum and bass", "172", "Running"]] }], notes: notes("Maybe it only changes at the end of a song.") });
const herb = mk("Balcony herb wall", 9 * D, { status: "growing", started: at(8 * D), seen: at(D), gist: "Basil, mint and chilli on the sunny side.", steps: steps(["Measure the railing", "Count the hours of sun", "Buy 6 hanging pots", "Plant basil and mint", "Set a watering day"], 4), questions: qs([["Who waters it when you're on night shift?"]]), notes: notes("Mint spreads, give it its own pot.") });
const klass = mk("Teach a 1-hour photo class", 8 * D, { status: "growing", started: at(7 * D), seen: at(6 * D), gist: "Free first one for friends, see if it's fun.", steps: steps(["List five things beginners get wrong", "Pick a date", "Invite four friends"], 1) });
const G = { ideas: [
  mk("An app where I mumble my dream half asleep and it writes it down", H), mk("Paper lantern for Mum", 3 * H, { kind: "photo", imgs: ["lantern"], gist: "Seen at the night market, 890 baht. She liked the one at the temple fair.", said: "" }),
  mk("Noodle shop finder by broth", 5 * H), mk("One-page Monday report", 2 * D), mk("Weekend on Koh Mak", 4 * D, { gist: "Quiet island near Trat, bikes instead of cars.", kind: "voice", said: "We should do a weekend on Koh Mak, the quiet one near Trat, where you get around by bike." }), mk("ทำคลิปสั้นเรื่องโปรเจกไทล์", 5 * D), mk("Learn to fix my own bike", 6 * D), mk("Desk lamp from an old camera", 7 * D),
  walk, mk("Songs that fade when you cross a road", 2 * D, { status: "joined", into: walk.id }), herb, klass,
  mk("Receipt scanner", 20 * D, { status: "built", started: at(18 * D), built: at(4 * D), seen: at(4 * D), gist: "Snap a receipt and the total is saved.", steps: steps(["Try three receipts", "Save the total", "Use it for a week"], 3) })
] };
if (location.hash === "#many") for (let i = 0; i < 46; i++) G.ideas.push(mk(["Buy a better lamp", "Podcast about lab mistakes and what they teach us", "Cook khao soi", "App that plans shifts around sleep", "Gift for Nok: a tiny tripod"][i % 5] + " " + i, (i + 9) * D));
const reply = (extra) => JSON.parse(JSON.stringify({ ok: true, ideas: G.ideas, ...extra })), find = (i) => G.ideas.find((x) => x.id === i);
const photos = { lantern: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380"><rect width="300" height="380" fill="#3b1d3a"/><circle cx="150" cy="190" r="150" fill="#ff9d3b" opacity=".25"/><path d="M150 0V90" stroke="#e8c48a" stroke-width="4"/><ellipse cx="150" cy="190" rx="86" ry="100" fill="#e8462c"/><ellipse cx="150" cy="190" rx="50" ry="100" fill="#ff7a3d"/><ellipse cx="150" cy="190" rx="16" ry="100" fill="#ffb45c"/><rect x="112" y="84" width="76" height="14" rx="4" fill="#e8b14a"/><rect x="112" y="282" width="76" height="14" rx="4" fill="#e8b14a"/><path d="M150 296V360" stroke="#ffd257" stroke-width="7"/></svg>') };
window.SEED_API = async (m, b, q) => {
  await new Promise((ok) => setTimeout(ok, b && (b.audio || b.images || b.op === "plan") ? 1600 : 60));
  if (q) return photos[decodeURIComponent(q.slice(5))];
  if (m === "GET") return reply();
  const x = find(b.id);
  if (b.audio || b.images) {
    const imgs = (b.images || []).map((d, i) => { photos[b.id + i] = "data:image/jpeg;base64," + d; return b.id + i; });
    G.ideas.unshift(blank({ id: b.id, at: b.at, kind: b.audio ? "voice" : "photo", imgs, title: b.audio ? "Colour picker from real life" : one(b.text, 90) || "A saved picture", gist: b.audio ? "Point the phone at anything and it saves the colours as a palette." : "", said: b.audio ? "What if I could point my phone at something and it keeps the colours for me." : b.text || "" }));
  } else if (b.op === "plan") {
    const add = (l, t, more) => t.forEach((text) => { if (!x[l].some((y) => y.text === text)) x[l].push({ id: "made" + (++n), text, ...more }); });
    if (b.want !== "questions") add("steps", ["Write the idea in one clear sentence", "Sketch it on paper for 10 minutes", "Show it to one friend and ask what's missing"], { done: "" });
    if (b.want !== "steps") add("questions", ["Who would miss this if it didn't exist?", "What do you use today instead, and why isn't that enough?", "What is the smallest version you'd still be proud of?"], { answer: "" });
  } else apply(G, b);
  return reply();
};
const w = /w=(\d+)/.exec(location.search); if (w) document.body.style.width = w[1] + "px";
window.SEED_MIC = (drop, toast) => { toast("The preview can't listen, so here's a sample voice note"); drop({ audio: { sample: true } }); };

setTimeout(() => { const c = document.createElement("canvas").getContext("webgl"); document.title = "why: " + window.GLASS.why + " | " + (c ? c.getParameter(c.VERSION) : "none"); }, 300);
