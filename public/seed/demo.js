// Sample ideas, kept only while the page is open. Stands in for the server.
(function () {
  try { ["seed-garden", "seed-ops"].forEach(function (k) { localStorage.removeItem(k); }); if (window.indexedDB) indexedDB.deleteDatabase("seed"); } catch (e) {}
  var H = 36e5, D = 24 * H, now = Date.now(), at = function (ms) { return new Date(now - ms).toISOString(); }, day = function (n) { var d = new Date(now - n * D); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }, n = 0, id = function () { return "demo-" + (++n) + "-idea"; };
  function mk(emoji, title, gist, cat, ago, o) { return Object.assign({ id: id(), src: "s" + n, title: title, gist: gist, cat: cat, emoji: emoji, kind: "text", said: "", imgs: [], at: at(ago), steps: [], notes: [], water: [], status: "stream", started: "", seen: "" }, o || {}); }
  var st = function (list, done, first) { return list.map(function (t, i) { return { id: "st" + (++n), text: t, done: i < done ? at((first - i) * D) : "" }; }); }, nt = function () { return [].map.call(arguments, function (t, i) { return { id: "nt" + (++n), text: t, at: at((i + 1) * D) }; }); };
  var G = { cats: { "App ideas": "📱", "Gift ideas": "🎁", "Work": "💼", "Places to go": "🗺️", "Home": "🏠" }, ideas: [
    mk("🌙", "Dream diary app", "Say your dream half asleep and it writes it down, then finds what keeps coming back.", "App ideas", 1 * H, { kind: "voice", said: "An app where I can just mumble my dream when I wake up, and it writes it down. And maybe it tells me which things keep coming back." }),
    mk("🍜", "Noodle shop finder by broth", "Pick the broth you're in the mood for and see who does it best nearby.", "App ideas", 5 * H),
    mk("🏮", "Paper lantern for Mum", "Seen at the night market, 890 baht. She liked the one at the temple fair.", "Gift ideas", 3 * H, { kind: "photo", imgs: ["lantern"] }),
    mk("📊", "One-page Monday report", "Replace the long slide deck with one page everyone reads in two minutes.", "Work", 2 * D, { seen: at(D) }),
    mk("🏝️", "Weekend on Koh Mak", "Quiet island near Trat, bikes instead of cars.", "Places to go", 4 * D, { seen: at(3 * D) }),
    mk("🎧", "Playlist app that follows your walk", "Songs speed up when you do.", "App ideas", 6 * D, { status: "growing", started: at(5 * D), seen: at(D), steps: st(["Write how the tempo should follow the steps", "Find 10 songs at 100 to 130 beats", "Test with one walk", "Sketch the play screen"], 2, 3), notes: nt("Maybe it only changes at the end of a song."), water: [day(1)] }),
    mk("🪴", "Balcony herb wall", "Basil, mint and chilli on the sunny side.", "Home", 9 * D, { status: "growing", started: at(8 * D), seen: at(D), steps: st(["Measure the railing", "Count the hours of sun", "Buy 6 hanging pots", "Plant basil and mint", "Set a watering day"], 4, 5), notes: nt("Mint spreads, give it its own pot.", "Chilli needs the hottest corner."), water: [day(2), day(1)] }),
    mk("📚", "Teach a 1-hour photo class", "Free first one for friends, see if it's fun.", "Work", 8 * D, { status: "growing", started: at(7 * D), seen: at(6 * D), steps: st(["List five things beginners get wrong", "Pick a date", "Invite four friends"], 1, 6) }),
    mk("🎂", "Photo book for Dad's 60th", "One photo from each year.", "Gift ideas", 3 * D, { status: "growing", started: at(1 * D), seen: at(H), steps: st(["Collect photos from the family chat", "Choose one for each year", "Order the book"], 0, 0) }),
    mk("🧾", "Receipt scanner", "Snap a receipt and the total is saved.", "App ideas", 20 * D, { status: "built", started: at(18 * D), built: at(4 * D), seen: at(4 * D), steps: st(["Try three receipts", "Save the total", "Use it for a week"], 3, 12) })
  ] };
  function reply(extra) { return JSON.parse(JSON.stringify(Object.assign({ ok: true, ideas: G.ideas, cats: G.cats }, extra))); }
  var find = function (i) { return G.ideas.find(function (x) { return x.id === i; }); };
  var pic = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380"><rect width="300" height="380" fill="#3b1d3a"/><circle cx="150" cy="190" r="150" fill="#ff9d3b" opacity=".25"/><path d="M150 0V90" stroke="#e8c48a" stroke-width="4"/><ellipse cx="150" cy="190" rx="86" ry="100" fill="#e8462c"/><ellipse cx="150" cy="190" rx="50" ry="100" fill="#ff7a3d"/><ellipse cx="150" cy="190" rx="16" ry="100" fill="#ffb45c"/><rect x="112" y="84" width="76" height="14" rx="4" fill="#e8b14a"/><rect x="112" y="282" width="76" height="14" rx="4" fill="#e8b14a"/><path d="M150 296V360" stroke="#ffd257" stroke-width="7"/></svg>'), photos = { lantern: pic };
  window.SEED_API = function (m, b, q) {
    return new Promise(function (ok) { setTimeout(ok, b && (b.op === "add" || b.op === "plan" || b.audio) ? 1500 : 60); }).then(function () {
      if (q) return photos[decodeURIComponent(q.slice(5))];
      if (m === "GET") return reply();
      var x = find(b.id), t = new Date().toISOString();
      if (b.op === "add") {
        var im = (b.images || []).map(function (d, i) { var k = b.id + i; photos[k] = "data:image/jpeg;base64," + d; return k; }), w = b.text || "", l = w.toLowerCase();
        var cat = b.audio ? "App ideas" : /gift|present|birthday/.test(l) ? "Gift ideas" : /app|website|game/.test(l) ? "App ideas" : /trip|travel|visit|island|cafe/.test(l) ? "Places to go" : /work|meeting|client/.test(l) ? "Work" : /home|room|kitchen/.test(l) ? "Home" : "Life";
        if (!G.cats[cat]) G.cats[cat] = "🌈";
        G.ideas.unshift(mk(b.audio ? "🎨" : im.length ? "🖼️" : "💡", b.audio ? "Colour picker from real life" : w.split(/\s+/).slice(0, 7).join(" ") || "A saved picture", b.audio ? "Point the phone at anything and it saves the colours as a palette." : w, cat, 0, { id: b.id, src: b.id, kind: b.audio ? "voice" : im.length ? "photo" : "text", said: b.audio ? "What if I could point my phone at something and it keeps the colours for me." : w, imgs: im }));
        return reply({ planted: [b.id] });
      }
      if (b.op === "plan" && x) { x.status = x.status === "built" ? x.status : "growing"; x.started = x.started || t; ["Write the idea in one clear sentence", "Sketch it on paper for 10 minutes", "Show it to one friend and ask what's missing"].forEach(function (s) { if (!x.steps.some(function (y) { return y.text === s; })) x.steps.push({ id: "st" + (++n), text: s, done: "" }); }); return reply(); }
      if (b.audio && x) { x.notes.push({ id: b.note, text: "A sample spoken thought.", at: t }); return reply(); }
      window.SEED_DO(G, b); return reply();
    });
  };
  window.SEED_MIC = function (note, drop, add, toast) { toast("The preview can't listen, so here's a sample voice note"); var a = { sample: true }; if (note) add(note, a); else drop({ audio: a }); };
})();
