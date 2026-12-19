// Browser checks: opens every mock screen at iPhone size in headless Edge and checks that it loads, has no script
// errors and does not scroll sideways, then tries the main controls. Needs Node 22+ and Edge or Chrome.
//   node scripts/smoke.mjs [folder for screenshots] [--only=regex] [--no-live]
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from './serve.mjs';

const args = process.argv.slice(2), shots = args.find((a) => !a.startsWith('--')), only = args.find((a) => a.startsWith('--only='))?.slice(7) || process.env.ONLY;
if (shots) mkdirSync(shots, { recursive: true });
const exe = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
if (!exe) { console.log('No Edge or Chrome found; set BROWSER. Skipped.'); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await serve(0), base = `http://127.0.0.1:${server.address().port}/mockups/`;
const port = 9300 + Math.floor(Math.random() * 400), prof = mkdtempSync(join(tmpdir(), 'fc-'));
const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
let failed = 0;
const quit = () => { proc.kill(); server.close(); setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch { /* still locked */ } process.exit(failed ? 1 : 0); }, 400); };
setTimeout(() => { console.error('FAIL gave up after 9 minutes'); failed++; quit(); }, 540000).unref();

let tab;
for (let i = 0; i < 60 && !tab; i++) { await sleep(250); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch { /* starting */ } }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let id = 0, errors = []; const wait = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (wait.has(d.id)) { wait.get(d.id)(d.result || {}); wait.delete(d.id); } if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.description || a.value).join(' ')); };
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const until = async (expr, ms = 25000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await js(expr).catch(() => false)) return true; return false; };
await send('Page.enable'); await send('Runtime.enable');
const size = (w, h, dark) => Promise.all([send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }), send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] })]);
const shot = async (name, full) => { if (shots) { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, ...(full ? { clip: { x: 0, y: 0, width: 393, height: Math.min(3000, await js('document.documentElement.scrollHeight')), scale: 1 } } : {}) }); writeFileSync(join(shots, `${name}.png`), Buffer.from(r.data, 'base64')); } };
const say = (ok, name, note = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${note ? `: ${note}` : ''}`); };

async function open(name, query, hash, { file = 'app.html', w = 393, h = 759, dark = false, ready = 'window.__ready === true', full = true, wait: ms = 25000, test } = {}) {
  errors = []; await size(w, h, dark); await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: `${base}${file}?${query}${hash}` });
  const ok = await until(ready, ms), over = await js('document.documentElement.scrollWidth - innerWidth');
  let note = [!ok && 'not ready', over > 0 && `${over}px too wide`, ...errors].filter(Boolean).join('; ');
  if (ok && test) { const t = await js(`(async()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],nap=ms=>new Promise(r=>setTimeout(r,ms)),text=()=>$('main').innerText;${test}})()`).catch((e) => e.message); if (t !== true) note += ` check: ${t}`; if (!note && errors.length) note = `during the check: ${errors.join('; ')}`; }
  await shot(name, full); say(!note, name, note);
}

const ONLY = only ? new RegExp(only) : null;
const CRAB = 'trip=crab-shore,ocean-beach,2026-12-19,2026-12-25', S = `data=mixed&${CRAB}`, CLAM = 'data=mixed&trip=horseneck,bodega-inner,2026-12-19,2026-12-25';
const check = (name, query, hash, opt) => (ONLY && !ONLY.test(name) ? null : open(name, query, hash, opt));
const PEN = 'const pen=(t,el,x,y)=>el.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,bubbles:true,pointerId:1})),mid=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};HTMLElement.prototype.setPointerCapture=()=>{};';

// home and the circle
await check('home', S, '#/home', { test: 'return ($$(".var").length===3 && /Warnings/.test(text()) && /Seasons/.test(text()) && !!$(".answer")) || "parts missing"' });
await check('home-drag', S, '#/home', { full: false, test: PEN + 'const v=$(".v-where"),a=mid(v),h=mid($("#hub")); pen("pointerdown",v,...a); pen("pointermove",v,a[0]+20,a[1]); pen("pointermove",v,...h); if(!$("#wheel.hot #hub.hot")) return "center not hot"; pen("pointerup",v,...h); await nap(1500); return location.hash==="#/eval-where" || location.hash' });
await check('kraken', S, '#/home', { full: false, test: PEN + 'const arm=()=>$("[data-arm=\\"3\\"] path").getAttribute("d"), a0=arm(); await nap(300); if(arm()===a0) return "does not move"; const v=$(".v-where"),a=mid(v),h=mid($("#hub")); pen("pointerdown",v,...a); pen("pointermove",v,a[0]+20,a[1]); pen("pointermove",v,a[0]+(h[0]-a[0])*.6,h[1]+30); await nap(300); for (const x of ["link[rel=apple-touch-icon]","link[rel=manifest]","link[rel=icon]"]) if(!(await fetch($(x).href)).ok) return x; return true' });
// the Kraken's tricks: [name, what to tap, ms until the picture, what must be there]
for (const [name, tap, ms, want] of [['eel', 'pole', 3000, '.k-eel'], ['eel-off', 'pole', 5800, '.k-eel'], ['throw', 'pole', 7000, '.k-water'], ['splash', 'pole', 7450, '[data-face=wet] .k-water'], ['chug', 'bottle', 1500, '[data-face=open] .k-booze'], ['smash', 'bottle', 3000, '.k-shard'], ['burp', 'bottle', 4500, '.k-bubble'], ['refill', 'bottle', 6150, '[clip-path]']])
  await check(`kraken-${name}`, S, '#/home', { full: false, test: `const svg=$(".kraken"), bad=[]; $("[data-item=${tap}] .k-tap").dispatchEvent(new MouseEvent("click",{bubbles:true})); const end=performance.now()+${ms}; while(performance.now()<end){ await nap(50); if(document.documentElement.scrollWidth>innerWidth) bad.push("wide"); if(/NaN|undefined/.test(svg.innerHTML)) bad.push("NaN"); } return bad.length ? bad[0] : (svg.parentElement.querySelector(".kraken ${want}, .kraken${want.split(' ')[0].startsWith('[data-face') ? want : ':not(*)'}") ? true : "no ${want.replace(/"/g, '')}")` });
await check('kraken-strain', S, '#/home', { full: false, test: PEN + 'const v=$(".v-when"),a=mid(v); pen("pointerdown",v,...a); pen("pointermove",v,a[0]+20,a[1]); pen("pointermove",v,a[0]+20,a[1]+110); await nap(300); return $(".kraken").dataset.face==="strain" || $(".kraken").dataset.face' });
await check('home-center', S, '#/home', { full: false, test: '$("#hub").click(); await nap(200); return ($("#dlg").open && $$("#dlg a.card").length===3) || "no choice"' });
await check('home-storm', 'data=real&trip=crab-shore,ocean-beach,2026-12-19,2026-12-20', '#/home', { test: 'return (!$(".answer .g-good.chip") && $$(".warn-item").length>0) || "storm looks good"' });
await check('home-boat', 'data=mixed&trip=boat,tomales-bay,2026-12-19,2026-12-25', '#/home', { test: 'return /Bay mouth/.test($(".answer").innerText) || "no mouth warning"' });
await check('home-unfit', 'data=mixed&trip=horseneck,ocean-beach,2026-12-19,2026-12-25', '#/home', { test: 'return /not listed/.test(text()) || "no note"' });
await check('home-thumb', S, '#/home', { full: false, test: 'const mid=e=>{const r=$(e).getBoundingClientRect();return r.top+r.height/2}; const lv=[mid("#hub"),mid(".v-where .face"),mid(".v-when .face")]; if(Math.max(...lv)-Math.min(...lv)>2) return "not level "+lv; if(!$(".daypic")||!$(".daypic").clientHeight) return "no picture"; const t=$("nav.tabs").getBoundingClientRect().top, b=$("#tip").getBoundingClientRect().bottom, o=$(".over").getBoundingClientRect(), w=$("#wheel").getBoundingClientRect().top; return (b<=t && t-b<90 && o.bottom<=w && scrollY===0) || [b,t,o.bottom,w].join()' });
await check('home-thumb-small', S, '#/home', { w: 375, h: 600, full: false, test: 'const mid=e=>{const r=$(e).getBoundingClientRect();return r.top+r.height/2}; const lv=[mid("#hub"),mid(".v-where .face"),mid(".v-when .face")]; if(Math.max(...lv)-Math.min(...lv)>2) return "not level "+lv; const t=$("nav.tabs").getBoundingClientRect().top, b=$("#tip").getBoundingClientRect().bottom; return (b<=t && t-b<90) || [b,t].join()' });
await check('home-thumb-safari', 'trip=crab-shore,ocean-beach,2026-12-19,2026-12-25&data=mixed', '#/home', { h: 660, full: false, test: 'const t=$("nav.tabs").getBoundingClientRect().top, b=$("#tip").getBoundingClientRect().bottom; return (b<=t && !!$(".daypic").clientHeight) || [b,t].join()' });
await check('sky', S, '#/home', { full: false, test: '$(".moonbtn").click(); await nap(100); if(!$("#dlg2").open||!/Nautical/.test($("#dlg2").innerText)) return "moon"; return $$("#dlg2 .phases span").length===4 || "phases"' });
await check('sky-sunrise', S, '#/home', { full: false, dark: true, test: '$(".daypic .tap").dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true})); await nap(100); return ($("#dlg2").open && location.hash==="#/home") || location.hash' });
await check('no-am-pm', S, '#/day?date=2026-12-22', { test: 'return !/\\d ?[ap]m\\b/i.test([...$$("main section")].map(x=>x.innerText).join()) || text().match(/.{20}\\d ?[ap]m\\b/i)[0]' });
await check('one-line', S, '#/eval-where', { w: 375, full: false, test: 'const d=$$("details.rank")[0]; d.open=true; await nap(50); const o=d.querySelector(".one"), k=d.querySelector(".sky"); return (o.scrollWidth<=o.clientWidth && o.clientHeight<32 && k.scrollWidth<=k.clientWidth) || [o.scrollWidth,o.clientWidth,o.clientHeight,k.scrollWidth].join()' });
await check('front-page', 'data=mixed', '', { file: '../index.html', test: 'localStorage.clear(); return /Baker/.test($(".v-where").innerText) || $(".v-where").innerText' });
await check('prefs', S, '#/prefs', { test: 'return !!$("#gps") || "no location"' });
await check('docs', S, '#/docs', { test: 'return /Version \\d+\\.\\d+\\.\\d+/.test(text()) || "no version"' });
await check('jump', S, '#/eval-where', { full: false, test: 'const b=$("#jump"); if(b.hidden) return "hidden"; b.click(); await nap(1200); const end=innerHeight+scrollY>document.documentElement.scrollHeight-170; return (end && /Top/.test(b.textContent)) || scrollY+" "+b.textContent' });
// select
await check('what', S, '#/what', { test: '$("[data-set=horseneck]").click(); await nap(1500); return ($("h1").textContent==="Fishing Conditions" && /Clams/.test($(".v-what").innerText)) || $(".v-what").innerText' });
await check('sheet-crab', S, '#/sheet?act=crab-shore', { test: 'return /BEFORE they break/.test(text()) || "no explanation"' });
await check('where-map', S, '#/where', { test: 'const n=$$(".m-dot").length; if(n!==18) return "dots "+n; $("[data-z]").click(); $$(".m-dot")[2].dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})); await nap(100); return /Dillon|Doran|Point/.test($("#pcard").innerText) || $("#pcard").innerText.slice(0,40)' });
await check('where-list', S, '#/where?view=list', { test: 'if($$(".county").length<4) return "counties "+$$(".county").length; $("[data-open=stinson]").click(); await nap(50); $("[data-set=stinson]").click(); await nap(1500); return /Stinson/.test($(".v-where").innerText) || $(".v-where").innerText' });
await check('when', S, '#/when', { test: PEN + 'const n0=$$(".month").length; $(".months").scrollTop=9999; await nap(300); if($$(".month").length<=n0) return "months do not continue"; $(".months").scrollTop=0; await nap(50); $("[data-len=\'1\']").click(); $("[data-g=\'1\']").click(); if(!/2 days/.test($("#range").innerText)) return $("#range").innerText; const c=d=>$("[data-date=\'2026-12-"+d+"\']"); c(22).scrollIntoView({block:"center"}); pen("pointerdown",c(22),...mid(c(22))); await nap(450); pen("pointermove",c(22),...mid(c(24))); pen("pointerup",c(24),...mid(c(24))); if(!/22.*24/.test($("#range").innerText)) return "swipe: "+$("#range").innerText; $("#use").click(); await nap(1500); return /22.*24/.test($(".v-when").innerText) || $(".v-when").innerText' });
await check('when-length', S, '#/when?how=len', { test: '$("[data-len=\'14\']").click(); $("[data-date=\'2026-12-27\']").click(); return /27.*Jan 9/.test($("#range").innerText) || $("#range").innerText' });
// evaluate
await check('where-ranked', S, '#/eval-where', { test: 'const c=$$("details.rank"); if(c.length!==18) return "places "+c.length; const last=c.slice(-2).map(x=>x.innerText).join(); if(!/Not allowed/.test(last)) return "closed place is not last"; c[0].open=true; await nap(50); return /before breaking/i.test(c[0].innerText) || "no details"' });
// the other high tide of the day: the details, the link and the day page follow the switch
const FLIP = 'const b=box.querySelector(".tsw [aria-pressed=false]"); if(!b) return "no switch"; const was=box.innerText, at=b.dataset.tide; b.click(); await nap(100); if(box.innerText===was) return "nothing changed"; if(box.querySelector(".tsw [aria-pressed=true]").dataset.tide!==at) return "not pressed"; ';
await check('tide-switch', S, '#/eval-where?day=2026-12-22', { full: false, test: `const c=$("details.rank"); c.open=true; await nap(50); const box=c; ${FLIP} c.scrollIntoView(); scrollBy(0,-90); return c.querySelector("[data-full]").href.includes("tide="+at) || "link"` });
await check('tide-switch-dialog', S, '#/eval-when', { full: false, test: `$("[data-date='2026-12-22']").dispatchEvent(new MouseEvent("click",{bubbles:true})); await nap(300); if(!$("#dlg")||!$("#dlg").open) { const b=$("[data-date='2026-12-22']"), r=b.getBoundingClientRect(); for(const t of ["pointerdown","pointerup"]) b.dispatchEvent(new PointerEvent(t,{clientX:r.left+9,clientY:r.top+9,bubbles:true,pointerId:1})); await nap(300); } const box=$("#dlg"); if(!box||!box.open) return "no dialog"; ${FLIP} return true` });
await check('tide-switch-day', S, '#/day?date=2026-12-22', { full: false, test: 'const was=$(".verdict").innerText, at=$(".tsw [aria-pressed=false]").dataset.tide; $(".tsw [aria-pressed=false]").click(); await nap(1500); if($(".verdict").innerText===was) return "same answer"; return $(".tsw [aria-pressed=true]").dataset.tide===at || "not pressed"' });
// from an answer to the tide chart and back to exactly the same view
const READY = 'const ready=async()=>{await nap(150); for(let i=0;i<60&&!window.__ready;i++) await nap(100); await nap(200)}; ';
await check('tides-from', S, '#/eval-where', { full: false, test: `${READY} const c=$$("details.rank")[2]; c.open=true; await nap(50); c.querySelector(".totides").click(); await ready(); if(!/Back to Best Where/.test($(".backbar")?.innerText)) return "no way back"; if(!$(".chart .use")) return "hours not shown"; return $("header.top").getBoundingClientRect().bottom<200 || "header too tall"` });
await check('tides-back', S, '#/eval-where', { full: false, test: `${READY} $("[data-day='2026-12-22']").click(); await nap(300); const c=$$("details.rank")[2], id=c.dataset.id; c.open=true; await nap(50); c.querySelector(".tsw [aria-pressed=false]").click(); await nap(50); const at=c.querySelector(".tsw [aria-pressed=true]").dataset.tide; scrollTo(0,400); await nap(50); const y=scrollY; c.querySelector(".totides").click(); await ready(); $("[data-go='1']").click(); await ready(); $("[data-stay]").click(); await ready(); $(".backbar").click(); await ready(); if(!location.hash.startsWith("#/eval-where")) return location.hash; const o=$$("details.rank[open]"); if(o.length!==1||o[0].dataset.id!==id) return "not open"; if($("[data-day='2026-12-22']").getAttribute("aria-pressed")!=="true") return "day lost"; if(o[0].querySelector(".tsw [aria-pressed=true]").dataset.tide!==at) return "tide lost"; return Math.abs(scrollY-y)<3 || "scroll "+y+" "+scrollY` });
await check('tides-back-dialog', S, '#/eval-where?view=grid', { full: false, test: `${READY} $$("[data-cell]")[20].click(); await nap(100); const title=$("#dlg h2").innerText; $("#dlg .totides").click(); await ready(); if(document.querySelector("dialog[open]")) return "dialog still open"; history.back(); await ready(); return ($("#dlg").open && $("#dlg h2").innerText===title && !!$(".evgrid")) || "dialog not back"` });
await check('tides-back-when', S, '#/eval-when?view=list', { full: false, test: `${READY} $$("[data-more]")[3].click(); await nap(100); const title=$("#dlg h2").innerText; $("#dlg .totides").click(); await ready(); if(!/Best When/.test($(".backbar")?.innerText)) return "no way back"; $(".backbar").click(); await ready(); return ($("#dlg").open && $("#dlg h2").innerText===title && $("[data-seg=list]").getAttribute("aria-pressed")==="true") || "not the same"` });
await check('tides-back-day', S, '#/day?date=2026-12-22', { full: false, test: `${READY} $(".totides").click(); await ready(); $(".backbar").click(); await ready(); return /day\\?date=2026-12-22/.test(location.hash) || location.hash` });
await check('tides-alone', S, '#/tides', { full: false, test: 'return !$(".backbar") || "way back to nowhere"' });
await check('where-one-day', S, '#/eval-where?day=2026-12-23');
await check('where-grid', S, '#/eval-where?view=grid', { test: 'const n=$$("[data-cell]").length; if(n!==18*7) return n; $$("[data-cell]")[20].click(); await nap(100); return $("#dlg").open || "no dialog"' });
await check('where-grid-flat', S, '#/eval-where?view=grid');
await check('where-dots', S, '#/eval-where?view=map', { test: 'const n=$$(".m-dot").length; if(n!==18) return n; $$(".m-dot")[5].dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})); await nap(100); return !!$("#picked details.rank") || "nothing picked"' });
await check('where-real', 'data=real&trip=crab-shore,ocean-beach,2026-12-19,2026-12-25', '#/eval-where');
await check('where-boat', 'data=mixed&trip=boat,sea-bodega,2026-12-19,2026-12-25', '#/eval-where');
await check('when-month', S, '#/eval-when', { test: PEN + 'const c=d=>$("[data-date=\'2026-12-"+d+"\']"); c(23).click(); await nap(80); if(!$("#dlg").open) return "no details"; $("#dlg").close(); pen("pointerdown",c(22),...mid(c(22))); await nap(450); pen("pointermove",c(22),...mid(c(25))); pen("pointerup",c(25),...mid(c(25))); if($$(".insel").length!==4) return "marked "+$$(".insel").length; return !!$("#yes") || "no select button"' });
await check('when-week', S, '#/eval-when?view=week');
await check('when-day', S, '#/eval-when?view=day&date=2026-12-22', { test: '$("#one").click(); await nap(1500); return /Dec 22/.test($(".v-when").innerText) || $(".v-when").innerText' });
await check('when-list', S, '#/eval-when?view=list', { test: 'const n=$$(".lrow").length; $("#far").click(); return ($$(".lrow").length>n && /tide/i.test($$(".lrow").at(-1).innerText)) || n' });
await check('what-best', CLAM, '#/eval-what');
await check('what-best-crab', S, '#/eval-what');
// days
await check('day-crab', S, '#/day?date=2026-12-22', { test: 'const h=$$("h2").map(x=>x.textContent); if(h.indexOf("Surf and waves")>h.indexOf("Tide")) return "tide above surf"; const v=$(".waves svg"),b=v.getBoundingClientRect(); v.dispatchEvent(new PointerEvent("pointerdown",{clientX:b.left+b.width/2,clientY:b.top+20,bubbles:true})); return /offshore/.test($(".waves .read").textContent) || $(".waves .read").textContent' });
await check('day-storm', 'data=real&trip=crab-shore,ocean-beach,2026-12-19,2026-12-19', '#/day', { test: 'const a=$(".warn-item a"); return ($(".verdict").classList.contains("g-no") && /^https/.test(a.href)) || $(".verdict").className' });
await check('day-clams', CLAM, '#/day?date=2026-12-22');
await check('day-far', CLAM, '#/day?act=horseneck&place=lawsons&date=2027-05-21', { test: 'return ($(".verdict").classList.contains("g-tide") && /starts about/.test(text())) || $(".verdict").innerText' });
await check('boat-storm', 'data=real', '#/boat?place=sea-bodega&date=2026-12-19', { test: 'return ($(".verdict").classList.contains("no") && !/Rules and health/.test(text())) || $(".verdict").className' });
await check('boat-tomales', S, '#/boat?place=tomales-bay&date=2026-12-22', { test: 'return /Crossing the mouth/.test(text()) || "no mouth"' });
await check('boat-limits', `data=calm&${CRAB}`, '#/boat?place=sea-bodega&date=2026-12-19', { test: 'if(!$(".verdict").classList.contains("good")) return "calm not good"; $("#limits").open=true; $$("[data-k]").forEach(i=>i.value=0); $("#save").click(); await nap(500); const no=$(".verdict").classList.contains("no"); $("#reset").click(); await nap(500); return (no && $(".verdict").classList.contains("good")) || "limits had no effect"' });
// tabs
await check('highlights', S, '#/highlights', { test: 'return $$(".hl").length>=6 || $$(".hl").length' });
await check('highlights-storm', 'data=real&trip=crab-shore,ocean-beach,2026-12-19,2026-12-25', '#/highlights', { test: 'return $$(".warn-item").length>0 || "no warnings"' });
await check('tides', S, '#/tides', { test: 'return ($$("tr.mine").length===8) || $$("tr.mine").length' });
await check('lowtide', CLAM, '#/lowtide', { test: 'const n=$$("a.card").length; const s=$("#limit"); s.value=-2; s.oninput(); await nap(200); const few=$$("a.card").length; s.value=0; s.oninput(); return (n>0 && few<n) || n+" then "+few' });
await check('lowtide-cal', CLAM, '#/lowtide?act=horseneck&place=lawsons&view=cal&month=2027-05', { test: 'const n=$$(".cal .likely, .cal .maybe").length; return n>5 || n' });
await check('sea', S, '#/sea', { test: 'const n=$$(".heat tr").length; $("[data-seg=wind]").click(); return ($$(".heat tr").length===24) || n+" then "+$$(".heat tr").length' });
await check('rules', S, '#/rules');
// trouble
await check('loading', `${S}&state=loading`, '#/home', { ready: '!!document.querySelector("[role=status]")', full: false });
for (const x of ['home', 'eval-where', 'eval-when', 'highlights', 'sea', 'tides', 'day']) await check(`offline-${x}`, `${S}&state=offline`, `#/${x}`, { test: 'return (!$(".chip.g-good:not(.fixed *)") || location.hash==="#/home") && /missing|could not/i.test(text()) || "good shown or no note"' });
await check('old', `${S}&state=old`, '#/eval-where', { test: 'return (!$(".rank .chip.g-good, .rank .chip.g-ok") && /old/i.test(text())) || "old data used"' });
// other sizes
for (const x of ['home', 'eval-where', 'day']) await check(`dark-${x}`, S, `#/${x}`, { dark: true });
for (const x of ['home', 'what', 'where', 'when', 'eval-what', 'eval-where', 'eval-where?view=grid', 'eval-when', 'eval-when?view=week', 'highlights', 'tides', 'sea', 'rules']) await check(`small-${x.replace(/\W+/g, '-')}`, S, `#/${x}`, { w: 320, h: 568, full: false });
await check('fast-switching', S, '#/highlights', { full: false, test: 'location.hash="#/eval-where"; await nap(5); location.hash="#/rules"; await nap(2000); return $("h1").textContent==="Rules" || $("h1").textContent' });
if (process.env.LIVE !== '0' && !args.includes('--no-live')) {
  const miss = 'return !/missing/.test(text()) || text().match(/[^\\n]*could not be loaded[^\\n]*/)[0]';
  await check('live-home', 'data=live', '#/home', { ready: 'window.__ready === true && !document.querySelector(".skeleton")', test: miss });
  const t0 = Date.now(); await check('live-eval-where', 'data=live', '#/eval-where', { wait: 90000, test: miss }); console.log(`     live comparison of all crab places: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await check('add', 'data=live', '#/add', { ready: '!!window.__pick', test: 'await window.__pick(38.31,-123.03); $("#name").value="Test spot"; $("#name").oninput(); $("#acts input").click(); $("#acts").onchange(); if($("#save").disabled) return "save stays off"; $("#save").click(); await nap(1500); const r=$("#pcard h2").textContent; localStorage.clear(); return r==="Test spot" || r' });
}
errors = []; await size(1440, 900); await send('Page.navigate', { url: `${base}review.html` }); await sleep(4000);
say(await js('document.querySelectorAll("iframe").length>=3 && document.documentElement.scrollWidth<=innerWidth') && !errors.length, 'review page', errors.join('; ')); await shot('review');
console.log(failed ? `${failed} failed` : 'All browser checks passed'); quit();
