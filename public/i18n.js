// Thai for the whole app. The app itself is written in English; in Thai mode this turns every text on the page into Thai
// just before it is drawn, from the list in th.js (window.TH). The data underneath stays English, so nothing breaks when switching.
// A key in th.js may hold {n} for a number and {x} for any text (also {n1}, {x2}…): "{n} kcal left" -> "เหลือ {n} kcal".
// Same file in Fuel and Aura.
(function () {
  "use strict";
  var KEY = "app_lang_device", lang = "en";
  try { lang = localStorage.getItem(KEY) === "th" ? "th" : "en"; } catch (e) {}
  var I = window.I18N = { lang: lang, thai: lang === "th", tr: function (s) { return s; }, add: function () {}, watch: function () {}, miss: new Set(),
    set: function (l) { try { if (l === "th") localStorage.setItem(KEY, "th"); else localStorage.removeItem(KEY); } catch (e) {} } };
  if (!I.thai) return;
  // The list of Thai texts, only fetched in Thai mode, and before the page itself is drawn.
  var here = document.currentScript.src; document.write('<script src="' + here.replace("i18n.js", "th.js") + '"><\/script>');
  document.documentElement.lang = "th"; document.documentElement.classList.add("th");

  // Headless Thai letters everywhere: Sukhumvit Set, the one on iPhones, and IBM Plex Sans Thai where it's missing.
  // Titles have a typeface of their own. A page can say which one goes with each of its fonts: window.I18N_FONTS =
  // { faces: { Anton: "kanit" }, head: "prompt", titles: "h1,h2", base: false }. Only Thai letters change; numbers and English keep the page's font.
  var F = window.I18N_FONTS || {}, base = (document.currentScript && document.currentScript.src || "").replace(/[^/]*$/, "");
  var FILES = { ui: [["400", "400", "Text"], ["500", "500", "Medium"], ["600", "600", "SemiBold"], ["700 900", "700", "Bold"]], kanit: [["100 500", "kanit-500"], ["600 900", "kanit-700"]],
    mitr: [["100 500", "mitr-500"], ["600 900", "mitr-600"]], chonburi: [["100 900", "chonburi-400"]], prompt: [["100 600", "prompt-600"], ["700 900", "prompt-700"]] };
  function face(family, set) {
    return FILES[set].map(function (f) {
      return '@font-face{font-family:"' + family + '";font-weight:' + f[0] + ";font-display:swap;src:" + (f[2] ? 'local("SukhumvitSet-' + f[2] + '"),local("Sukhumvit Set ' + f[2] + '"),' : "") + "url(" + base + "thai-" + f[1] + '.woff2) format("woff2");unicode-range:U+0E00-0E7F}';
    }).join("");
  }
  var SYS = '-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif', TEXT = '"Thai UI",' + SYS, TITLE = '"Thai Title","Thai UI",' + SYS, TITLES = F.titles || "h1,h2,h3";
  var css = face("Thai UI", "ui") + face("Thai Title", F.head || "ui") + Object.keys(F.faces || {}).map(function (k) { return face(k, F.faces[k]); }).join("") +
    (F.base === false ? "" : "html.th,html.th body{font-family:" + TEXT + "}") + (F.head ? "html.th :is(" + TITLES + "){font-family:" + TITLE + "}" : "") +
    "html.th body *:not(.aurabrand):not(.vital-mark):not(.aurabrand *){letter-spacing:0!important}html.th :is(h1,h2,h3,h4,button b){line-height:1.35!important}" + (F.css || "");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var INNER = ":host{font-family:" + TEXT + "!important}*{letter-spacing:0!important}h1,h2,.big,.verdict{font-family:" + TITLE + ";line-height:1.35!important}";

  // Dates and times the app writes for people. (Dates used as keys are made another way and stay as they are.)
  ["toLocaleDateString", "toLocaleTimeString", "toLocaleString"].forEach(function (f) {
    var old = Date.prototype[f];
    Date.prototype[f] = function (l, o) { return old.call(this, l === "en-US" || l === "en-GB" || l === undefined || (Array.isArray(l) && !l.length) ? "th-TH" : l, o); };
  });

  var D = new Map(), low = new Map(), pats = null, cache = new Map(), out = new Set();
  var NUM = "[-−+]?฿?\\d[\\d.,]*(?<![.,])";
  function add(map) {
    Object.keys(map || {}).forEach(function (k) { if (typeof map[k] !== "string" || !map[k]) return; D.set(k, map[k]); low.set(k.toLowerCase(), map[k]); });
    cache.clear();
  }
  function build() {
    pats = [];
    Object.keys(window.TH || {}).forEach(function (k) {
      if (!/\{[nx]\d?\}/.test(k)) { D.set(k, window.TH[k]); if (!low.has(k.toLowerCase())) low.set(k.toLowerCase(), window.TH[k]); return; }
      var names = [], re = k.split(/(\{[nx]\d?\})/).map(function (p) {
        if (!/^\{[nx]\d?\}$/.test(p)) return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        names.push(p); return p[1] === "n" ? "(" + NUM + ")" : "(.+?)";
      }).join("");
      pats.push({ re: new RegExp("^" + re + "$", "i"), names: names, to: window.TH[k], w: k.replace(/\{[nx]\d?\}/g, "").length });
    });
    pats.sort(function (a, b) { return b.w - a.w; });
  }
  var latin = /[A-Za-z]/;
  function find(c, depth) {
    if (!latin.test(c)) return c;
    var r = D.get(c) || low.get(c.toLowerCase()); if (r) return r;
    var t = /^(\d{1,2}):(\d\d) ?(AM|PM)$/i.exec(c); if (t) return ((+t[1] % 12) + (/p/i.test(t[3]) ? 12 : 0)) + ":" + t[2] + " น.";
    var fit = function (loose) {
      for (var i = 0; i < pats.length; i++) {
        if ((pats[i].w < 4) !== loose) continue;
        var m = pats[i].re.exec(c); if (!m) continue;
        return pats[i].names.reduce(function (s, n, k) { var v = m[k + 1]; return s.split(n).join(n[1] === "n" ? v : find(v, 1) || v); }, pats[i].to);
      }
      return null;
    };
    r = fit(false); if (r) return r;
    // Emoji and signs around the words stay where they are.
    var e = /^([^A-Za-z0-9\u0E00-\u0E7F฿]*)([\s\S]*?)([^A-Za-z0-9\u0E00-\u0E7F.!?%)]*)$/.exec(c);
    if (e && (e[1] || e[3]) && e[2] && e[2] !== c) {
      if (e[1] && e[3]) { r = find(e[2] + e[3], depth) || find(e[1] + e[2], depth); if (r) return r === e[2] + e[3] ? c : (find(e[2] + e[3], depth) ? e[1] + r : r + e[3]); }
      r = find(e[2], depth); if (r) return e[1] + r + e[3];
    }
    // Several short texts in one: every part has to be known.
    var seps = [[/ · /, " · "], [/(?<=[.!?…]) (?=[A-Z0-9“"฿])/, " "], [/, /, ", "]];
    for (var k = 0; k < seps.length; k++) {
      var ps = c.split(seps[k][0]); if (ps.length < 2) continue;
      var ts = ps.map(function (p) { return find(p, 1); }); if (ts.every(Boolean)) return ts.join(seps[k][1]);
    }
    return fit(true);
  }
  function tr(s) {
    if (typeof s !== "string" || !latin.test(s) || out.has(s)) return s;
    if (!pats) { if (!window.TH) return s; build(); }
    if (cache.has(s)) return cache.get(s);
    var core = s.replace(/\s+/g, " ").trim(), r = find(core, 0), v = r === null ? s : /^\s*/.exec(s)[0] + r + /\s*$/.exec(s)[0];
    if (r === null) I.miss.add(core); else if (out.size < 20000) out.add(v);
    if (cache.size > 6000) cache.clear();
    cache.set(s, v); return v;
  }
  var ATTR = ["aria-label", "placeholder", "title", "alt"], SKIP = /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/;
  function text(n) {
    var p = n.parentNode; if (p && (SKIP.test(p.nodeName) || (p.closest && p.closest("[data-raw]")))) return;
    var v = tr(n.data); if (v !== n.data) n.data = v;
  }
  function attrs(el) { ATTR.forEach(function (a) { var v = el.getAttribute(a); if (v) { var w = tr(v); if (w !== v) el.setAttribute(a, w); } }); }
  function walk(n) {
    if (n.nodeType === 3) return text(n);
    if (n.nodeType !== 1 && n.nodeType !== 11) return;
    if (n.nodeType === 1) { if (SKIP.test(n.nodeName)) { if (n.nodeName === "TEXTAREA") attrs(n); return; } attrs(n); }
    var w = document.createTreeWalker(n, 5), k; while ((k = w.nextNode())) k.nodeType === 3 ? text(k) : attrs(k);
  }
  function watch(root) {
    walk(root);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { if (m.type === "childList") m.addedNodes.forEach(walk); else if (m.type === "characterData") text(m.target); else attrs(m.target); });
    }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  // Parts of the page with a root of their own (Kept and Sprout).
  var shadow = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (o) {
    var r = shadow.call(this, o), s = document.createElement("style"); s.textContent = INNER; watch(r);
    new MutationObserver(function () { if (!s.isConnected || r.lastChild !== s) r.appendChild(s); }).observe(r, { childList: true }); r.appendChild(s); return r;
  };
  I.tr = tr; I.add = add; I.watch = watch;
  watch(document.documentElement);
})();
