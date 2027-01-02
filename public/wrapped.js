// Fuel Wrapped: a month (or a year) of the food and water log, told as full-screen stories.
// Tap the right side for the next one, the left side to go back, hold to pause, swipe down to close.
(function () {
  "use strict";
  // --gut: the empty space beside the card on a wide screen. Side safe areas only count for the part that reaches past it.
  var CSS = ".fw{--gut:0px;position:absolute;inset:0;z-index:60;background:#08060f;color:#fff;touch-action:none;display:grid;place-items:center;animation:fwin .35s ease-out}" +
    "@keyframes fwin{from{opacity:0;transform:scale(.96)}}" +
    ".fw .stage{position:relative;overflow:hidden;width:100%;height:100%;background:#5b21b6}" +
    "@media (min-width:660px){.fw{--gut:calc((100vw - min(100vw,(100vh - 32px)*.62))/2)}.fw .stage{width:min(100vw,calc((100vh - 32px)*.62));height:calc(100vh - 32px);border-radius:28px}}" +
    ".fw .scene{position:absolute;inset:0;overflow:hidden;background:var(--a)}.fw .scene.in{animation:fwopen .75s cubic-bezier(.5,0,.15,1) both}@keyframes fwopen{from{clip-path:circle(0% at var(--x) var(--y))}to{clip-path:circle(150% at var(--x) var(--y))}}" +
    // moving patterns behind each screen
    ".fw .pat{position:absolute;z-index:1;pointer-events:none}.fw .rays{left:50%;top:var(--py,34%);width:260vmax;height:260vmax;margin:-130vmax;background:repeating-conic-gradient(rgba(255,255,255,.13) 0 9deg,transparent 9deg 18deg);animation:fwspin 38s linear infinite}@keyframes fwspin{to{transform:rotate(360deg)}}" +
    ".fw .rings{left:50%;top:var(--py,30%)}.fw .rings i{position:absolute;width:120vmax;height:120vmax;margin:-60vmax;border-radius:50%;border:14px solid rgba(255,255,255,.28);animation:fwring 5s linear infinite;animation-delay:calc(var(--k)*-1.25s)}@keyframes fwring{from{transform:scale(.05);opacity:1}to{transform:scale(1);opacity:0}}" +
    ".fw .stripes{inset:-60%;background:repeating-linear-gradient(115deg,rgba(255,255,255,.12) 0 34px,transparent 34px 80px);animation:fwstripe 3.5s linear infinite}@keyframes fwstripe{to{transform:translateX(88.3px)}}" +
    ".fw .polka{inset:-60px;background:radial-gradient(circle,rgba(255,255,255,.2) 9px,transparent 10px) 0 0/60px 60px;animation:fwpolka 4s linear infinite}@keyframes fwpolka{to{transform:translate(60px,60px)}}" +
    // foods circling a big one, foods bouncing off the edges
    ".fw .orbit{position:relative;width:min(66vw,34vh,280px);aspect-ratio:1;align-self:center;flex:none}.fw .orbit .mid{position:absolute;inset:0;display:grid;place-items:center;font-size:104px;line-height:1;animation:fwbeat 1.5s ease-in-out infinite}@keyframes fwbeat{0%,100%{transform:scale(1) rotate(-5deg)}50%{transform:scale(1.14) rotate(5deg)}}" +
    ".fw .orbit .wheel{position:absolute;inset:0;animation:fwspin 13s linear infinite}.fw .orbit .wheel span{position:absolute;left:50%;top:50%;width:0;height:0;transform:rotate(calc(var(--k)*1turn/var(--n))) translateY(calc(min(66vw,34vh,280px)*-.47))}.fw .orbit .wheel b{position:absolute;font-size:36px;line-height:1;width:44px;margin:-22px;text-align:center;font-weight:400;animation:fwback 13s linear infinite}@keyframes fwback{from{transform:rotate(calc(var(--k)*-1turn/var(--n)))}to{transform:rotate(calc(var(--k)*-1turn/var(--n) - 1turn))}}" +
    ".fw .bx{position:absolute;z-index:1;left:0;top:0;width:calc(100% - 52px);pointer-events:none;animation:fwbx var(--d) linear var(--w) infinite alternate}.fw .by{height:100%;animation:fwby var(--e) linear var(--w) infinite alternate}.fw .bx{height:calc(100% - 60px)}.fw .bx span{display:block;width:52px;font-size:40px;line-height:1.3;opacity:.8;animation:fwspin var(--s) linear infinite}@keyframes fwbx{from{transform:translateX(0)}to{transform:translateX(100%)}}@keyframes fwby{from{transform:translateY(0)}to{transform:translateY(100%)}}" +
    // titles arrive word by word
    ".fw .t span{display:inline-block;animation:fwword .6s cubic-bezier(.2,1.6,.4,1) both;animation-delay:calc(var(--k)*.09s + .3s)}@keyframes fwword{from{opacity:0;transform:translateY(26px) rotate(9deg) scale(.6)}}" +
    ".fw .art{width:min(58vw,30vh,250px);height:auto;align-self:center;overflow:visible;flex:none}.fw .art *{transform-box:fill-box}" +
    ".fw .shoot{transform-box:view-box!important;animation:fwshoot .5s cubic-bezier(.6,0,1,.6) .75s both}@keyframes fwshoot{from{transform:translate(170px,-150px)}}.fw .hit{transform-origin:50% 50%;animation:fwhit .55s ease-out 1.22s both}@keyframes fwhit{0%{transform:none}25%{transform:scale(1.13) rotate(-3deg)}60%{transform:scale(.96) rotate(2deg)}}.fw .shock{transform-origin:50% 50%;animation:fwshock 1s ease-out 1.22s both}@keyframes fwshock{0%{transform:scale(.2);opacity:0}10%{opacity:1}100%{transform:scale(1.7);opacity:0}}" +
    ".fw .fill{transform-origin:0 50%;animation:fwfill 1.5s cubic-bezier(.3,.6,.3,1) .5s both}@keyframes fwfill{from{transform:scaleX(0)}80%{transform:scaleX(.93)}}.fw .flag{transform-origin:0 100%;animation:fwflag 1s ease-in-out infinite alternate}@keyframes fwflag{from{transform:skewY(-7deg)}to{transform:skewY(9deg)}}.fw .runner{transform-box:view-box!important;animation:fwrun 1.5s cubic-bezier(.3,.6,.3,1) .5s both}@keyframes fwrun{from{transform:translateX(-196px)}80%{transform:translateX(-14px)}}.fw .hop{animation:fwhop .34s ease-in-out infinite alternate}@keyframes fwhop{to{transform:translateY(-9px) rotate(-5deg)}}" +
    ".fw .slam{animation:fwslam .7s cubic-bezier(.5,0,.9,.5) both,fwbeat 1.7s ease-in-out 1.4s infinite!important;font-size:150px;align-self:center;transform-origin:50% 100%}@keyframes fwslam{0%{transform:translateY(-90vh)}72%{transform:none}82%{transform:scale(1.35,.6)}100%{transform:none}}.fw .quake{animation:fwquake .45s linear .62s}@keyframes fwquake{20%{transform:translate(-9px,7px)}40%{transform:translate(8px,-6px)}60%{transform:translate(-6px,4px)}80%{transform:translate(4px,-2px)}}" +
    ".fw .lift{align-self:center;animation:fwlift 1.5s cubic-bezier(.3,0,.3,1) infinite alternate!important}@keyframes fwlift{0%,15%{transform:translateY(20px) rotate(-3deg)}85%,100%{transform:translateY(-14px) rotate(3deg)}}" +
    ".fw .swim{position:absolute;z-index:2;font-size:44px;left:-70px;pointer-events:none;animation:fwswim var(--d) linear var(--w) infinite}.fw .swim span{display:block;transform:scaleX(-1)}@keyframes fwswim{25%{transform:translate(28vw,-22px)}50%{transform:translate(62vw,16px)}75%{transform:translate(92vw,-14px)}100%{transform:translate(132vw,8px)}}" +
    ".fw .bub{position:absolute;z-index:1;bottom:-40px;border-radius:50%;border:3px solid rgba(255,255,255,.6);background:rgba(255,255,255,.14);pointer-events:none;animation:fwbub var(--d) ease-in var(--w) infinite}@keyframes fwbub{25%{transform:translate(14px,-28vh)}50%{transform:translate(-12px,-56vh)}75%{transform:translate(12px,-84vh)}100%{transform:translate(0,-115vh)}}" +
    ".fw .conf{position:absolute;z-index:1;left:50%;top:42%;width:12px;height:20px;border-radius:3px;pointer-events:none;animation:fwconf 2.6s cubic-bezier(.1,.8,.4,1) calc(var(--k)*.012s + .7s) both}@keyframes fwconf{0%{transform:translate(0,0) scale(0)}45%{opacity:1}100%{transform:translate(var(--tx),var(--ty)) rotate(var(--r));opacity:0}}" +
    ".fw .tight{gap:9px;padding-top:calc(env(safe-area-inset-top,0px) + 62px);padding-bottom:22px}.fw .tight .art{width:min(42vw,19vh)}.fw .tight .orbit{zoom:.68}.fw .tight .n{font-size:min(19vw,11vh)}" +
    ".fw .blob{position:absolute;border-radius:50%;width:95%;aspect-ratio:1;background:var(--b);animation:fwblob 11s ease-in-out infinite alternate}" +
    ".fw .b1{left:-35%;top:-22%}.fw .b2{right:-45%;bottom:-20%;background:var(--c);animation-duration:14s;animation-direction:alternate-reverse}" +
    "@keyframes fwblob{to{transform:translate(22%,14%) scale(1.18)}}" +
    ".fw .bars{position:absolute;z-index:4;left:calc(14px + max(0px,env(safe-area-inset-left,0px) - var(--gut)));right:calc(14px + max(0px,env(safe-area-inset-right,0px) - var(--gut)));top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;gap:4px;height:auto}" +
    ".fw .bars span{flex:1;height:4px;border-radius:3px;background:rgba(255,255,255,.32);overflow:hidden}.fw .bars i{display:block;width:100%;height:100%;background:#fff;border-radius:3px;transform-origin:0 50%;transform:scaleX(0);transition:none}" +
    ".fw .x{position:absolute;z-index:5;right:calc(8px + max(0px,env(safe-area-inset-right,0px) - var(--gut)));top:calc(env(safe-area-inset-top,0px) + 20px);width:48px;height:48px;font-size:22px;color:#fff}" +
    ".fw .sl{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;justify-content:center;gap:14px;padding:calc(env(safe-area-inset-top,0px) + 76px) calc(28px + max(0px,env(safe-area-inset-right,0px) - var(--gut))) calc(env(safe-area-inset-bottom,0px) + 40px) calc(28px + max(0px,env(safe-area-inset-left,0px) - var(--gut)))}" +
    ".fw .sl>*{animation:fwup .7s cubic-bezier(.2,.9,.2,1) both;animation-delay:calc(var(--i,0)*.16s + .08s)}@keyframes fwup{from{opacity:0;transform:translateY(38px)}}" +
    ".fw p{margin:0;font-size:19px;line-height:1.4;max-width:30ch}.fw .t{font-size:34px;line-height:1.08;font-weight:800;letter-spacing:-.025em;text-wrap:balance}" +
    ".fw .n{font-size:min(29vw,128px);line-height:.9;font-weight:900;letter-spacing:-.05em;font-variant-numeric:tabular-nums}.fw .n small{font-size:.26em;letter-spacing:-.01em;margin-left:.2em}" +
    "@media (min-width:660px){.fw .n{font-size:min(17vh,120px)}}.fw .n.m{font-size:min(21vw,92px)}" +
    ".fw .e{font-size:104px;line-height:1}.fw .e.w{animation:fwup .7s cubic-bezier(.2,.9,.2,1) both,fwwig 1.6s ease-in-out .9s infinite}@keyframes fwwig{25%{transform:rotate(-9deg)}75%{transform:rotate(9deg)}}" +
    ".fw ol{list-style:none;margin:0;padding:0;display:grid;gap:11px;animation:none!important}.fw li{display:flex;align-items:center;gap:12px;font-size:18px;animation:fwup .6s cubic-bezier(.2,.9,.2,1) both;animation-delay:calc(var(--k)*.2s + .5s)}" +
    ".fw li .q{font-size:32px;width:40px;text-align:center;flex:none}.fw li>div{flex:1;min-width:0}.fw li b{display:block;font-weight:700;line-height:1.2;overflow-wrap:anywhere}.fw .bar{height:12px;border-radius:7px;margin-top:5px;background:#fff;transform-origin:0 50%;animation:fwgrow .9s cubic-bezier(.2,.9,.2,1) both;animation-delay:calc(var(--k)*.2s + .75s)}@keyframes fwgrow{from{transform:scaleX(0)}}" +
    ".fw li em{font-style:normal;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}" +
    ".fw .rain{position:absolute;z-index:1;top:-12%;font-size:38px;animation:fwrain var(--d) linear var(--w) infinite;pointer-events:none}@keyframes fwrain{to{transform:translateY(130vh) rotate(var(--r))}}" +
    ".fw .dots{display:flex;flex-wrap:wrap;gap:8px}.fw .dots i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:13px;font-weight:700;background:rgba(0,0,0,.24);animation:fwpop .45s cubic-bezier(.2,1.7,.4,1) both;animation-delay:calc(var(--k)*.07s + .8s)}.fw .dots .on{background:#fff;color:#1b1030}@keyframes fwpop{from{transform:scale(0)}}" +
    ".fw .sea{position:absolute;z-index:1;left:-10%;right:-10%;bottom:0;height:var(--h);background:rgba(255,255,255,.2);animation:fwsea 2.4s cubic-bezier(.2,.8,.2,1) both}.fw .sea::before{content:'';position:absolute;left:0;right:0;top:-13px;height:14px;background:radial-gradient(circle at 20px 20px,rgba(255,255,255,.2) 20px,transparent 21px) 0 0/40px 14px repeat-x;animation:fwwave 2.6s linear infinite}@keyframes fwsea{from{height:0}}@keyframes fwwave{to{background-position:40px 0}}" +
    ".fw .chips{display:flex;flex-wrap:wrap;gap:8px}.fw .chips button{min-height:44px;padding:0 18px;border-radius:22px;background:rgba(0,0,0,.25);color:#fff;font-weight:600}.fw .chips .on{background:#fff;color:#1b1030}" +
    ".fw .go{min-height:54px;border-radius:27px;background:#fff;color:#1b1030;font-size:18px;font-weight:800;padding:0 28px;align-self:flex-start}" +
    ".fw .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.fw .grid div{background:rgba(0,0,0,.24);border-radius:18px;padding:13px 14px;font-size:14px;line-height:1.3}.fw .grid b{display:block;font-size:25px;letter-spacing:-.02em;line-height:1.15}" +
    ".fw .paused{animation-play-state:paused}.fw .foot{font-size:14px;opacity:.88}" +
    "@media (max-height:700px){.fw .e{font-size:64px}.fw .slam{font-size:96px}.fw .orbit .mid{font-size:74px}.fw .orbit .wheel b{font-size:28px}.fw .t{font-size:27px}.fw p{font-size:16px}.fw li{font-size:16px}.fw .sl{gap:9px}}";

  window.FuelWrapped = function (app) {
    var guess = app.emoji; app.emoji = function (n) { return /mala|hot ?pot|shabu/i.test(n) ? "🍲" : guess(n); };
    var h = app.h, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (!document.getElementById("fw-css")) document.head.appendChild(h("style", { id: "fw-css", text: CSS }));
    var num = function (n) { return Math.round(n).toLocaleString("en-US"); };
    var date = function (d, o) { return new Date(d + "T12:00:00").toLocaleDateString("en-US", o || { weekday: "long", month: "long", day: "numeric" }); };
    var nameOf = function (p) { return p === "last15" ? "last 15 days" : p.length === 4 ? p : date(p + "-15", { month: "long" }); };
    var days = function (n) { return n + (n === 1 ? " day" : " days"); };

    var bars = h("div", { class: "bars" }), body = h("div"), stage = h("div", { class: "stage" }, [body, bars, h("button", { class: "x", "aria-label": "Close", text: "✕", onclick: close })]);
    var root = h("div", { class: "fw", role: "dialog", "aria-label": "Fuel Wrapped" }, [stage]);
    var slides = [], at = 0, t0 = 0, spent = 0, paused = false, raf = 0, alive = true, LONG = 7000, ask = 0;
    document.body.appendChild(root); document.documentElement.classList.add("sheet-open");
    function close() { alive = false; cancelAnimationFrame(raf); root.remove(); document.documentElement.classList.remove("sheet-open"); removeEventListener("keydown", onKey); }

    // ---- pieces ----
    function count(n, unit, small) {
      var v = h("span", { text: "0" }), el = h("div", { class: "n" + (small ? " m" : "") }, [v, unit ? h("small", { text: unit }) : null]);
      var dec = n % 1 ? 1 : 0, s = performance.now() + 250;
      if (still) v.textContent = n.toLocaleString("en-US"); else (function step(now) {
        var k = Math.max(0, Math.min(1, (now - s) / 1400)); k = 1 - Math.pow(1 - k, 4);
        v.textContent = (n * k).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }); if (k < 1 && alive) requestAnimationFrame(step);
      })(s);
      return el;
    }
    var T = function (x) { x = window.I18N ? I18N.tr(x) : x; var a = []; x.split(" ").forEach(function (w, k) { a.push(h("span", { style: "--k:" + k, text: w }), " "); }); return h("div", { class: "t" }, a); }, P = function (x, c) { return h("p", { class: c || "", text: x }); }, E = function (x) { return h("div", { class: "e w", "aria-hidden": "true", text: x }); };
    function rain(list, n) {
      var out = []; if (still) return out;
      for (var i = 0; i < n; i++) out.push(h("span", { class: "rain", "aria-hidden": "true", text: list[i % list.length], style: "left:" + ((i * 37 + 5) % 96) + "%;--d:" + (4.5 + (i * 7 % 5) * .8) + "s;--w:-" + (i * 1.3 % 7).toFixed(1) + "s;--r:" + (i % 2 ? 300 : -260) + "deg;opacity:.55" }));
      return out;
    }
    function foods(list) {
      var max = Math.max.apply(null, list.map(function (f) { return f.kcal; }));
      return h("ol", {}, list.map(function (f, k) { return h("li", { style: "--k:" + k }, [h("span", { class: "q", "aria-hidden": "true", text: app.emoji(f.name) }), h("div", {}, [h("b", { text: f.name }), h("div", { class: "bar", style: "width:" + Math.max(6, f.kcal / max * 100) + "%" })]), h("em", { text: num(f.kcal) })]); }));
    }
    var pat = function (k, y) { return h("div", { class: "pat " + k, style: y ? "--py:" + y : null }, k === "rings" ? [0, 1, 2, 3].map(function (i) { return h("i", { style: "--k:" + i }); }) : null); };
    function orbit(mid, list) {
      list = list.filter(function (x, i) { return list.indexOf(x) === i; }).slice(0, 8);
      return h("div", { class: "orbit", "aria-hidden": "true" }, [h("div", { class: "wheel" }, list.map(function (e, k) { return h("span", { style: "--k:" + k + ";--n:" + list.length }, [h("b", { text: e })]); })), h("div", { class: "mid", text: mid })]);
    }
    function bounce(list, n) {
      var out = []; if (still) return out;
      for (var i = 0; i < n; i++) out.push(h("div", { class: "bx", "aria-hidden": "true", style: "--d:" + (3.1 + i * 7 % 5 * .55).toFixed(2) + "s;--e:" + (2.3 + i * 5 % 7 * .4).toFixed(2) + "s;--s:" + (6 + i % 4 * 2) + "s;--w:-" + (i * 1.7).toFixed(1) + "s" }, [h("div", { class: "by" }, [h("span", { text: list[i % list.length] })])]));
      return out;
    }
    function confetti(n) {
      var out = [], c = ["#fde047", "#fff", "#22d3ee", "#f472b6", "#a3e635"]; if (still) return out;
      for (var i = 0; i < n; i++) { var a = i * 2.4, d = 140 + i * 53 % 240; out.push(h("i", { class: "conf", style: "--k:" + i + ";background:" + c[i % 5] + ";--tx:" + (Math.cos(a) * d).toFixed(0) + "px;--ty:" + (Math.sin(a) * d + 190).toFixed(0) + "px;--r:" + i * 97 % 900 + "deg" })); }
      return out;
    }
    function bubbles(n) { var out = []; if (!still) for (var i = 0; i < n; i++) { var z = 10 + i * 13 % 34; out.push(h("i", { class: "bub", style: "left:" + (i * 41 + 7) % 95 + "%;width:" + z + "px;height:" + z + "px;--d:" + (3.5 + i % 5 * .7) + "s;--w:-" + (i * .9 % 6).toFixed(1) + "s" })); } return out; }
    function draw(box, make) {
      var N = "http://www.w3.org/2000/svg", el = function (t, a, k) { var e = document.createElementNS(N, t); Object.keys(a).forEach(function (x) { e.setAttribute(x, a[x]); }); (k || []).forEach(function (x) { e.appendChild(typeof x === "string" ? document.createTextNode(x) : x); }); return e; };
      return el("svg", { viewBox: box, class: "art", "aria-hidden": "true" }, make(el));
    }
    var target = function () { return draw("0 0 220 210", function (el) {
      var c = function (r, f, k) { return el("circle", { cx: 105, cy: 110, r: r, fill: f, class: k || "" }); };
      return [el("circle", { cx: 105, cy: 110, r: 92, fill: "none", stroke: "#fff", "stroke-width": 7, class: "shock" }), el("g", { class: "hit" }, [c(94, "#7f1d1d"), c(90, "#fff"), c(72, "#ef4444"), c(54, "#fff"), c(36, "#ef4444"), c(17, "#fde047")]),
        el("g", { class: "shoot" }, [el("path", { d: "M105 110L190 32", stroke: "#3b1d0f", "stroke-width": 9, "stroke-linecap": "round" }), el("path", { d: "M176 45l4-27 21-17 1 20 19 3-19 20z", fill: "#22d3ee", stroke: "#0e7490", "stroke-width": 4, "stroke-linejoin": "round" })])];
    }); };
    var overshoot = function () { return draw("0 0 280 120", function (el) {
      return [el("rect", { x: 4, y: 78, width: 272, height: 30, rx: 15, fill: "rgba(0,0,0,.3)" }), el("rect", { x: 4, y: 78, width: 236, height: 30, rx: 15, fill: "#fde047", class: "fill" }), el("path", { d: "M218 22v94", stroke: "#fff", "stroke-width": 6, "stroke-linecap": "round" }), el("path", { d: "M221 22h44l-11 14 11 14h-44z", fill: "#fff", class: "flag" }),
        el("g", { class: "runner" }, [el("g", { class: "hop" }, [el("g", { transform: "translate(240 0) scale(-1 1)" }, [el("text", { x: 0, y: 72, "font-size": 56 }, ["\ud83c\udfc3"])])])])];
    }); };
    // One dot per day of the run.
    function run(st) {
      var a = [], d = new Date(st.from + "T12:00:00");
      for (var i = 0; i < Math.min(st.n, 31); i++) { a.push(h("i", { class: "on", style: "--k:" + i, text: String(d.getDate()) })); d.setDate(d.getDate() + 1); }
      return h("div", { class: "dots" }, a);
    }

    // ---- the story ----
    function story(w) {
      var g = w.goals, name = nameOf(w.period), S = [], all = w.favs.map(function (f) { return f.emoji; }); if (all.length < 4) all = all.concat(["🍽️", "🥤", "💧", "🔥"]);
      var add = function (colors, make, hold) { S.push({ c: colors, make: make, hold: hold }); };
      add(["#5b21b6", "#db2777", "#f59e0b"], function () {
        var ps = ["last15"].concat(w.months.slice(0, 11)), years = {}; w.months.forEach(function (m) { years[m.slice(0, 4)] = (years[m.slice(0, 4)] || 0) + 1; });
        Object.keys(years).forEach(function (y) { if (years[y] > 1) ps.push(y); });
        return bounce(all, 7).concat([pat("rays"), orbit("🎁", all)], [T("Your " + name + ", wrapped"), P(days(w.days) + " of food, from " + date(w.from, { month: "short", day: "numeric" }) + " to " + date(w.to, { month: "short", day: "numeric" }) + "."),
          ps.length > 1 ? h("div", { class: "chips" }, ps.map(function (p) { return h("button", { class: p === w.period ? "on" : "", text: p === "last15" ? "Last 15 days" : nameOf(p), onclick: function () { load(p); } }); })) : null,
          h("button", { class: "go", text: "Unwrap it", onclick: next })]);
      }, true);
      add(["#0f766e", "#0ea5e9", "#a3e635"], function () { return bounce(all, 12).concat([pat("polka"), P("You logged"), count(w.totals.foods, "foods"), P("That adds up to " + num(w.totals.kcal) + " kcal and " + num(w.totals.protein) + " g of protein.")]); });
      if (w.favs.length > 2) add(["#c2410c", "#facc15", "#be123c"], function () {
        return [pat("rays", "24%"), orbit(w.favs[0].emoji, w.favs.slice(1).map(function (f) { return f.emoji; }).concat(w.favs.slice(1).map(function (f) { return f.emoji; }))), T(w.favs[0].name + " was your number one"), h("ol", {}, w.favs.map(function (f, k) { return h("li", { style: "--k:" + k }, [h("span", { class: "q", "aria-hidden": "true", text: f.emoji }), h("div", {}, [h("b", { text: f.name }), h("div", { class: "bar", style: "width:" + f.days / w.favs[0].days * 100 + "%" })]), h("em", { text: days(f.days) })]); }))];
      });
      if (w.protein.streak && w.protein.streak.n > 1) add(["#7c2d12", "#ef4444", "#fb923c"], function () {
        var s = w.protein.streak, all = w.protein.hits === w.days;
        return [pat("rings"), h("div", { class: "e lift", "aria-hidden": "true", text: "🏋️" }), P("Your longest protein streak"), count(s.n, "days in a row"), run(s), P(all ? "You reached " + g.protein + " g every single day you logged." : "You reached " + g.protein + " g on " + w.protein.hits + " of " + days(w.days) + ".")].concat(confetti(s.n > 4 ? 46 : 20));
      });
      if (w.closest) add(["#166534", "#22c55e", "#0ea5e9"], function () {
        var d = w.closest; return [pat("rings"), target(), P("Your best aim"), T(date(d.day)), count(d.kcal, "kcal", true), P(d.diff ? "Only " + num(-d.diff) + " kcal under your " + num(d.limit || g.kcal) + " limit. That's how it's done." : "Exactly on your " + num(d.limit || g.kcal) + " limit."), foods(d.foods.slice(0, 3))].concat(confetti(30));
      });
      if (w.almost && w.almost.diff <= g.kcal * .25) add(["#1d4ed8", "#8b5cf6", "#f472b6"], function () {
        var d = w.almost; return [pat("stripes"), overshoot(), T("So, so close"), P(date(d.day) + " went over by just"), count(d.diff, "kcal", true), P("Without the " + low(d.foods.filter(function (f) { return f.kcal >= d.diff && !/protein/i.test(f.name); }).pop() || d.foods[0]) + ", you'd have made it.")];
      });
      if (w.chaos) add(["#991b1b", "#ea580c", "#7e22ce"], function () {
        var d = w.chaos, em = d.foods.map(function (f) { return app.emoji(f.name); });
        return bounce(em, 9).concat(rain(em, 6), [pat("rays"), P("And then there was"), T(date(d.day)), count(d.kcal, "kcal", true), foods(d.foods), P("Zero regrets. The next day was a clean start.")]);
      });
      if (w.biggest) add(["#86198f", "#f43f5e", "#fbbf24"], function () { var b = w.biggest; return [pat("rays", "38%"), P("The heavyweight champion"), h("div", { class: "e slam", "aria-hidden": "true", text: app.emoji(b.name) }), T(b.name), count(b.kcal, "kcal", true), P("All in one go, on " + date(b.day, { month: "long", day: "numeric" }) + ".")]; });
      if (w.water.days) add(["#0c4a6e", "#0284c7", "#22d3ee"], function () {
        var x = w.water; return bubbles(14).concat(still ? [] : ["🐟", "🐠", "🐡"].map(function (f, k) { return h("div", { class: "swim", "aria-hidden": "true", style: "bottom:" + (7 + k * 9) + "%;--d:" + (9 + k * 3) + "s;--w:-" + k * 4 + "s" }, [h("span", { text: f })]); }), [h("div", { class: "sea", style: "--h:" + (30 + 50 * Math.min(1, x.hits / x.days)) + "%" }), P("You drank"), count(Math.round(w.totals.ml / 100) / 10, "liters"),
          P("You reached " + num(g.water) + " ml on " + x.hits + " of " + days(x.days) + (x.streak && x.streak.n > 1 ? ", with " + x.streak.n + " in a row" : "") + "."), P("Best day: " + date(x.best.day, { month: "long", day: "numeric" }) + ", with " + num(x.best.ml) + " ml.")]);
      });
      if (w.soda.ml > 500) add(["#111827", "#b91c1c", "#4b5563"], function () { return bubbles(22).concat([pat("stripes"), E("🥤"), P("About"), count(Math.round(w.soda.ml / 100) / 10, "liters"), P("of that was soda, on " + days(w.soda.days) + ". That's " + Math.round(w.soda.ml / w.totals.ml * 100) + "% of everything you drank. Can you go lower next time?")]); });
      if (w.bestMonth) add(["#4c1d95", "#14b8a6", "#fde047"], function () { return [pat("rays"), E("🏆"), P("Your best month"), T(date(w.bestMonth.month + "-15", { month: "long" })), P("You hit a goal on " + w.bestMonth.hits + " of " + days(w.bestMonth.days) + ".")].concat(confetti(46)); });
      add(["#5b21b6", "#db2777", "#22d3ee"], function () {
        var c = function (b, x) { return h("div", {}, [h("b", { text: b }), x]); };
        return [pat("polka"), T(name + " in one look"), h("div", { class: "grid" }, [c(w.protein.hits + " of " + w.days, "days with enough protein"), c(w.water.hits + " of " + w.water.days, "days with enough water"), c(w.kcal.hits + " of " + w.days, "days within your calories"), c(w.favs[0] ? w.favs[0].emoji + " " + w.favs[0].name : "–", "your number one")]),
          P("Calories are estimates, measured against today's goals.", "foot"), h("div", { class: "chips" }, [h("button", { text: "Play again", onclick: function () { show(0); } }), h("button", { class: "on", text: "Done", onclick: close })])].concat(confetti(46));
      }, true);
      return S;
    }
    function low(f) { var n = f.name; return /^[A-Z][a-z]/.test(n) && !/^(Subway|Bonchon|Big Mac|Double Big Mac|Ferrero|Khao|Thai|Sushiro)/.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n; }

    // Puts a new scene on top; it opens as a circle from where the last tap was, then the old one goes.
    var tap = { x: "50%", y: "60%" }, LAYER = /^(pat|bx|rain|sea|swim|bub|conf)\b/;
    function paint(c, kids) {
      kids = kids.filter(Boolean); var n = 0, cls = function (k) { return k.getAttribute("class") || ""; };
      var flow = kids.filter(function (k) { return !LAYER.test(cls(k)); }), olds = [].slice.call(body.children);
      flow.forEach(function (k) { k.style.setProperty("--i", n++); });
      var sc = h("div", { class: "scene in", style: "--a:" + c[0] + ";--b:" + c[1] + ";--c:" + c[2] + ";--x:" + tap.x + ";--y:" + tap.y }, [h("div", { class: "blob b1" }), h("div", { class: "blob b2" })].concat(kids.filter(function (k) { return LAYER.test(cls(k)); }), [h("div", { class: "sl" + (flow.some(function (k) { return /slam/.test(cls(k)); }) ? " quake" : "") }, flow)]));
      body.appendChild(sc);
      // On a short screen, shrink the picture first, then leave out the smallest rows.
      var sl = sc.lastChild, full = function () { return sl.scrollHeight > sl.clientHeight + 1; };
      if (full()) sl.classList.add("tight");
      while (full() && sl.querySelectorAll("li").length > 1) { var li = sl.querySelectorAll("li"); li[li.length - 1].remove(); }
      setTimeout(function () { olds.forEach(function (o) { o.remove(); }); }, still ? 0 : 780);
    }
    // ---- moving through it ----
    function show(i) {
      at = Math.max(0, Math.min(slides.length - 1, i)); var s = slides[at];
      paint(s.c, s.make());
      if (bars.children.length !== slides.length) { bars.textContent = ""; slides.forEach(function () { bars.appendChild(h("span", {}, [h("i")])); }); }
      [].forEach.call(bars.querySelectorAll("i"), function (b, k) { b.style.transform = "scaleX(" + (k < at ? 1 : 0) + ")"; });
      spent = 0; t0 = performance.now(); cancelAnimationFrame(raf); tick();
    }
    function tick() {
      if (!alive) return; var now = performance.now(), s = slides[at];
      if (!paused && !document.hidden) spent += Math.min(100, now - t0); t0 = now;
      var k = s.hold || still ? 1 : Math.min(1, spent / LONG);
      bars.children[at].firstChild.style.transform = "scaleX(" + k + ")";
      if (k >= 1) { if (!s.hold && !still) next(); return; }
      raf = requestAnimationFrame(tick);
    }
    function next() { if (at < slides.length - 1) show(at + 1); }
    function pause(on) { paused = on; [].forEach.call(stage.querySelectorAll("*"), function (e) { e.classList.toggle("paused", on); }); }
    var down = null, hold = 0;
    root.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; down = { x: e.clientX, y: e.clientY, t: Date.now() }; clearTimeout(hold); hold = setTimeout(function () { if (down) pause(true); }, 220); });
    root.addEventListener("pointerup", function (e) {
      clearTimeout(hold); if (!down) return; var d = down, dy = e.clientY - d.y, dx = e.clientX - d.x; down = null; if (paused) pause(false);
      if (dy > 90 && dy > Math.abs(dx)) return close();
      if (!slides.length || Date.now() - d.t > 350) return;
      if (Math.abs(dx) > 45) return show(at + (dx < 0 ? 1 : -1));
      var r = stage.getBoundingClientRect(); tap = { x: (e.clientX - r.left).toFixed(0) + "px", y: (e.clientY - r.top).toFixed(0) + "px" }; if (e.clientX < r.left + r.width * .33) show(at - 1); else next();
    });
    root.addEventListener("pointercancel", function () { clearTimeout(hold); down = null; if (paused) pause(false); });
    function onKey(e) { if (e.key === "Escape") close(); else if (slides.length && e.key === "ArrowRight") next(); else if (slides.length && e.key === "ArrowLeft") show(at - 1); }
    addEventListener("keydown", onKey);

    function message(kids) { cancelAnimationFrame(raf); slides = []; bars.textContent = ""; paint(["#5b21b6", "#db2777", "#f59e0b"], [pat("rays")].concat(kids)); }
    function load(p, again) {
      var me = again ? ask : ++ask;
      if (!again) message([orbit("🎁", ["🍚", "🍣", "🍜", "🍗", "🥚", "☕"]), T(p ? "Unwrapping your " + nameOf(p) : "Unwrapping it"), h("p", { id: "fw-wait", text: "Reading your log in Notion. The first time takes a little longer." }), h("button", { class: "go", text: "Cancel", onclick: close })]);
      app.api("GET", "/api/wrapped" + (p ? "?period=" + p : "")).then(function (j) {
        if (!alive || me !== ask) return;
        if (j._status !== 200) return message([T("Couldn't open it"), P(j.error === "notion failed" ? "Notion didn't answer. Try again in a moment." : j.error === "no notion" ? "Notion isn't connected to Fuel yet." : app.errText(j)), h("button", { class: "go", text: "Try again", onclick: function () { load(p); } })]);
        if (j.partial) { var el = document.getElementById("fw-wait"); if (el) el.textContent = "Read " + j.done + " of " + j.total + " days so far."; return load(p, true); }
        if (!j.days) return message([E("🍽️"), T("Nothing to wrap yet"), P("Log a few days of food and come back."), j.months && j.months.length ? h("button", { class: "go", text: "See " + nameOf(j.months[0]), onclick: function () { load(j.months[0]); } }) : null]);
        slides = story(j); show(0);
      }, function () { if (alive && me === ask) message([T("You're offline"), P("Connect to the internet and try again."), h("button", { class: "go", text: "Try again", onclick: function () { load(p); } })]); });
    }
    load("");
  };
})();
