// Kept (saving), the second part of Mint. Loaded the first time it is opened.
// Sprout (investing) was removed from the app in 9.1: its tab and page are gone. Its code below still runs, into a box that is never shown, so that Kept's sums stay as they were.
// They came from the separate Sprout app, so they keep their own styles: each part sits in a shadow root, apart from Fuel's.
// Records are in Redis through /api/save, with a copy on this device.
window.FuelKept=function(ctx){"use strict";
const {api,errText,toast,scroller}=ctx,FOOD=()=>ctx.budget();
const CSS_=String.raw`:host{--ink:#f4f3ff;--soft:#b4b2d0;--dim:#9794b8;--line:rgba(255,255,255,.09);--cardb:rgba(255,255,255,.055);--gold:#fbbf24;--pink:#f472b6;--green:#34d399;--field:#0000004d;display:block;width:100%;color:var(--ink);color-scheme:dark;font:400 14.500px/1.42 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,"Noto Sans Thai",sans-serif}
*{box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}[hidden]{display:none!important}
input,select{-webkit-user-select:text;user-select:text}
.w{display:grid;gap:14px;align-items:start}
@media (orientation:landscape) and (min-width:660px) and (min-height:480px){.w{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.w>.top{grid-column:1/-1}#grow{grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}}
h1,h2,.big{font-weight:700;line-height:1.15;letter-spacing:-.02em;margin:0}h1{font-size:26px}h2{font-size:17px}p{margin:.3em 0}
.top{display:flex;align-items:center;gap:11px}.top>i{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-size:25px;font-style:normal;background:linear-gradient(145deg,#ffffff2e,#ffffff0d);border:1px solid var(--line)}.top small{display:block;color:var(--soft);font-size:13px}.top em{margin-left:auto;font-style:normal;font-size:13px;font-weight:650;color:var(--soft);border:1px solid var(--line);background:var(--cardb);border-radius:99px;padding:5px 11px}
.l,.r{display:grid;gap:10px}
.stage{display:grid;grid-template-columns:minmax(0,54fr) minmax(0,46fr);gap:12px;align-items:center}
.big{font-size:clamp(30px,9vw,40px);font-variant-numeric:tabular-nums}
.pig{display:block;overflow:visible;width:100%;height:auto;margin:0}
.pb{position:relative;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;display:block;width:100%;border:0;background:none;padding:0;border-radius:14px}
.say{display:grid;place-items:center;width:100%;max-width:100%;min-height:48px;margin:0 0 4px;padding:11px 18px;border:1.5px solid #ffc2d1;border-radius:24px;background:linear-gradient(180deg,#fff,#fff0f4);color:#3b1230;font-size:15px;font-weight:650;line-height:1.35;position:relative;z-index:2;box-shadow:0 10px 26px #0007,inset 0 -3px 0 #ffdbe4}.say::after{content:"";position:absolute;left:61%;bottom:-10px;width:18px;height:18px;background:#fff0f4;border-right:1.5px solid #ffc2d1;border-bottom:1.5px solid #ffc2d1;border-radius:0 0 6px 0;transform:rotate(45deg) skew(8deg,8deg);box-shadow:3px 3px 0 #ffdbe4}
#first{display:none!important}#more[hidden]{display:none}
.shell{transition:opacity .5s}.in{visibility:hidden;transition:visibility 0s .55s}.hs{transition:opacity .5s}.open .shell{opacity:0}.open .hs{opacity:.3}.open .in{visibility:visible;transition-delay:0s}.glad{visibility:hidden}.yum .glad,.pet .glad{visibility:visible}.yum .eye,.pet .eye{visibility:hidden}.hrt{position:absolute;pointer-events:none;opacity:0}
.pd,.head,.ear,.tail,.eye,.l1,.l2{transform-box:fill-box}.pd{transform-origin:50% 100%}.head{transform-origin:50% 85%}.ear{transform-origin:40% 100%}.tail{transform-origin:100% 80%}.eye{transform-origin:50% 50%}
@media(prefers-reduced-motion:no-preference){
.fall{animation:f .8s var(--d) both}@keyframes f{0%{transform:translate(var(--x),var(--y));opacity:0}12%{opacity:1}50%{transform:translate(var(--x),var(--s));animation-timing-function:cubic-bezier(.4,0,.9,.6)}100%{transform:none}}
.hrt{animation:hr 1.2s ease-out both}@keyframes hr{0%{opacity:0;transform:scale(.4)}20%{opacity:1;transform:scale(1.1)}100%{opacity:0;transform:translate(var(--r),-90px)}}.pet .head{animation:pt .7s ease-in-out infinite alternate}@keyframes pt{from{transform:rotate(-3deg)}to{transform:rotate(3deg) scale(1.03,.97)}}
.eye{animation:bl 5s infinite}@keyframes bl{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}
.dance .pd{animation:dn .6s ease-in-out infinite}@keyframes dn{0%,50%,100%{transform:none}25%{transform:translateY(-9px) rotate(-4deg)}75%{transform:translateY(-9px) rotate(4deg)}}
.dance .head{animation:hd .6s ease-in-out infinite}@keyframes hd{25%{transform:rotate(5deg)}75%{transform:rotate(-5deg)}}
.dance .ear{animation:er .3s ease-in-out infinite alternate}@keyframes er{to{transform:rotate(-12deg)}}
.dance .tail{animation:tl .2s ease-in-out infinite alternate}@keyframes tl{from{transform:rotate(-10deg)}to{transform:rotate(14deg)}}
.dance .l1{animation:lg .6s ease-in-out infinite}.dance .l2{animation:lg .6s -.3s ease-in-out infinite}@keyframes lg{25%{transform:translateY(-10px)}60%{transform:none}}}
.sum p{margin:2px 0 0;color:var(--soft);font-size:13.500px}
.sum{text-align:center}.facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:9px}.facts div{background:var(--cardb);border:1px solid var(--line);border-radius:14px;padding:7px 4px}.facts b{display:block;font-weight:700;font-size:15.500px}.facts span{display:block;font-size:13px;line-height:1.2;color:var(--soft)}
/* The pig. The sticky box is 40% of the full height, so it lets go when the pig has shrunk to 40%. Landscape: it always stays. */
.pw{position:relative;z-index:1;width:min(84%,330px);aspect-ratio:360/330;margin:calc(-1*min(13%,50px)) auto 0}.ps{position:sticky;top:var(--y0,110px);height:40%}.ps .pb{position:absolute;inset:0 0 auto;transform:scale(var(--z,1));transform-origin:50% 0}
@media (orientation:landscape) and (min-width:660px) and (min-height:480px){.l{position:sticky;top:8px}.pw{width:min(96%,46vh)}.ps{position:static;height:100%}}
.card{background:var(--cardb);border:1px solid var(--line);border-radius:22px;padding:16px;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}
.kick{font-size:13px;font-weight:700;margin:0 0 7px;color:#fcd34d}.inv .kick{color:#6ee7b7}
label,.lb{display:block;font-weight:600;font-size:13px;color:var(--soft);margin:10px 0 4px}
input,select{width:100%;min-height:44px;font:600 16px/1.3 inherit;font-family:inherit;color:var(--ink);background:var(--field);border:1px solid #ffffff24;border-radius:12px;padding:8px 12px}select option{color:#111}input::placeholder{color:#8d8fb3}input[type=date]{color-scheme:dark}
#amt{font-weight:700;font-size:21px}
input[type=range]{padding:0;border:0;background:none;accent-color:var(--gold);min-height:36px;touch-action:pan-y}
:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
button{font:600 14.500px/1.3 inherit;font-family:inherit;color:var(--ink);cursor:pointer;touch-action:manipulation}
.b{min-height:46px;padding:8px 18px;border-radius:14px;border:0;font-weight:750;color:#2a1a02;background:linear-gradient(135deg,#fde68a,#fbbf24 50%,#f9a8d4);box-shadow:0 6px 18px #0005;transition:transform .12s}.inv .b{color:#04261a;background:linear-gradient(135deg,#bbf7d0,#34d399 50%,#67e8f9)}.b:active{transform:scale(.98)}.inv .b[disabled],.b[disabled]{background:#ffffff1a;color:var(--dim);box-shadow:none;cursor:default}
.b.w1{width:100%;margin-top:10px;font-size:16px}.q{min-height:44px;border:0;background:none;color:var(--soft);text-decoration:underline;text-underline-offset:3px;padding:6px 4px}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chips button{min-height:40px;padding:6px 12px;border-radius:99px;border:1px solid var(--line);background:#ffffff12;color:var(--soft);font-size:14px}.chips [aria-pressed=true]{background:#ffffff33;color:#fff;border-color:#ffffff59}
.split,.meter{display:flex;height:10px;border-radius:9px;overflow:hidden;margin:8px 0 6px;background:#ffffff1c}.split i,.meter i{display:block;transition:width .2s}.meter i{border-radius:9px;background:linear-gradient(90deg,#fbbf24,#f472b6)}.inv .meter i{background:linear-gradient(90deg,#34d399,#22d3ee)}
.key{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.key b{display:block;font-weight:700;font-size:16px}.key span{font-size:13px;color:var(--soft)}.key span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:5px;background:var(--c);margin-right:5px}
.wait{background:linear-gradient(135deg,#fbbf2442,#f472b62e);border-color:#fbbf2466}.wait .act{margin-top:8px}
.note{font-size:13px;color:var(--dim)}label .note{color:var(--dim)}
.verdict{font-size:16px;font-weight:650;line-height:1.35;margin:0 0 10px}
.why{list-style:none;margin:0;padding:0;display:grid;gap:9px}.why b{display:block;font-weight:700}.why span{display:block;color:var(--soft);font-size:14px;line-height:1.4}
table{width:100%;border-collapse:collapse;font-size:13.500px;line-height:1.35;font-variant-numeric:tabular-nums}th{text-align:left;font-size:13px;font-weight:650;color:var(--dim);padding:0 6px 5px 0}td{padding:6px 6px 6px 0;border-top:1px solid var(--line);vertical-align:top}td:first-child{font-weight:650}.n td:not(:first-child),.n th:not(:first-child){text-align:right;padding-right:0;padding-left:6px}.t td:not(:first-child){color:var(--soft)}tr.ok td{color:#6ee7b7}tr.nx td{color:#fcd34d;font-weight:700}
.ck{display:flex;gap:10px;align-items:center;font-size:14.500px;color:var(--ink);min-height:44px;margin:4px 0 0;cursor:pointer}.ck input{width:24px;min-height:24px;height:24px;flex:none;accent-color:var(--green)}
.up{color:#6ee7b7!important}.dn{color:#fda4af!important}
.rows{list-style:none;margin:0;padding:0}.rows button{display:flex;gap:12px;width:100%;text-align:left;justify-content:space-between;align-items:center;min-height:46px;padding:6px 0;border:0;border-top:1px solid var(--line);background:none}.rows li:first-child button{border-top:0}.rows b{font-weight:700;white-space:nowrap}.rows small{display:block;color:var(--dim);font-size:13px;font-weight:400}
.m{display:grid;grid-template-columns:54px minmax(0,1fr) auto;gap:9px;align-items:center;margin-top:6px;font-size:13.500px}.m i{display:block;height:10px;border-radius:6px;background:linear-gradient(90deg,#fbbf24,#f472b6);min-width:4px}
summary{font-weight:700;font-size:15.500px;cursor:pointer;min-height:36px;display:flex;align-items:center;justify-content:space-between;list-style:none}summary::-webkit-details-marker{display:none}summary::after{content:"+";font-weight:400;font-size:22px;color:var(--soft)}details[open] summary::after{content:"–"}
.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px;align-items:end}.three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 8px;align-items:end}
dialog{border:1px solid #ffffff24;border-radius:22px;background:#191b38;color:var(--ink);width:min(440px,calc(100vw - 32px));max-height:86vh;overflow:auto;padding:18px;box-shadow:0 20px 60px #000a}dialog::backdrop{background:#05061699}
.act{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-top:12px}
#first{margin-top:10px}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition-duration:.01ms!important}}
`;
const KEPT=String.raw`<div class="w k"><div class="l"><button type="button" class="say" id="say"></button><div class="pw" id="pw"><div class="ps"><button type="button" class="pb" id="pigb" aria-label="The piggy bank. Tap to look inside, rub to pet"><svg class="pig" id="pig" viewBox="0 0 360 330" aria-hidden="true"></svg></button></div></div>
<div class="sum"><div class="big" id="tot">฿0</div><p id="goalline"></p><button type="button" class="b" id="first" hidden>Add money I already saved</button><button type="button" class="b" id="addm" aria-expanded="false" aria-controls="more">Add money</button><div class="facts" id="facts"></div></div></div>
<main class="r">
<div class="r" id="more" hidden>
<form class="card" id="f"><p class="kick">💵 Money came in</p>
<div class="two"><div><label for="amt" style="margin-top:0">How much?</label><input id="amt" inputmode="decimal" autocomplete="off" placeholder="0"></div><div><label for="bills" style="margin-top:0">Bills and loan first</label><input id="bills" inputmode="decimal" autocomplete="off" placeholder="0"></div></div>
<div class="lb" id="sl">Where from?</div><div class="chips" id="src" role="group" aria-labelledby="sl"></div>
<label for="pct" id="pl"></label><input type="range" id="pct" min="0" max="100" step="1">
<div class="split" aria-hidden="true"><i id="i1" style="background:var(--gold)"></i><i id="i2" style="background:var(--pink)"></i></div>
<div class="key"><div><span style="--c:var(--gold)">Save</span><b id="k1"></b></div><div><span style="--c:var(--pink)">Bills</span><b id="k2"></b></div><div><span style="--c:#ffffff40">To live on</span><b id="k3"></b></div></div>
<p class="note" id="days"></p><button class="b w1" id="add" disabled>Set it aside</button></form>
<section class="card" id="steps"></section>
<section class="card"><p class="kick">🧠 Why keeping money matters</p><ul class="why">
<li><b>🛟 A bad month stays small</b><span>A car repair or a sick week gets paid from here, not from a new loan with interest on top.</span></li>
<li><b>🥇 Keep first, spend after</b><span>If you wait until the end of the month, there is usually nothing left. Take it out on the day the money comes in.</span></li>
<li><b>👛 Out of the wallet</b><span>Cash you carry is the easiest money to spend. Put it in another account, or somewhere you have to walk to.</span></li>
<li><b>⛓️ Debt before investing</b><span>Paying a loan down saves you its interest for certain. An investment only might earn that much.</span></li></ul></section>
<section class="card"><p class="kick">🪙 Small change adds up</p><table class="n"><thead><tr><th>Keep a day</th><th>In 30 days</th><th>In a year</th></tr></thead><tbody id="small"></tbody></table><p class="note"><span id="bud"></span></p></section>
</div>
<section class="card" id="now"></section>
<div id="waits" class="r" hidden></div>
<section class="card" id="src2" hidden></section>
<section class="card" id="mon" hidden><p class="kick">📅 Kept each month</p><div id="months"></div></section>
<section class="card" id="his" hidden><p class="kick">🧾 History</p><ul class="rows" id="rows"></ul><button class="q" id="all" hidden>Show everything</button></section>
<details class="card" id="set"><summary>⚙️ Goal and saving rules</summary>
<div class="two"><div><label for="gn">Saving for</label><input id="gn" maxlength="40" placeholder="Emergency fund"></div><div><label for="ga">Goal in baht</label><input id="ga" inputmode="decimal" placeholder="No goal yet"></div></div>
<p class="note">How much of each kind of money to save, after bills. These are starting points. Change them to what you can really keep up.</p><div class="two" id="rates"></div>
<div class="act"><button class="b" id="had">Add money I already saved</button><button class="q" id="took">I had to take some out</button></div></details>
<p id="sync" role="status" style="font-size:15px"></p></main></div>`;
const SPROUT=String.raw`<div class="w inv"><div class="top"><i aria-hidden="true" id="li"></i><div><h2>Sprout</h2><small>Investing money you don't need soon</small></div><em id="lk"></em></div><div class="r" id="grow"></div></div>`;
const roots=[[ctx.kept,KEPT],[ctx.sprout,SPROUT],[document.body.appendChild(document.createElement("div")),'<dialog id="dlg"></dialog>']].map(([el,html])=>{const r=el.attachShadow({mode:"open"});r.innerHTML="<style>"+CSS_+"</style>"+html;return r});
roots[2].host.style.cssText="position:absolute;width:0;height:0";
const $=s=>{for(const r of roots){const x=r.querySelector(s);if(x)return x}return null},focused=()=>roots.map(r=>r.activeElement).find(Boolean);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(_){return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
const SRC={salary:["Salary",10],shift:["Shift pay",30],licence:["Licence fee",30],tutoring:["Tutoring",30],other:["Other",30]};
const num=v=>{const n=Number(String(v??"").replace(/[,฿\s]/g,""));return Number.isFinite(n)&&n>0?Math.min(Math.round(n*100)/100,1e8):0};
const baht=n=>(n<0?"-":"")+"฿"+Math.abs(n).toLocaleString("en-US",{maximumFractionDigits:2});
const today=()=>{const d=new Date;return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const day=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const nice=s=>s===today()?"Today":day(s).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:s.slice(0,4)===today().slice(0,4)?undefined:"numeric"});
// Records. e-<id>: {type:"in",date,source,amount,bills,save,moved} | {type:"start"|"out",date,amount,note}
// | {type:"grow",date,amount,note,now,sold}: money moved from the pig into something that can grow; now = what it is worth today, sold = it came back to the pig.
// settings: {goal,goalName,rates,nest,debtOk,grow}: nest = the safety money that opens the next stage and stays in the pig, grow = the stage is open.
let R=load("fuel-save",{}),dirty=load("fuel-save-wait",{}),ready=false,wrote=0,source="salary",touched=false,showAll=false,drop=0,busy={};
const S=()=>R.settings||{},rate=k=>{const v=S().rates?.[k];return Number.isFinite(v)?Math.min(100,Math.max(0,v)):SRC[k][1]};
const clean=d=>({type:["in","out","start","grow"].includes(d.type)?d.type:"in",date:/^\d{4}-\d\d-\d\d$/.test(d.date)?d.date:today(),source:SRC[d.source]?d.source:"other",amount:num(d.amount),bills:num(d.bills),save:num(d.save),moved:!!d.moved,note:String(d.note||"").slice(0,120),at:+d.at||0,now:num(d.now),sold:!!d.sold});
const list=()=>Object.entries(R).filter(([k])=>k!=="settings").map(([id,d])=>({id,...clean(d)})).sort((a,b)=>b.date.localeCompare(a.date)||b.at-a.at);
const val=e=>e.type==="in"?(e.moved?e.save:0):e.type==="start"?e.amount:e.type==="grow"&&e.sold?e.now-e.amount:-e.amount;
const NEST=()=>num(S().nest)||num(S().goal)||3e4;
// One record goes to the server at a time. What can't be sent waits on this device (`dirty`) and goes with the next visit.
async function push(id){if(!ready||busy[id])return;busy[id]=1;const stamp=dirty[id];
  try{const j=await api("POST","/api/save",{id,data:R[id]||null});if(j._status!==200)throw j;wrote++;if(dirty[id]===stamp)delete dirty[id];save("fuel-save-wait",dirty);status("")}
  catch(e){status((e&&e._status?errText(e)+". ":"")+"It is kept on this device and will sync next time you open Fuel.");delete busy[id];return}
  delete busy[id];if(dirty[id])push(id)}
function put(id,d){if(d)R[id]=d;else delete R[id];dirty[id]=Date.now()+Math.random();save("fuel-save",R);save("fuel-save-wait",dirty);push(id);draw()}
const status=t=>$("#sync").textContent=t;
const nid=()=>"e-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

// The bank: a pink pig, solid until it is fed. Then its body turns to glass, the coins drop in through the slot, and it closes again.
// The coins inside show how far the savings are toward the goal. While it is solid they are hidden, so the dance stays smooth.
function pig(frac,add){
  let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647,P=[];
  for(let row=0,y=274;y>126;row++,y-=9.4){const h=124*Math.sqrt(1-((y-192)/98)**2)-25,k=Math.max(2,Math.floor(h*2/25)+1),R=[];
    for(let i=0;i<k;i++)R.push([164-h+i*2*h/(k-1)+(rnd()-.5)*7,y-rnd()*3,(rnd()-.5)*22,Math.abs(i-(k-1)/2)+rnd()*2]);
    P.push(...R.sort((a,b)=>a[3]-b[3]))}
  const n=frac<=0?0:Math.max(1,Math.round(Math.min(1,frac)*P.length)),from=n-Math.min(n,6);
  const c=P.slice(0,n).map(([x,y,r],i)=>{x=x.toFixed(1);const v=y.toFixed(1);
    return`<g ${add&&i>=from?`class="fall" style="--x:${(106-x).toFixed(0)}px;--y:${(22-y).toFixed(0)}px;--s:${(102-y).toFixed(0)}px;--d:${.7+(i-from)*.2}s"`:""}><g transform="rotate(${r.toFixed(1)} ${x} ${v})"><ellipse cx="${x}" cy="${(y+4).toFixed(1)}" rx="20" ry="8" fill="#96600b"/><ellipse cx="${x}" cy="${v}" rx="20" ry="8" fill="url(#c)" stroke="#a86f10" stroke-width=".8"/><ellipse cx="${x}" cy="${v}" rx="13.5" ry="4.8" fill="none" stroke="#fff0b5" stroke-width="1.2"/></g></g>`}).join("");
  const body="M164 92C236 92 290 134 290 192C290 252 236 290 164 290C92 290 38 252 38 192C38 134 92 92 164 92Z";
  const leg=(x,f,k)=>`<g class="${k}"><path d="M${x} 232V296Q${x} 307 ${x+11} 307H${x+33}Q${x+44} 307 ${x+44} 296V232Z" fill="${f}"/><path d="M${x+3} 299Q${x+22} 292 ${x+41} 299Q${x+40} 307 ${x+33} 307H${x+11}Q${x+4} 307 ${x+3} 299Z" fill="#9c3b58"/></g>`;
  $("#pig").innerHTML=`<defs><linearGradient id="c"><stop stop-color="#ffe184"/><stop offset="1" stop-color="#dd9b1c"/></linearGradient><radialGradient id="g" cx=".36" cy=".2" r=".95"><stop stop-color="#ffe3e6" stop-opacity=".5"/><stop offset=".5" stop-color="#ffa3b5" stop-opacity=".2"/><stop offset="1" stop-color="#e8597c" stop-opacity=".62"/></radialGradient><radialGradient id="o" cx=".38" cy=".22" r=".9"><stop stop-color="#ffd6dc"/><stop offset=".45" stop-color="#ffa9ba"/><stop offset="1" stop-color="#d65878"/></radialGradient><radialGradient id="hd" cx=".4" cy=".25" r=".85"><stop stop-color="#ffdce1"/><stop offset=".5" stop-color="#ffb3c2"/><stop offset="1" stop-color="#e8708d"/></radialGradient><linearGradient id="sn" x2="0" y2="1"><stop stop-color="#ffc3cd"/><stop offset="1" stop-color="#ff93a9"/></linearGradient><linearGradient id="k" x2="0" y2="1"><stop stop-color="#ffc4cd"/><stop offset="1" stop-color="#e5718e"/></linearGradient><linearGradient id="k2" x2="0" y2="1"><stop stop-color="#d9617f"/><stop offset="1" stop-color="#b9446a"/></linearGradient><linearGradient id="h" x2="0" y2="1"><stop stop-color="#e2a673"/><stop offset="1" stop-color="#9c5f33"/></linearGradient></defs>
  <ellipse cx="178" cy="308" rx="146" ry="11" fill="#000" opacity=".4"/>
  <g class="pd">${leg(108,"url(#k2)","l1")}${leg(216,"url(#k2)","l2")}${leg(70,"url(#k)","l2")}${leg(178,"url(#k)","l1")}
  <g transform="translate(0 5)">
  <path class="tail" d="M42 176C14 178 8 150 25 145C40 141 44 163 27 163C12 163 6 148 10 136" fill="none" stroke="#ee7f99" stroke-width="10" stroke-linecap="round"/>
  <g class="in"><path d="${body}" fill="#ffb3c2" opacity=".2"/>${c}<path d="${body}" fill="url(#g)" stroke="#ffdfe3" stroke-opacity=".8" stroke-width="3"/></g>
  <path class="shell" d="${body}" fill="url(#o)"/>
  <path d="M62 166C70 140 88 122 106 114" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".75"/><circle cx="56" cy="190" r="6" fill="#fff" opacity=".6"/>
  <g transform="rotate(-22 112 117)"><ellipse cx="112" cy="117" rx="28" ry="7" fill="url(#k)" stroke="#c9546f" stroke-opacity=".5"/><rect x="92" y="113.5" width="40" height="7" rx="3.5" fill="#4a1023"/></g>
  <path class="hs" d="M236 100C296 100 330 140 330 190C330 238 292 272 232 274C174 274 134 240 134 190C134 138 176 100 236 100Z" fill="#b5405f38"/>
  <g class="head">
  <g class="ear"><path d="M160 142C136 126 126 98 138 82C164 74 200 86 214 112C204 134 182 146 160 142Z" fill="url(#k)"/><path d="M165 130C150 118 143 102 148 93C166 90 187 99 197 114C190 126 178 132 165 130Z" fill="#ef7d97"/></g>
  <g class="ear e2"><path d="M318 140C342 124 350 98 338 84C314 76 284 88 272 112C280 132 300 144 318 140Z" fill="url(#k)"/><path d="M313 129C328 117 334 103 329 95C312 92 294 101 286 114C292 125 302 131 313 129Z" fill="#ef7d97"/></g>
  <path class="hs" d="M244 92C304 92 340 132 340 184C340 236 302 266 242 266C182 266 142 236 142 184C142 132 184 92 244 92Z" fill="url(#hd)"/>
  <path d="M166 154C173 133 188 119 207 112" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".7"/>
  <ellipse cx="177" cy="217" rx="21" ry="13" fill="#ff5f86" opacity=".42"/><ellipse cx="316" cy="214" rx="14" ry="12" fill="#ff5f86" opacity=".42"/>
  <path d="M190 158Q198 150 209 151M283 150Q294 149 301 157" fill="none" stroke="#c9546f" stroke-width="4.5" stroke-linecap="round"/>
  <g class="eye"><ellipse cx="203" cy="187" rx="17" ry="20" fill="#33121d"/><ellipse cx="203" cy="197" rx="11" ry="7.5" fill="#8a4a3a"/><circle cx="210" cy="179" r="7" fill="#fff"/><circle cx="196" cy="193" r="3.4" fill="#fff"/><ellipse cx="289" cy="186" rx="15" ry="19.5" fill="#33121d"/><ellipse cx="289" cy="196" rx="9.5" ry="7" fill="#8a4a3a"/><circle cx="295" cy="178" r="6.4" fill="#fff"/><circle cx="283" cy="192" r="3" fill="#fff"/></g>
  <path class="glad" d="M186 193Q203 170 220 193M274 192Q289 170 304 192" fill="none" stroke="#33121d" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M240 234Q250 242 262 233Q262 249 251 249Q241 249 240 234Z" fill="#ff7f97" stroke="#a83a59" stroke-width="1.5"/><path d="M230 230Q240 241 250.500 232Q261 241 272 229" fill="none" stroke="#a83a59" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  <ellipse cx="250" cy="213" rx="26" ry="18" fill="#e97892"/><ellipse cx="250.500" cy="210.500" rx="25" ry="17" fill="url(#sn)"/><ellipse cx="242" cy="211" rx="4" ry="6" fill="#b04664"/><ellipse cx="260" cy="211" rx="3.700" ry="6" fill="#b04664"/><path d="M233 203Q238 197 247 196.500" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>
  </g></g></g>`;
}
// Petting: rub the pig and it closes its eyes, leans in and sends up hearts. A plain tap still looks inside.
let rub=0,px=0,py=0,sx=0,dir=0,turns=0,petAt=0,T4;
function heart(x,y){const h=document.createElement("i");h.className="hrt";h.style.cssText=`left:${x}px;top:${y}px;--r:${Math.round(Math.random()*50-25)}px`;h.innerHTML='<svg viewBox="0 0 24 22" width="26" height="24"><path d="M12 21C4 14 1 10 1 6.500C1 3 3.500 1 6.500 1C9 1 11 2.500 12 4.500C13 2.500 15 1 17.500 1C20.500 1 23 3 23 6.500C23 10 20 14 12 21Z" fill="#ff5f86" stroke="#fff" stroke-width="1.5"/></svg>';$("#pigb").append(h);setTimeout(()=>h.remove(),1200)}
function pet(e){
  const dx=e.clientX-px,d=Math.hypot(dx,e.clientY-py);if((e.pointerType==="mouse"&&!e.buttons)||d<3)return;if(Math.abs(dx)>2){const n=Math.sign(dx);if(dir&&n!==dir)turns++;dir=n}px=e.clientX;py=e.clientY;
  if(pc().contains("open"))return;
  rub+=d;if(rub<40||!turns||Date.now()-petAt<220)return;
  if(!pc().contains("pet"))say(["That feels so nice.","Hehe, that tickles!","More please. Right there.","You're my favourite human."][Math.floor(Math.random()*4)]);
  petAt=Date.now();clearTimeout(T3);pc().remove("dance","yum");pc().add("pet");const b=$("#pigb").getBoundingClientRect();heart(e.clientX-b.left-13,e.clientY-b.top-34);
  clearTimeout(T4);T4=setTimeout(()=>pc().remove("pet"),1300)}
let T1,T2,T3,lines=[],li=0;const pc=()=>$("#pig").classList;
const say=t=>$("#say").textContent=t;
function dance(k="",ms=2400){clearTimeout(T3);pc().remove("dance","yum");void $("#pig").getBoundingClientRect();pc().add("dance");if(k)pc().add(k);T3=setTimeout(()=>pc().remove("dance","yum"),ms)}
function open(ms,then){clearTimeout(T1);clearTimeout(T2);clearTimeout(T3);pc().remove("dance","yum");pc().add("open");T1=setTimeout(()=>{pc().remove("open");T2=setTimeout(then,600)},ms)}
function feed(n){say("Ooh, is that for me?");open(3600,()=>{say(`Yum, ${baht(n)}! Thank you. Is there more?`);dance("yum",3200)})}
function talk(){if(document.hidden||$("#dlg").open||!ctx.on()||pc().contains("open")||pc().contains("pet")||!lines.length)return;say(lines[li++%lines.length]);dance()}
setInterval(talk,11e3);
// Everything the numbers say, in words: where you stand, each source of money, and the next steps.
const fact=(e,t,d)=>`<li><b>${e} ${t}</b><span>${d}</span></li>`,days=n=>n+(n===1?" day":" days");
function info(E,T,G,g,IN,mi,ms,ma,un,ago){
  $("#bud").textContent=`Your daily budget is ฿${FOOD()}. A day that ends under it is money for the pig.`;
  const rd=n=>Math.round(n*100)/100,L=[],want=mi.reduce((t,e)=>t+Math.floor(Math.max(0,e.amount-e.bills)*rate(e.source)/100),0),wait=IN.filter(e=>!e.moved).reduce((t,e)=>t+e.save,0),cover=Math.floor(Math.max(0,T)/FOOD()),mon=new Date().toLocaleDateString("en-US",{month:"long"});
  if(wait)L.push(fact("⏳",`${baht(rd(wait))} not put away yet`,"It is still in your spending money, so it can still disappear. Move it today."));
  if(!ma)L.push(fact("👎",`Nothing came in for ${mon} yet`,"Add your salary, shift pay or tutoring money under Add money as soon as you get it, and the pig works out what to keep."));
  else if(ms>=want&&ms)L.push(fact("👍",`Kept ${Math.round(ms/ma*100)}% of ${mon}'s money`,`${baht(rd(ms))} of ${baht(rd(ma))}. Your own rules asked for ${baht(want)}, so you're ${ms>want?baht(rd(ms-want))+" ahead":"right on it"}.`));
  else L.push(fact("👎",`Kept ${Math.round(ms/ma*100)}% of ${mon}'s money`,`${baht(rd(ms))} of ${baht(rd(ma))}. Your own rules asked for ${baht(want)}. ${baht(rd(want-ms))} is missing.`));
  L.push(T>0?fact(cover>=90?"👍":cover>=30?"👌":"👎",`Lasts ${days(cover)} with no income`,`${baht(T)} at ฿${FOOD()} a day. Bills and your loan are not counted, so the real number is lower.`):fact("👎","No safety money yet","If something broke today, you would have to borrow. The first ฿1,000 already covers 4 days of food."));
  if(T>0&&ago>7)L.push(fact("👎",`Last fed ${days(ago)} ago`,"Even a small amount keeps the habit alive."));
  if(T>0)L.push(fact(un>=7?"👍":"👌",`Untouched for ${days(un)}`,un>=30?"A whole month without taking any out. That is what makes it savings.":"Every day you leave it alone, it stays savings and not spending money."));
  const got=IN.filter(e=>e.moved&&e.save),first=got.at(-1)?.date,span=first?(day(today())-day(first))/864e5:0,avg=got.reduce((t,e)=>t+e.save,0)/Math.max(1,span/30.44);
  if(T<G&&avg>0&&span>=14){const n=Math.ceil((G-T)/avg),d=new Date();d.setDate(1);d.setMonth(d.getMonth()+n);L.push(fact("🏁",`${baht(G)} by about ${d.toLocaleDateString("en-US",{month:"long",year:"numeric"})}`,`You keep about ${baht(Math.round(avg))} a month. Double that and it takes ${Math.ceil(n/2)===1?"1 month":Math.ceil(n/2)+" months"}, not ${n===1?"1":n}.`))}
  const v=wait?`${baht(rd(wait))} is waiting. Put it away before it gets spent.`:T<=0?"The pig is empty. Every baht from here is a first.":ma&&ms<want?`You're ${baht(rd(want-ms))} short of your own rule this month.`:cover<30?"A good start, but one bad month would still empty it.":"You're doing well. Keep feeding it.";
  $("#now").innerHTML=`<p class="kick">📊 Where you stand</p><p class="verdict">${v}</p><ul class="why">${L.join("")}</ul>`;
  const by=Object.keys(SRC).map(k=>{const x=mi.filter(e=>e.source===k);return[k,x.reduce((t,e)=>t+e.amount,0),x.reduce((t,e)=>t+val(e),0)]}).filter(x=>x[1]);
  $("#src2").hidden=!by.length;$("#src2").innerHTML=`<p class="kick">💼 ${mon} by source</p><table class="n"><thead><tr><th>From</th><th>Came in</th><th>Kept</th><th>Rate</th><th>Rule</th></tr></thead><tbody>${by.map(([k,x,y])=>`<tr><td>${SRC[k][0]}</td><td>${baht(rd(x))}</td><td>${baht(rd(y))}</td><td>${Math.round(y/x*100)}%</td><td>${rate(k)}%</td></tr>`).join("")}</tbody></table><p class="note">The rule applies to what is left after bills.</p>`;
  const N=NEST(),st=[...new Set([1e3,5e3,1e4,25e3,5e4,1e5,25e4,5e5,1e6,N,...(g?[g]:[])])].sort((a,b)=>a-b),nx=st.findIndex(x=>x>T),sh=nx<0?st.slice(-6):st.slice(Math.max(0,Math.min(nx-2,st.length-6)),Math.max(0,Math.min(nx-2,st.length-6))+6);
  $("#steps").innerHTML=`<p class="kick">🪜 Next steps for the pig</p><table class="n"><thead><tr><th>Mark</th><th>Lasts</th><th>To go</th></tr></thead><tbody>${sh.map(x=>`<tr class="${T>=x?"ok":x===st[nx]?"nx":""}"><td>${baht(x)}${x===g?" 🎯":""}</td><td>${days(Math.floor(x/FOOD()))}</td><td>${T>=x?"✓ Done":baht(rd(x-T))}</td></tr>`).join("")}</tbody></table><p class="note">"Lasts" is food and daily spending at ฿${FOOD()} a day.${g?" 🎯 is your goal.":""}</p>`;
  $("#small").innerHTML=[...new Set([20,50,100,FOOD()])].map(x=>`<tr><td>${baht(x)}</td><td>${baht(x*30)}</td><td>${baht(x*365)}</td></tr>`).join("");
}
function calc(){const a=num($("#amt").value),b=Math.min(num($("#bills").value),a),p=+$("#pct").value,s=Math.floor((a-b)*p/100);return{a,b,p,s,l:Math.round((a-b-s)*100)/100}}
function form(){
  if(!touched)$("#pct").value=rate(source);
  $("#src").innerHTML=Object.entries(SRC).map(([k,[n]])=>`<button type="button" id="s-${k}" data-k="${k}" aria-pressed="${k===source}">${n}</button>`).join("");math();
}
function math(){const{a,b,p,s,l}=calc();$("#pl").textContent=`Save ${p}%${b?" of what is left after bills":""}`;$("#i1").style.width=(a?s/a*100:0)+"%";$("#i2").style.width=(a?b/a*100:0)+"%";
  $("#k1").textContent=baht(s);$("#k2").textContent=baht(b);$("#k3").textContent=baht(l);
  $("#days").textContent=l>=FOOD()?`${baht(l)} left lasts ${days(Math.floor(l/FOOD()))} at your ฿${FOOD()} a day.`:"";
  $("#add").disabled=!a;$("#add").textContent=!a?"Enter an amount":s?`Set aside ${baht(s)}`:"Record it, save nothing"}
function draw(){
  const E=list(),T=Math.round(E.reduce((t,e)=>t+val(e),0)*100)/100,g=num(S().goal),st=[1e3,5e3,1e4,25e3,5e4,1e5,25e4,5e5,1e6,5e6,1e7,1e8].find(x=>x>T),G=g||st;
  pig(T/G,drop>0);
  const w=E.filter(e=>e.type==="in"&&!e.moved&&e.save>0).reduce((t,e)=>t+e.save,0),last=E.find(e=>e.type!=="grow"&&val(e)>0),ago=last?Math.round((day(today())-day(last.date))/864e5):0;
  lines=[w?`I can smell ${baht(w)}. Put it in my tummy!`:"",T<=0?"I'm so empty. Feed me my first coins?":"",ago>1?`You last fed me ${ago} days ago. My tummy is rumbling.`:"",g&&T<g?`Only ${baht(Math.round((g-T)*100)/100)} to go. Feed me!`:!g&&T>0?`Get me to ${baht(st)} and I'll dance all day.`:"",g&&T>=g?"I'm full! You did it. Set me a bigger goal?":"","Oink! Got any spare baht for me?","Feed me first, then spend the rest.","A small snack for me is a gift to future you."].filter(Boolean);
  if(drop>0)feed(drop);else if(!pc().contains("open")){li=1;say(lines[0])}drop=0;$("#tot").textContent=baht(T);
  $("#goalline").textContent=g?(T>=g?`Goal reached${S().goalName?": "+S().goalName:""}. ${baht(g)} kept.`:`${Math.floor(Math.max(0,T)/g*100)}% of ${baht(g)}${S().goalName?" for "+S().goalName:""}`):E.length?`Next mark: ${baht(st)}`:"Your piggy bank is empty. Add the first money that comes in.";
  const mo=today().slice(0,7),IN=E.filter(e=>e.type==="in"),mi=IN.filter(e=>e.date.startsWith(mo)),ms=mi.reduce((t,e)=>t+val(e),0),ma=mi.reduce((t,e)=>t+e.amount,0);
  const outs=E.filter(e=>e.type==="out"),pos=E.filter(e=>e.type!=="grow"&&val(e)>0),from=outs[0]?.date||pos.at(-1)?.date,un=from?Math.max(0,Math.round((day(today())-day(from))/864e5)):0;
  $("#facts").innerHTML=pos.length?`<div><b>${baht(ms)}</b><span>kept this month</span></div><div><b>${ma?Math.round(ms/ma*100):0}%</b><span>of income</span></div><div><b>${un} ${un===1?"day":"days"}</b><span>untouched</span></div>`:"";
  info(E,T,G,g,IN,mi,ms,ma,un,ago);
  $("#first").hidden=!!E.length;growCard(E,T);
  const W=IN.filter(e=>!e.moved&&e.save>0);$("#waits").hidden=!W.length;
  $("#waits").innerHTML=W.map(e=>`<section class="card wait"><h2>Put ${baht(e.save)} away now</h2><p style="color:var(--soft)">Move it to your savings account, or take it out as cash and keep it apart. The pig eats it when you have really done it.</p><div class="act"><button class="b" id="mv-${esc(e.id)}" data-m="${esc(e.id)}">I put it away</button><span class="note">${SRC[e.source][0]}, ${nice(e.date)}</span></div></section>`).join("");
  const by={};for(const e of E)if(e.type!=="start"&&e.type!=="grow"){const k=e.date.slice(0,7);by[k]=(by[k]||0)+val(e)}
  const M=Object.keys(by).sort().slice(-6),mx=Math.max(1,...M.map(k=>by[k]));$("#mon").hidden=!M.some(k=>by[k]);
  $("#months").innerHTML=M.map(k=>`<div class="m"><span>${day(k+"-01").toLocaleDateString("en-GB",{month:"short",year:"2-digit"})}</span><i style="width:${Math.max(0,by[k])/mx*100}%"></i><span>${baht(Math.round(by[k]*100)/100)}</span></div>`).join("");
  $("#his").hidden=!E.length;$("#all").hidden=showAll||E.length<=8;
  $("#rows").innerHTML=(showAll?E:E.slice(0,8)).map(e=>`<li><button id="r-${esc(e.id)}" data-e="${esc(e.id)}"><span>${e.type==="in"?SRC[e.source][0]+" "+baht(e.amount):e.type==="start"?"Already saved":e.type==="grow"?(e.sold?"Back from growing":"Moved to grow"):"Taken out"}<small>${nice(e.date)}${e.note?", "+esc(e.note):""}</small></span><b>${e.type==="grow"?(val(e)>0?"+":"")+baht(Math.round(val(e)*100)/100):e.type==="out"?baht(-e.amount):e.type==="start"?"+"+baht(e.amount):!e.save?"Not saved":e.moved?"+"+baht(e.save):baht(e.save)+" to put away"}</b></button></li>`).join("");
}
// The next stage. Locked until the pig holds the safety money and the debt is under control; then it stays open.
function plant(on){const L=on?["#3f9a55","#2f7d43"]:["#6f7f86","#5d6d75"],leaf=(x,y,a,c)=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0C6-20 28-26 44-14C34 4 16 10 0 0Z" fill="${c}"/>`;
  return`<svg viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="60" cy="123" rx="38" ry="5" fill="#0002"/><path d="M60 88C58 66 62 46 60 24" fill="none" stroke="${L[1]}" stroke-width="5" stroke-linecap="round"/>${leaf(60,74,-6,L[0])}<g transform="matrix(-1 0 0 1 120 0)">${leaf(60,60,-6,L[1])}</g>${leaf(60,42,-22,L[0])}<circle cx="60" cy="20" r="14" fill="${on?"#f3bd3c":"#8a97a1"}" stroke="${on?"#b97a12":"#5d6d75"}" stroke-width="2"/><circle cx="60" cy="20" r="8.5" fill="none" stroke="${on?"#fff0b5":"#dbe5de"}" stroke-width="2"/>
  <path d="M34 88H86L79 122H41Z" fill="${on?"#f0668a":"#59656e"}"/><rect x="30" y="82" width="60" height="11" rx="4" fill="${on?"#f58aa6":"#6d7a84"}"/>${on?"":'<path d="M72 92V84a11 11 0 0 1 22 0V92" fill="none" stroke="#d5daf0" stroke-width="6"/><rect x="65" y="91" width="36" height="29" rx="6" fill="#f3bd3c" stroke="#b97a12" stroke-width="2"/><circle cx="83" cy="103" r="4" fill="#5a3a06"/><path d="M83 104V112" stroke="#5a3a06" stroke-width="3.5" stroke-linecap="round"/>'}</svg>`}
const KNOW=()=>{const at=y=>{const q=(1+C.p/100)**(1/12)-1,n=y*12;return q?C.m*((1+q)**n-1)/q:C.m*n};return`
  <section class="card"><p class="kick">⏳ What time does</p><p class="verdict">${baht(C.m)} a month, growing ${C.p}% a year</p><table class="n"><thead><tr><th>After</th><th>You put in</th><th>Could be</th><th>Extra</th></tr></thead><tbody>${[1,5,10,20,30].map(y=>`<tr><td>${y} ${y===1?"year":"years"}</td><td>${baht(C.m*12*y)}</td><td>${baht(Math.round(at(y)))}</td><td class="up">+${baht(Math.round(at(y))-C.m*12*y)}</td></tr>`).join("")}</tbody></table><p class="note">An example, not a promise. The extra grows on the earlier extra, so most of it comes in the later years. Real investments go up and down.</p></section>
  <section class="card"><p class="kick">🗺️ Where money can grow</p><table class="t"><thead><tr><th>What</th><th>Can it fall?</th><th>Good to know</th></tr></thead><tbody>
  <tr><td>Fixed deposit</td><td>Almost never</td><td>You leave it for a set time. Low interest.</td></tr>
  <tr><td>Government bond</td><td>Little, if you hold it to the end</td><td>Locked for some years. Pays interest.</td></tr>
  <tr><td>Bond fund</td><td>A little</td><td>Many bonds in one. Easier to take out.</td></tr>
  <tr><td>Index fund</td><td>A lot in a bad year</td><td>Owns many companies at once. For money you can leave for 5 years or more.</td></tr>
  <tr><td>One stock</td><td>Yes, most of it</td><td>One company's bad news is your bad news.</td></tr>
  <tr><td>Gold</td><td>Yes</td><td>Pays no interest. You only gain if the price goes up.</td></tr></tbody></table><p class="note">General information, not advice about what to buy.</p></section>
  <section class="card"><p class="kick">⚠️ Know before you start</p><ul class="why">${fact("🧯","Safety money never goes in","If you need it in a bad year, you have to sell when the price is low.")}${fact("⛓️","Compare it with your loan","If the loan costs more a year than you expect to earn, paying the loan wins.")}${fact("🧾","Fees eat growth","1% a year sounds small, but you pay it every year on everything you have.")}${fact("🚩","\"Guaranteed\" high returns","A common sign of a scam. Check the seller with SEC Thailand first.")}${fact("🙅","Never borrow to invest","The debt stays even when the investment falls.")}</ul></section>`};
let C={m:1000,p:5,y:10};
function fv(v0){const q=(1+C.p/100)**(1/12)-1,n=C.y*12,put=v0+C.m*n,end=v0*(1+q)**n+(q?C.m*((1+q)**n-1)/q:C.m*n),mx=Math.max(put,end,1);
  $("#fv").innerHTML=`<table class="n"><tbody><tr><td>You put in</td><td>${baht(Math.round(put))}</td></tr><tr class="ok"><td>It could be</td><td>${baht(Math.round(end))}</td></tr><tr><td>Extra from growth</td><td>${baht(Math.round(end)-Math.round(put))}</td></tr></tbody></table>`}
function growCard(E,T){
  const o=$("#grow"),N=NEST(),left=Math.max(0,Math.round((N-T)*100)/100),f=focused()?.id;
  if(!S().grow){
    const ok=!left&&S().debtOk;
    const daysTo=Math.floor(N/FOOD());
    o.innerHTML=`<section class="card"><div class="stage" style="grid-template-columns:104px minmax(0,1fr)">${plant(ok)}<div><h2>${ok?"Ready to open":"Locked for now"}</h2><p style="color:var(--soft)">${ok?"You saved your safety money and your debt is under control. Now the extra can start to work.":"This page puts money you don't need soon to work, so it earns more money. It opens once a bad month can't hurt you."}</p></div></div>
    <div class="meter"><i style="width:${Math.max(0,Math.min(100,T/N*100))}%"></i></div><ul class="why">${fact(left?"🔴":"🟢",left?`${baht(left)} to go`:"Saved enough",`${baht(T)} of ${baht(N)}, which is ${days(daysTo)} at ฿${FOOD()} a day.`)}${fact(S().debtOk?"🟢":"🔴",S().debtOk?"Debt under control":"Debt still in the way","Tick this when your loan is paid off, or when you pay it every month without trouble.")}</ul>
    <label class="ck" for="debt"><input type="checkbox" id="debt" ${S().debtOk?"checked":""}><span>My debt is paid off or under control</span></label>
    ${ok?'<button class="b w1" id="unlock">Open Sprout</button>':`<label for="nest">Opens when I have kept, baht</label><input id="nest" inputmode="decimal" value="${N}"><p class="note">Change it to fit you. Three months of living costs is a common starting point.</p>`}</section>
    <section class="card"><p class="kick">🔓 What opens here</p><ul class="why">${fact("🪙","Move only the extra","Your safety money stays with the pig. Only what's above it can go to work.")}${fact("📈","See how it's doing","Write down each investment, what you put in and what it's worth today.")}${fact("🔁","Bring it back","Sell something, and the money goes back into the pig.")}</ul></section>${KNOW()}`;
  }else{
    const G=E.filter(e=>e.type==="grow"&&!e.sold),inn=G.reduce((t,e)=>t+e.amount,0),now=G.reduce((t,e)=>t+e.now,0),d=Math.round((now-inn)*100)/100,sp=Math.max(0,Math.round((T-N)*100)/100);
    o.innerHTML=`<section class="card"><p class="kick">🌱 Growing now</p><div class="stage" style="grid-template-columns:104px minmax(0,1fr)">${plant(true)}<div><div class="big">${baht(Math.round(now*100)/100)}</div>${G.length?`<p class="${d<0?"dn":"up"}" style="font-weight:600">${d<0?"Down":"Up"} ${baht(Math.abs(d))} (${(Math.abs(d)/inn*100).toFixed(1)}%)</p>`:"<p>Nothing is growing yet.</p>"}<p style="color:var(--soft)">${G.length?`${baht(inn)} put in, ${G.length} ${G.length===1?"place":"places"}`:"Move your first extra money below."}</p></div></div></section>
    <section class="card">${G.length?'<p class="kick">📈 Your investments</p>':""}<ul class="rows">${G.map(e=>`<li><button id="g-${esc(e.id)}" data-g="${esc(e.id)}"><span>${esc(e.note)}<small>${nice(e.date)}, ${baht(e.amount)} put in</small></span><b>${baht(e.now)}</b></button></li>`).join("")}</ul>
    <p>${sp?`The pig has <b>${baht(sp)}</b> above your ${baht(N)} safety money.`:`Refill the pig to ${baht(N)} first. ${baht(left)} to go.`}</p>
    <button class="b w1" id="mg" ${sp?"":"disabled"}>Move money to grow</button>${G.length?'<p class="note">Tap one to update what it is worth today.</p>':""}
    <label for="nest">Safety money that stays in the pig, baht</label><input id="nest" inputmode="decimal" value="${N}">
</section><section class="card"><p class="kick">🔮 What could it become?</p><div class="three"><div><label for="cm">Baht a month</label><input id="cm" inputmode="decimal" value="${C.m}"></div><div><label for="cp">% a year</label><input id="cp" inputmode="decimal" value="${C.p}"></div><div><label for="cy">Years</label><input id="cy" inputmode="numeric" value="${C.y}"></div></div>
    <div class="fv" id="fv"></div><p class="note">This is only a sum with the growth you typed, not a promise. Investments can also lose money.</p></section>${KNOW()}`;
    fv(now);
    for(const[k,i,mx]of[["m","cm",1e7],["p","cp",30],["y","cy",60]])$("#"+i).oninput=e=>{C[k]=Math.min(mx,num(e.target.value));fv(now)};
    $("#mg").onclick=()=>edit(nid(),{type:"grow"});
  }
  $("#lk").textContent=S().grow?"Open":"Locked";$("#li").textContent=S().grow?"🌱":"🔒";
  if($("#nest"))$("#nest").onchange=e=>put("settings",{...S(),nest:num(e.target.value)});
  if($("#debt"))$("#debt").onchange=e=>put("settings",{...S(),debtOk:e.target.checked});
  if($("#unlock"))$("#unlock").onclick=()=>{put("settings",{...S(),grow:true});say("We did it! Now let's make it grow.");dance("yum",3200);toast("Sprout is open.")};
  if(f&&o.querySelector("#"+CSS.escape(f)))$("#"+CSS.escape(f)).focus({preventScroll:true});
}
$("#grow").addEventListener("click",e=>{const id=e.target.closest("[data-g]")?.dataset.g;if(id)edit(id,R[id])});
function settings(){if(!$("#set").contains(focused())){$("#gn").value=S().goalName||"";$("#ga").value=num(S().goal)||"";
  $("#rates").innerHTML=Object.entries(SRC).map(([k,[n]])=>`<div><label for="rt-${k}">${n}, %</label><input id="rt-${k}" data-k="${k}" inputmode="numeric" value="${rate(k)}"></div>`).join("")}}
function edit(id,d){
  const n=!R[id],e=clean(d),dl=$("#dlg"),i=e.type==="in",T=list().reduce((t,x)=>t+val(x),0);
  dl.innerHTML=`<form id="ef"><h2>${i?"Edit this money":e.type==="start"?"Money already saved":e.type==="grow"?(n?"Move money to grow":"Growing money"):"Take money out"}</h2>${n&&e.type==="out"?`<p>The piggy bank holds ${baht(T)}, and this money was meant to stay. If you still need it, write down why.</p>`:""}${n&&e.type==="grow"?`<p>You can move up to ${baht(Math.max(0,Math.round((T-NEST())*100)/100))}. The other ${baht(NEST())} stays in the pig as your safety money.</p>`:""}
  <label for="ea">${i?"Came in":"Amount"}, baht</label><input id="ea" inputmode="decimal" autocomplete="off" value="${e.amount||""}">
  ${i?`<label for="es">Where from</label><select id="es">${Object.entries(SRC).map(([k,[x]])=>`<option value="${k}" ${k===e.source?"selected":""}>${x}</option>`).join("")}</select><div class="two"><div><label for="eb">Bills</label><input id="eb" inputmode="decimal" value="${e.bills||""}"></div><div><label for="ev">Saved</label><input id="ev" inputmode="decimal" value="${e.save||""}"></div></div><label for="em">Put away yet?</label><select id="em"><option value="1" ${e.moved?"selected":""}>Yes, it is put away</option><option value="" ${e.moved?"":"selected"}>Not yet</option></select>`:`${!n&&e.type==="grow"?`<label for="ew">Worth today, baht</label><input id="ew" inputmode="decimal" value="${e.now||""}"><label for="eo">Where is it now?</label><select id="eo"><option value="">Still growing</option><option value="1" ${e.sold?"selected":""}>Sold, the money is back in the pig</option></select>`:""}<label for="en">${e.type==="out"?"What for?":e.type==="grow"?"What did you put it in?":"Note"}</label><input id="en" maxlength="120" value="${esc(e.note)}">`}
  <label for="ed">Date</label><input id="ed" type="date" value="${e.date}" max="${today()}"><p id="ee" role="alert" style="color:#fda4af;font-weight:600"></p>
  <div class="act"><button class="b">${n?"Add":"Save"}</button><button type="button" class="q" id="ex">Cancel</button>${n?"":'<button type="button" class="q" id="del">Delete</button>'}</div></form>`;
  dl.showModal();$("#ex").onclick=()=>dl.close();
  if(!n)$("#del").onclick=()=>{const o=R[id];put(id,null);dl.close();toast("Deleted.",()=>put(id,o))};
  $("#ef").onsubmit=v=>{v.preventDefault();const a=num($("#ea").value),err=t=>$("#ee").textContent=t;if(!a)return err("Enter an amount.");
    const o={type:e.type,date:$("#ed").value||today(),amount:a,at:e.at||Date.now(),note:$("#en")?.value.trim()||e.note};
    if(i){o.source=$("#es").value;o.bills=num($("#eb").value);o.save=num($("#ev").value);o.moved=!!$("#em").value;if(o.bills+o.save>a)return err("Bills and savings add up to more than came in.")}
    if(o.type==="out"){const was=n?0:e.amount;if(a>T+was)return err(`The piggy bank holds only ${baht(T+was)}.`);if(!o.note)return err("Write what it is for.")}
    if(o.type==="grow"){const room=n?T-NEST():T-val(e);if(a>room+.001)return err(`You can move up to ${baht(Math.max(0,Math.round(room*100)/100))}.`);if(!o.note)return err("Write what you put it in.");o.now=n?a:num($("#ew").value);o.sold=!n&&!!$("#eo").value}
    drop=o.type==="start"&&n?a:0;dl.close();if(drop)scroller.scrollTo({top:0,behavior:"smooth"});put(id,o)}}
$("#src").onclick=e=>{const k=e.target.dataset.k;if(k){source=k;touched=false;form();$("#s-"+k).focus()}};
$("#amt").oninput=$("#bills").oninput=math;$("#pct").oninput=()=>{touched=true;math()};
$("#f").onsubmit=e=>{e.preventDefault();const{a,b,s}=calc();if(!a)return;const id=nid();put(id,{type:"in",date:today(),source,amount:a,bills:b,save:s,moved:false,note:"",at:Date.now()});$("#amt").value=$("#bills").value="";touched=false;form();focused()?.blur();toast(s?`${baht(s)} set aside. Now put it away.`:"Recorded.",()=>put(id,null));if(s)$("#waits").scrollIntoView({block:"center",behavior:"smooth"})};
$("#waits").onclick=e=>{const id=e.target.dataset.m;if(!id||!R[id])return;const o=R[id];drop=num(o.save);put(id,{...o,moved:true});toast(`${baht(num(o.save))} is in the piggy bank.`,()=>put(id,o));scroller.scrollTo({top:0,behavior:"smooth"})};
$("#rows").onclick=e=>{const id=e.target.closest("button")?.dataset.e;if(id)edit(id,R[id])};
$("#pigb").onpointerdown=e=>{rub=dir=turns=0;px=sx=e.clientX;py=e.clientY};$("#pigb").onpointerup=e=>{if(!turns&&e.clientX-sx>45)ctx.go("money",-1)};$("#pigb").onpointermove=pet;
// "Add money" opens what used to fill the page: the money-came-in form, the next steps, why keeping matters and the small-change table.
$("#addm").onclick=()=>{const m=$("#more"),on=m.hidden;m.hidden=!on;$("#addm").setAttribute("aria-expanded",String(on));$("#addm").textContent=on?"Done":"Add money";if(on){m.scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>{try{$("#amt").focus({preventScroll:true})}catch(e){}},350)}};
$("#pigb").onclick=()=>{if(rub>=40){rub=0;return}if(!pc().contains("open"))open(2600,()=>{say(lines[li++%lines.length]);dance()})};
$("#say").onclick=()=>{const w=$("#waits");if(!w.hidden)w.scrollIntoView({block:"center",behavior:"smooth"});else $("#amt").focus()};
$("#all").onclick=()=>{showAll=true;draw()};
$("#had").onclick=$("#first").onclick=()=>edit(nid(),{type:"start"});$("#took").onclick=()=>edit(nid(),{type:"out"});
$("#set").onchange=()=>{const rates={};$("#rates").querySelectorAll("input").forEach(x=>{const v=x.value.trim();rates[x.dataset.k]=v===""||!Number.isFinite(+v)?SRC[x.dataset.k][1]:Math.min(100,Math.max(0,Math.round(+v)));x.value=rates[x.dataset.k]});put("settings",{...S(),goalName:$("#gn").value.trim(),goal:num($("#ga").value),rates});form()};
// The pig moves up with the page until it nears the top, then stays there and shrinks before it slides away (portrait only).
const pw=$("#pw"),wide=matchMedia("(orientation:landscape) and (min-width:660px) and (min-height:480px)");
let lead=0;function shrink(){if(ctx.on())pw.style.setProperty("--z",wide.matches?1:1-.6*Math.min(1,Math.max(0,(scroller.scrollTop-lead)/(pw.offsetHeight*.6||1))))}
function place(){if(!ctx.on())return;const y=pw.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop,hold=Math.min(y,64);lead=y-hold;pw.style.setProperty("--y0",hold+"px");shrink()}
scroller.addEventListener("scroll",shrink,{passive:true});const po=new ResizeObserver(place);po.observe(scroller);po.observe($("#say"));po.observe(pw);
// Rubbing the pig or dragging the slider must not turn into a swipe between tabs.
for(const x of[$("#pigb"),$("#pct")])x.addEventListener("touchstart",e=>e.stopPropagation(),{passive:true});
form();settings();draw();
let loading=false;
async function sync(){
  if(loading)return;if(!ctx.hasKey())return status("Kept on this device until the app key is set in ⚙️.");
  loading=true;const seen=wrote;
  try{const j=await api("GET","/api/save");if(j._status!==200)throw j;
    // Something was saved while this list was on its way, so it may be old: ask again.
    if(seen!==wrote||Object.keys(busy).length){loading=false;setTimeout(sync,600);return}
    const N=j.records||{};for(const i in dirty){if(R[i])N[i]=R[i];else delete N[i]}
    const sorted=o=>JSON.stringify(Object.keys(o).sort().map(k=>[k,o[k]])),ch=sorted(N)!==sorted(R);R=N;save("fuel-save",R);ready=true;status("");Object.keys(dirty).forEach(push);
    if(ch){draw();settings();form()}
  }catch(e){status((e&&e._status?errText(e):"Could not reach your saved data")+". What you add is kept on this device.")}
  loading=false}
return{sync,place,refresh:()=>{draw();form()}};
};
