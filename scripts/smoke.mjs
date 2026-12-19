// Browser checks: opens every mock screen at iPhone size in headless Edge and checks that it loads, has no script
// errors and does not scroll sideways, then tries the main controls. Needs Node 22+ and Edge or Chrome.
//   node scripts/smoke.mjs [folder for screenshots]
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from './serve.mjs';

const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const exe = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
if (!exe) { console.log('No Edge or Chrome found; set BROWSER. Skipped.'); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await serve(0), base = `http://127.0.0.1:${server.address().port}/mockups/`;
const port = 9300 + Math.floor(Math.random() * 400), prof = mkdtempSync(join(tmpdir(), 'fc-'));
const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
let failed = 0;
const quit = () => { proc.kill(); server.close(); setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch { /* still locked */ } process.exit(failed ? 1 : 0); }, 400); };
setTimeout(() => { console.error('FAIL gave up after 4 minutes'); failed++; quit(); }, 240000).unref();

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
const shot = async (name, full) => { if (shots) { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, ...(full ? { clip: { x: 0, y: 0, width: 393, height: Math.min(2400, await js('document.documentElement.scrollHeight')), scale: 1 } } : {}) }); writeFileSync(join(shots, `${name}.png`), Buffer.from(r.data, 'base64')); } };
const say = (ok, name, note = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${note ? `: ${note}` : ''}`); };

async function open(name, query, hash, { w = 393, h = 759, dark = false, ready = 'window.__ready === true', full = true, test } = {}) {
  errors = []; await size(w, h, dark); await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: `${base}app.html?${query}${hash}` });
  const ok = await until(ready), over = await js('document.documentElement.scrollWidth - innerWidth');
  let note = [!ok && 'not ready', over > 0 && `${over}px too wide`, ...errors].filter(Boolean).join('; ');
  if (ok && test) { const t = await js(`(async()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],nap=ms=>new Promise(r=>setTimeout(r,ms)),text=()=>$('main').innerText;${test}})()`).catch((e) => e.message); if (t !== true) note += ` check: ${t}`; }
  await shot(name, full); say(!note, name, note);
}

const S = 'data=mixed';
await open('home-a', S, '#/home-a', { test: 'return $$("a.card").length===4 || "cards "+$$("a.card").length' });
await open('home-b', S, '#/home-b', { test: 'return $$(".dots a").length===70 || $$(".dots a").length' });
await open('home-c', S, '#/home-c', { test: '$$("[data-date]:not([disabled])")[4].click(); return $("h2").textContent.includes("22") || $("h2").textContent' });
await open('tides-list', S, '#/tides?act=horseneck&place=bodega-inner', { test: 'const n=$$("a.card").length; const s=$("#limit"); s.value=-2; s.oninput(); const few=$$("a.card").length; s.value=0; s.oninput(); return (n>0 && few<n) || n+" then "+few' });
await open('tides-cal', S, '#/tides?act=horseneck&place=lawsons&view=cal&month=2027-05', { test: 'const n=$$(".cal .likely, .cal .maybe").length; return n>5 || n' });
await open('tides-september', S, '#/tides?act=horseneck&place=bodega-inner&month=2027-09');
await open('day-crab', S, '#/day?act=crab-shore&place=ocean-beach&date=2026-12-21', { test: 'const v=$(".chart svg"),b=v.getBoundingClientRect(); v.dispatchEvent(new PointerEvent("pointerdown",{clientX:b.left+b.width/2,clientY:b.top+20,bubbles:true})); return /ft/.test($(".read").textContent) || $(".read").textContent' });
for (const [n, a] of [['ocean-beach', 'day?act=crab-shore&place=ocean-beach'], ['muir', 'day?act=crab-shore&place=muir'], ['bodega', 'boat?place=sea-bodega']]) await open(`waves-${n}`, 'data=real', `#/${a}&date=2026-12-19`, { test: 'const w=$("#waves"); if(!w||!/Offshore/.test(w.innerText)||w.querySelectorAll(".notes li").length<2) return "waves card: "+(w&&w.innerText.slice(0,80)); const v=w.querySelector("svg"),b=v.getBoundingClientRect(); v.dispatchEvent(new PointerEvent("pointerdown",{clientX:b.left+b.width/2,clientY:b.top+20,bubbles:true})); return /offshore \\d+ ft/.test(w.querySelector(".read").textContent) || w.querySelector(".read").textContent' });
await open('day-clams', S, '#/day?act=horseneck&place=bodega-inner&date=2026-12-22');
await open('day-far', S, '#/day?act=horseneck&place=lawsons&date=2027-05-21', { test: 'return $(".verdict").classList.contains("unknown") || $(".verdict").className' });
await open('boat-storm', 'data=real', '#/boat?place=sea-bodega&date=2026-12-19', { test: 'return $(".verdict").classList.contains("no") || $(".verdict").className' });
await open('boat-bodega', S, '#/boat?place=sea-bodega&date=2026-12-22');
await open('boat-tomales', S, '#/boat?place=tomales-bay&date=2026-12-22', { test: 'return /Crossing the mouth/.test(text()) || "no mouth"' });
await open('boat-limits', 'data=calm', '#/boat?place=sea-bodega&date=2026-12-19', { test: 'if(!$(".verdict").classList.contains("good")) return "calm not good"; $("#limits").open=true; $$("[data-k]").forEach(i=>i.value=0); $("#save").click(); await nap(400); const no=$(".verdict").classList.contains("no"); $("#reset").click(); await nap(400); return (no && $(".verdict").classList.contains("good")) || "limits had no effect"' });
await open('places', S, '#/places');
await open('loading', `${S}&state=loading`, '#/home-a', { ready: '!!document.querySelector("[role=status]")', full: false });
await open('offline', `${S}&state=offline`, '#/day?act=horseneck&place=bodega-inner', { test: 'return ($(".verdict").classList.contains("unknown") && /missing/.test(text())) || $(".verdict").className' });
await open('offline-home', `${S}&state=offline`, '#/home-a', { test: 'return !$(".chip.good") || "good shown offline"' });
await open('old', `${S}&state=old`, '#/boat?place=sea-bodega', { test: 'return ($(".verdict").className.match(/unknown|no/) && /old/.test(text())) ? true : $(".verdict").className' });
await open('day-dark', S, '#/day?act=horseneck&place=bodega-inner&date=2026-12-22', { dark: true });
for (const [n, h] of [['home-a', '#/home-a'], ['home-b', '#/home-b'], ['day', '#/day?act=crab-shore&place=ocean-beach'], ['boat', '#/boat?place=tomales-bay'], ['tides', '#/tides?view=cal']]) await open(`small-${n}`, S, h, { w: 375, h: 647, full: false });
await open('fast-switching', S, '#/home-a', { full: false, test: 'location.hash="#/home-b"; await nap(5); location.hash="#/places"; await nap(1500); return $("h1").textContent==="Places" || $("h1").textContent' });
if (process.env.LIVE !== '0') {
  await open('live-day', 'data=live', '#/day?act=crab-shore&place=ocean-beach', { ready: 'window.__ready === true && !document.querySelector(".skeleton")', test: 'return !/missing/.test(text()) || text().match(/[^\\n]*could not be loaded[^\\n]*/)[0]' });
  await open('live-home', 'data=live', '#/home-a', { test: 'return !/missing/.test(text()) || text().match(/[^\\n]*could not be loaded[^\\n]*/)[0]' });
  await open('add', 'data=live', '#/add', { ready: '!!window.__pick', test: 'await window.__pick(38.31,-123.03); $("#name").value="Test spot"; $("#name").oninput(); $("#acts input").click(); $("#acts").onchange(); if($("#save").disabled) return "save stays off"; $("#save").click(); await nap(6000); const r=$("h1").textContent; localStorage.clear(); return r==="Test spot" || r' });
}
errors = []; await size(1440, 900); await send('Page.navigate', { url: `${base}review.html` }); await sleep(4000);
say(await js('document.querySelectorAll("iframe").length===3 && document.documentElement.scrollWidth<=innerWidth') && !errors.length, 'review page', errors.join('; ')); await shot('review');
console.log(failed ? `${failed} failed` : 'All browser checks passed'); quit();
