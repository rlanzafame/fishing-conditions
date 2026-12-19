// The mock app: one page, a screen per address after the #. Query switches for reviewing:
//   ?data=live|real|mixed|calm   ?state=loading|offline|old   ?home=a|b|c (which home design the Home tab opens)

import { openData } from '../data.js';
import { SAMPLES } from '../sample.js';
import { assessShore, assessBoat, boatReasons, bestLow, dayBounds, WORDS, TZ, worst } from '../verdict.js';
import { at } from '../nws.js';
import { moonPhasesAround } from '../moon.js';
import { addDaysToDateString as addDays, localDateString, fmtDuration } from '../time.js';
import { strip, tideChart, wireChart, wavesChart, wireWaves, clock } from './charts.js';
import { stepAt, officialSurf, waveInsights } from '../waves.js';
import { addPlace } from './addplace.js';

const q = new URLSearchParams(location.search);
const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(`fc.${k}`)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(`fc.${k}`, JSON.stringify(v)); } catch { /* private mode */ } } };

const GLYPH = { good: '✓', caution: '!', no: '✕', unknown: '?' };
const ICON = { horseneck: '🐚', mussels: '🦪', 'crab-shore': '🦀', boat: '🚤' };
const mark = (v) => `<span class="mark ${v}" role="img" aria-label="${WORDS[v]}">${GLYPH[v]}</span>`;
const chip = (v, word = WORDS[v]) => `<span class="chip ${v}"><i aria-hidden="true">${GLYPH[v]}</i>${esc(word)}</span>`;
const ft = (v) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)} ft`;
const dateFmt = (o) => { const f = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }); return (d) => f.format(new Date(`${d}T12:00:00Z`)); };
const dLong = dateFmt({ weekday: 'long', month: 'short', day: 'numeric' }), dShort = dateFmt({ weekday: 'short', month: 'short', day: 'numeric' }), dDow = dateFmt({ weekday: 'short' }), dMonth = dateFmt({ month: 'long', year: 'numeric' }), dNum = dateFmt({ day: 'numeric' });
const span = (a, b) => `${clock(a)} – ${clock(b)}`;
const compass = (d) => (d == null ? '' : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8]);

let D, today, turn = 0;
const places = () => D.builtIn.concat(store.get('places', []));
const placeOf = (id) => places().find((p) => p.id === id);
const actOf = (id) => D.activities.find((a) => a.id === id);
const limitOf = (a) => store.get('limits', {})[a.id] ?? a.tideMax;
const boat = () => { const o = store.get('boat', {}); const b = structuredClone(D.boat); for (const [k, v] of Object.entries(o)) b[k] = { ...b[k], ...v }; return b; };
const dayName = (d) => (d === today ? 'Today' : d === addDays(today, 1) ? 'Tomorrow' : dShort(d));
const link = (page, p = {}) => `#/${page}?${new URLSearchParams(p)}`;

/** One answer for a place, activity and date: { verdict, text, detail }. */
function judge(place, activity, date, data) {
  if (activity.boat) {
    const r = assessBoat({ place, boat: boat(), date, hilo: data.hilo, fx: data.fx, now: D.now });
    return { verdict: r.verdict, text: r.run ? span(...r.run) : '', r };
  }
  const r = assessShore({ place, activity, date, hilo: data.hilo, offset: data.offset, fx: data.fx, limit: limitOf(activity), now: D.now });
  return { verdict: r.verdict, text: r.low && r.low.chance !== 'no' ? span(r.low.start, r.low.end) : '', r };
}

// ---------------------------------------------------------------------------
// Frame
// ---------------------------------------------------------------------------

function frame(title, body, { tab = '', back = false } = {}) {
  const home = q.get('home') || 'a';
  app.innerHTML = `<header class="top">${D.sample ? `<p class="sample" style="margin:0">Sample: ${esc(SAMPLES[D.mode])}</p>` : ''}<div>${back ? '<button class="back" aria-label="Back">‹</button>' : ''}<h1>${esc(title)}</h1></div></header>
    <main>${body}</main>
    <nav class="tabs">${[['home', `home-${home}`, '⌂', 'Home'], ['tides', 'tides', '≋', 'Low tides'], ['boat', 'boat', '⛵', 'Boat'], ['add', 'places', '⚑', 'Places']].map(([k, r, i, t]) => `<a href="#/${r}" ${tab === k ? 'aria-current="page"' : ''}><b aria-hidden="true">${i}</b>${t}</a>`).join('')}</nav>`;
  const b = app.querySelector('.back');
  if (b) b.onclick = () => (history.length > 1 ? history.back() : (location.hash = `#/home-${home}`));
  return app.querySelector('main');
}

const skeleton = (n = 4) => `<p class="mute small" role="status">Getting tides and forecasts…</p>${'<div class="skeleton"></div>'.repeat(n)}`;

/** A plain note when something is missing or old. */
function problems(list) {
  const errs = new Map(), old = list.find((d) => d.stale);
  for (const d of list) for (const [what, why] of d.errors) errs.set(what, why);
  return (errs.size ? `<div class="card warn"><h3>Some information is missing</h3><p class="small">${esc([...errs.keys()].join(', '))} could not be loaded. Anything that depends on it says “Not known yet”.</p><button class="btn" data-retry>Try again</button></div>` : '')
    + (old ? `<div class="card warn"><h3>The forecast is old</h3><p class="small">It was last updated ${fmtDuration(D.now - old.updated)} ago, so it is not used. Check the official forecast before you go.</p><button class="btn" data-retry>Try again</button></div>` : '');
}
const wireRetry = (m) => m.querySelectorAll('[data-retry]').forEach((b) => { b.onclick = () => location.reload(); });

const loadAll = async (list) => new Map(await Promise.all(list.map(async (p) => [p.id, await D.load(p)])));

// ---------------------------------------------------------------------------
// Home designs
// ---------------------------------------------------------------------------

/** First date worth telling the user about: a Good day in the forecast, else the next likely tide beyond it. */
function nextFor(activity, all, days = 60) {
  let later = null, soon = null;
  for (let i = 0; i < days; i++) {
    const date = addDays(today, i);
    for (const p of places().filter((x) => x.activities.includes(activity.id))) {
      const d = all.get(p.id);
      if (!d || !d.hilo) continue;
      const j = judge(p, activity, date, d);
      if (j.r.run && j.r.run[1] < D.now) continue;
      if (j.r.low && j.r.low.end < D.now) continue;
      if (j.verdict === 'good') return { ...j, place: p, date };
      if (j.verdict === 'caution' && !soon) soon = { ...j, place: p, date };
      if (j.verdict === 'unknown' && !later && activity.tideMax != null && j.r.low && j.r.low.chance === 'likely') later = { ...j, place: p, date };
    }
    if (activity.tideMax == null && i > 8) break;
  }
  return soon || later;
}

async function homeA(p) {
  frame('What do you want to do?', skeleton(), { tab: 'home' });
  const all = await loadAll(places());
  if (p.turn !== turn) return; // the user moved on
  const cards = D.activities.map((a) => {
    const n = nextFor(a, all);
    const to = a.tideMax != null ? link('tides', { act: a.id }) : a.boat ? link('boat', n ? { place: n.place.id, date: n.date } : {}) : link('day', { act: a.id, ...(n ? { place: n.place.id, date: n.date } : { place: 'ocean-beach', date: today }) });
    const line = n ? `<p><b>${dayName(n.date)}</b>${n.text ? `, ${n.text}` : ''}</p><p class="small mute">${esc(n.place.name)}${n.verdict === 'unknown' ? '. The tide works; weather is not known yet.' : ''}</p>` : `<p class="mute">${[...all.values()].some((d) => d.errors.length) ? 'Could not check: some information is missing.' : a.tideMax == null ? 'No good day in the forecast.' : 'No suitable tide found.'}</p>`;
    return `<a class="card row" href="${to}"><span class="icon" aria-hidden="true">${ICON[a.id]}</span><span class="grow"><span class="row between"><h3>${esc(a.name)}</h3>${n ? chip(n.verdict) : chip(all.get('ocean-beach').fx.grid ? 'no' : 'unknown', all.get('ocean-beach').fx.grid ? 'Not soon' : undefined)}</span>${line}</span></a>`;
  }).join('');
  const m = frame('What do you want to do?', `${problems([...all.values()])}<p class="mute">The next day that could work for each trip.</p>${cards}`, { tab: 'home' });
  wireRetry(m);
}

async function homeB(p) {
  frame('Where are you going?', skeleton(), { tab: 'home' });
  const all = await loadAll(places());
  if (p.turn !== turn) return; // the user moved on
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const group = (title, list) => `<h2>${title}</h2>` + list.map((p) => p.activities.map((id) => {
    const a = actOf(id), d = all.get(p.id);
    return `<div class="card"><div class="row"><span class="icon" aria-hidden="true">${ICON[id]}</span><div class="grow"><h3>${esc(p.name)}</h3><p class="small mute" style="margin:0">${esc(a.name)}</p></div></div>
      <div class="dots">${days.map((date) => { const j = d.hilo || a.tideMax == null ? judge(p, a, date, d) : { verdict: 'unknown' }; return `<a href="${a.boat ? link('boat', { place: p.id, date }) : link('day', { place: p.id, act: id, date })}" aria-label="${dShort(date)}: ${WORDS[j.verdict]}">${date === today ? 'Today' : dDow(date)}${mark(j.verdict)}</a>`; }).join('')}</div></div>`;
  }).join('')).join('');
  const m = frame('Where are you going?', `${problems([...all.values()])}${group('From shore', places().filter((p) => p.kind !== 'boat'))}${group('By boat', places().filter((p) => p.kind === 'boat'))}<p><a href="#/add">Add a place</a></p>`, { tab: 'home' });
  wireRetry(m);
}

async function homeC(p) {
  frame('When are you free?', skeleton(2), { tab: 'home' });
  const all = await loadAll(places());
  if (p.turn !== turn) return; // the user moved on
  const draw = (month, sel) => {
    const works = (date) => D.activities.map((a) => {
      const found = places().filter((x) => x.activities.includes(a.id)).map((pl) => ({ pl, j: judge(pl, a, date, all.get(pl.id)) })).filter(({ j }) => j.verdict !== 'no' && (a.tideMax == null || (j.r.low && j.r.low.chance !== 'no')));
      const order = { good: 0, caution: 1, unknown: 2 };
      return { a, found: found.sort((x, y) => order[x.j.verdict] - order[y.j.verdict]) };
    });
    const known = (f) => f.found.some(({ j }) => j.verdict !== 'unknown') || f.a.tideMax != null;
    const cells = monthCells(month, (date) => { const w = works(date).filter((f) => f.found.length && known(f)); return { cls: '', html: `<span class="icons">${w.map((f) => ICON[f.a.id]).join('')}</span>` }; }, sel);
    const list = works(sel).map(({ a, found }) => (found.length ? found.map(({ pl, j }) => `<a class="card row" href="${a.boat ? link('boat', { place: pl.id, date: sel }) : link('day', { place: pl.id, act: a.id, date: sel })}"><span class="icon" aria-hidden="true">${ICON[a.id]}</span><span class="grow"><span class="row between"><h3>${esc(a.name)}</h3>${chip(j.verdict)}</span><span class="small mute">${esc(pl.name)}${j.text ? `, ${j.text}` : ''}</span></span></a>`).join('') : `<p class="mute small">${ICON[a.id]} ${esc(a.name)}: not this day.</p>`)).join('');
    const m = frame('When are you free?', `${problems([...all.values()])}${cells}<p class="small mute">A picture means the trip could work. Beyond about a week, only the tide is known.</p><h2>${dLong(sel)}</h2>${list}`, { tab: 'home' });
    wireRetry(m);
    wireMonth(m, month, (mo) => draw(mo, sel), (d) => draw(month, d));
  };
  const sel = p.get('date') || today;
  draw(sel.slice(0, 7), sel);
}

// ---------------------------------------------------------------------------
// Month grid, shared by the finder and home C
// ---------------------------------------------------------------------------

function monthCells(month, cell, sel) {
  const first = `${month}-01`, lead = new Date(`${first}T12:00:00Z`).getUTCDay();
  let html = '';
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) {
    const past = d < today, c = past ? { cls: '', html: '' } : cell(d);
    html += `<button data-date="${d}" class="${c.cls}" ${past ? 'disabled' : ''} aria-pressed="${d === sel}" aria-label="${dLong(d)}${c.label ? `, ${c.label}` : ''}" ${d === first ? `style="grid-column-start:${lead + 1}"` : ''}><span>${dNum(d)}</span>${c.html}</button>`;
  }
  return `<div class="daynav" style="margin:8px 0"><button class="btn" data-mo="-1" aria-label="Month before" ${month <= today.slice(0, 7) ? 'disabled' : ''}>‹</button><b>${dMonth(first)}</b><button class="btn" data-mo="1" aria-label="Next month" ${month >= addDays(today, 365).slice(0, 7) ? 'disabled' : ''}>›</button></div>
    <div class="cal">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => `<span class="dow">${x}</span>`).join('')}${html}</div>`;
}
function wireMonth(m, month, onMonth, onDay) {
  m.querySelectorAll('[data-mo]').forEach((b) => { b.onclick = () => onMonth(addDays(`${month}-15`, 30 * b.dataset.mo).slice(0, 7)); });
  m.querySelectorAll('[data-date]').forEach((b) => { b.onclick = () => onDay(b.dataset.date); });
}

// ---------------------------------------------------------------------------
// Low tide finder
// ---------------------------------------------------------------------------

async function tides(p) {
  const acts = D.activities.filter((a) => a.tideMax != null);
  const a = actOf(p.get('act')) || acts[0];
  const list = places().filter((x) => x.activities.includes(a.id));
  const place = list.find((x) => x.id === p.get('place')) || list[0];
  frame('Find a low tide', skeleton(3), { tab: 'tides' });
  if (!place) { frame('Find a low tide', `<p>No place is set up for ${esc(a.name.toLowerCase())} yet.</p><p><a href="#/add">Add a place</a></p>`, { tab: 'tides' }); return; }
  const d = await D.load(place);
  if (p.turn !== turn) return;
  let limit = limitOf(a), month = (p.get('month') || today).slice(0, 7), view = p.get('view') || 'list';

  const controls = () => `<div class="two"><label class="field"><span>For</span><select id="act">${acts.map((x) => `<option value="${x.id}" ${x === a ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label class="field"><span>At</span><select id="place">${list.map((x) => `<option value="${x.id}" ${x === place ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label></div>
    <label class="field"><span>Water must get below <b id="lim" class="num" style="color:var(--ink)">${ft(limit)}</b></span><input id="limit" type="range" min="-2" max="2" step="0.1" value="${limit}"></label>
    ${a.tideMaxNote && limit === a.tideMax ? `<p class="small mute">${esc(a.tideMaxNote)}.</p>` : ''}`;
  const level = () => {
    if (!d.offset) return '<div class="card warn small">Measured water levels could not be loaded, so this uses the tide table only. The real level may differ by half a foot or more.</div>';
    const o = d.offset.last;
    return `<details class="card small"><summary>The sea is ${Math.abs(o).toFixed(1)} ft ${o >= 0 ? 'higher' : 'lower'} than the tide table now</summary><p>Measured at ${esc(place.gaugeName)} over the last day, against NOAA’s prediction. The last 30 days averaged ${ft(d.offset.month)}. The app adds this to the tide table to estimate the real level.</p><p>The estimate is usually within 0.3 ft for the coming week and 0.4 ft two months ahead. A storm can push the water higher.</p></details>`;
  };
  const days = () => { const out = []; for (let x = month === today.slice(0, 7) ? today : `${month}-01`; x.startsWith(month); x = addDays(x, 1)) out.push({ date: x, low: bestLow({ hilo: d.hilo, offset: d.offset, place, date: x, limit, daylight: a.daylight, now: D.now }) }); return out.filter((x) => x.low && !(x.low.end < D.now)); };
  const item = ({ date, low }) => {
    const r = assessShore({ place, activity: a, date, hilo: d.hilo, offset: d.offset, fx: d.fx, limit, now: D.now });
    const wx = r.factors.filter((f) => f.key !== 'tide').map((f) => f.verdict), w = wx.length ? worst(wx) : 'unknown';
    return `<a class="card" href="${link('day', { place: place.id, act: a.id, date })}"><span class="row between"><h3>${dShort(date)}</h3>${chip(low.chance === 'likely' ? 'good' : 'caution', low.chance === 'likely' ? 'Likely low enough' : 'Might be low enough')}</span>
      <p class="num"><b>${span(low.start, low.end)}</b> <span class="mute">(${fmtDuration(low.end - low.start)})</span></p>${strip({ date, hilo: d.hilo, offset: d.offset, sun: low.sun, limit, win: low })}
      <p class="small mute num" style="margin-bottom:0">Lowest ${low.real != null ? `about ${ft(low.real)}` : ft(low.low[1])} at ${clock(low.low[0])}${low.dark ? ', in the dark' : ''}. Tide table ${ft(low.low[1])}.${w === 'unknown' ? '' : ` Weather: ${WORDS[w].toLowerCase()}.`}</p></a>`;
  };
  const results = () => {
    if (!d.hilo) return '';
    const all = days(), ok = all.filter((x) => x.low.chance !== 'no'), missed = all.length - ok.length;
    const likely = ok.filter((x) => x.low.chance === 'likely').length;
    const count = `<p><b>${likely} likely</b>${ok.length - likely ? ` and ${ok.length - likely} possible` : ''} ${ok.length === 1 ? 'day' : 'days'} in ${dMonth(`${month}-01`)}.${missed ? ` <span class="mute">${missed} more ${missed === 1 ? 'is' : 'are'} low enough in the tide table, but probably not in reality.</span>` : ''}</p>`;
    const by = new Map(ok.map((x) => [x.date, x.low]));
    const cal = monthCells(month, (date) => { const l = by.get(date); return l ? { cls: l.chance, label: l.chance === 'likely' ? 'likely low enough' : 'might be low enough', html: `<small class="num">${clock(l.start).replace(/ .*/, '')}–${clock(l.end)}</small>` } : { cls: '', html: '' }; });
    const nav = cal.split('<div class="cal">')[0];
    return `<div class="seg" role="group" aria-label="View"><button data-view="list" aria-pressed="${view === 'list'}">Days</button><button data-view="cal" aria-pressed="${view === 'cal'}">Calendar</button></div>${view === 'cal' ? `${cal}<p class="small mute">Solid blue: likely low enough. Dashed: might be. Tap a day for details.</p>${count}` : `${nav}${count}${ok.map(item).join('') || '<p class="card">No daylight low tides like this here this month. Try the next month or a higher limit.</p>'}`}`;
  };
  const m = frame('Find a low tide', `${problems([d])}${controls()}${d.hilo ? level() : ''}<div id="out"></div>`, { tab: 'tides' });
  const out = m.querySelector('#out');
  const draw = () => {
    out.innerHTML = results();
    out.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => { view = b.dataset.view; draw(); }; });
    wireMonth(out, month, (mo) => { month = mo; draw(); }, (date) => { location.hash = link('day', { place: place.id, act: a.id, date }); });
  };
  draw(); wireRetry(m);
  m.querySelector('#act').onchange = (e) => { location.hash = link('tides', { act: e.target.value }); };
  m.querySelector('#place').onchange = (e) => { location.hash = link('tides', { act: a.id, place: e.target.value }); };
  const s = m.querySelector('#limit');
  s.oninput = () => { limit = +s.value; m.querySelector('#lim').textContent = ft(limit); draw(); };
  s.onchange = () => store.set('limits', { ...store.get('limits', {}), [a.id]: limit });
}

// ---------------------------------------------------------------------------
// A day at a place
// ---------------------------------------------------------------------------

const dayNav = (date) => `<div class="daynav"><button class="btn" data-go="-1" aria-label="Day before" ${date <= today ? 'disabled' : ''}>‹</button><b>${dLong(date)}${date === today ? ' (today)' : ''}</b><button class="btn" data-go="1" aria-label="Next day">›</button></div>`;
function wireDayNav(m, page, p, date) { m.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { const n = new URLSearchParams(p); n.set('date', addDays(date, +b.dataset.go)); location.replace(`#/${page}?${n}`); }; }); }

function rulesCard(topics, date) {
  const R = D.rules, list = R.rules.filter((r) => topics.includes(r.topic) && (!r.from || date >= r.from) && (!r.to || date <= r.to));
  if (!list.length) return '';
  const age = Math.round((Date.parse(today) - Date.parse(R.checked)) / 864e5), old = age > R.staleDays;
  const icon = { ok: '•', note: '!', closed: '✕' };
  return `<section class="card ${old ? 'warn' : ''}"><h2>Rules and health</h2>${list.map((r) => `<p>${icon[r.level]} ${esc(r.text)} <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.source)}</a></p>`).join('')}<p class="small mute">Checked ${dShort(R.checked)}${old ? `, ${age} days ago. <b>Check the official pages.</b>` : '. Rules can change any day.'}</p></section>`;
}

/** The NOAA coastal marine forecast as written. */
function forecaster(d) {
  return d.marine ? `<details class="card"><summary>Coastal marine forecast, in the forecaster’s words</summary>${d.marine.headlines.map((h) => `<p><b>${esc(h)}</b></p>`).join('')}${d.marine.periods.map((x) => `<p class="small"><b>${esc(x.name)}</b> ${esc(x.text)}</p>`).join('')}<p class="small mute">National Weather Service coastal marine forecast, issued ${dShort(localDateString(d.marine.issued, TZ))} ${clock(d.marine.issued)}.</p></details>` : '';
}

/** Waves at the beach and offshore side by side: what they mean together, the week, and the day in numbers. */
function wavesCard(place, d, date, span) {
  const boating = place.kind === 'boat', beach = d.fx.beach, sea = place.kind === 'boat' && !place.sheltered ? d.fx.grid : d.fx.seaGrid;
  const where = place.beach && place.beach.near ? place.beach.near : place.name, [t0] = dayBounds(date);
  const start = date > addDays(today, 6) ? date : today, dates = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const names = [boating ? `near ${where}` : 'breaking at the beach', 'offshore'];
  const near = beach ? beach.steps.map((x) => [x.t, boating ? x.hs : x.surf]) : [];
  const off = []; if (sea) for (let t = dayBounds(dates[0])[0]; t < dayBounds(dates[6])[1]; t += 36e5) off.push([t, at(sea.seas, t)]);
  const facing = place.beach && place.beach.facing, official = boating ? [] : dates.map((x) => ({ date: x, ...officialSurf(d.fx.surf, x, facing) })).filter((x) => x.hi), today1 = official.find((x) => x.date === date);
  const hrs = [6, 9, 12, 15, 18].map((h) => t0 + h * 36e5), num = (v) => (v == null ? '–' : Math.round(v)), row = (name, f) => `<tr><th>${name}</th>${hrs.map((t) => `<td>${f(t)}</td>`).join('')}</tr>`;
  const has = near.some(([t]) => t >= t0 && t < t0 + 864e5) || off.some(([t, v]) => t >= t0 && t < t0 + 864e5 && v != null);
  const notes = waveInsights({ beach, seaGrid: sea, official: today1, a: span[0], b: span[1], near: where, breaking: !boating });
  const html = `<section class="card" id="waves"><h2>${boating ? 'Waves: offshore and near shore' : 'Surf and waves'}</h2>${!has ? `<p class="mute">${d.stale || d.errors.length ? 'Not available.' : 'Wave forecasts reach about a week ahead.'}</p>` : `
    ${notes.length ? `<ul class="notes">${notes.map((n) => `<li>${esc(n.text)}</li>`).join('')}</ul>` : ''}${wavesChart({ dates, near, sea: off, official, sel: date, names })}
    <table class="plain"><thead><tr><th></th>${hrs.map((t) => `<th>${clock(t)}</th>`).join('')}</tr></thead>
    <tr class="group"><th colspan="6">${boating ? `Near ${esc(where)}` : 'At the beach'}</th></tr>${row(boating ? 'Waves, ft' : 'Surf, ft', (t) => { const x = stepAt(beach, t); return num(x && (boating ? x.hs : x.surf)); })}${row('Period, s', (t) => num((stepAt(beach, t) || {}).period))}
    <tr class="group"><th colspan="6">Offshore</th></tr>${row('Seas, ft', (t) => num(at(sea && sea.seas, t)))}${row('Period, s', (t) => num(at(sea && sea.period, t)))}${row('From', (t) => compass(at(sea && sea.swellDir, t)) || '–')}${row('Chop, ft', (t) => num(at(sea && sea.chop, t)))}</table>
    ${today1 ? `<p>Official surf forecast${today1.facing ? `, ${esc(today1.facing.toLowerCase())} facing beaches` : ''}: <b>${today1.lo}–${today1.hi} ft</b></p>` : ''}
    ${beach && beach.now ? `<p class="small">Latest from wave buoys, ${clock(beach.now.t)}: ${boating ? `waves near ${esc(where)}` : 'surf'} about ${Math.round(boating ? beach.now.hs : beach.now.surf)} ft, ${Math.round(beach.now.period)} s.</p>` : ''}
    <p class="small mute">Period is the time between waves; chop is waves made by local wind.${boating ? ' Waves near shore are heights before they break.' : ' Surf is the height of breaking waves, worked out by the app.'} Near shore: <a href="https://cdip.ucsd.edu/" target="_blank" rel="noopener">CDIP</a>, UC San Diego, which leaves out local wind waves. Offshore: NOAA National Weather Service. ${boating ? '' : '<a href="https://forecast.weather.gov/product.php?site=MTR&issuedby=MTR&product=SRF&format=CI&version=1&glossary=1" target="_blank" rel="noopener">Official surf forecast</a>. Never turn your back on the ocean.'}</p>`}</section>`;
  return { html, wire: (m) => wireWaves(m, { near, sea: off, names }) };
}

async function day(p) {
  const place = placeOf(p.get('place')) || placeOf('ocean-beach'), date = p.get('date') || today;
  const a = actOf(p.get('act')) || actOf(place.activities[0]);
  if (a.boat) { location.replace(link('boat', { place: place.id, date })); return; }
  frame(place.name, skeleton(3), { back: true });
  const [d, cur] = await Promise.all([D.load(place), place.current ? D.current(place.current) : null]);
  if (p.turn !== turn) return;
  const limit = limitOf(a), r = assessShore({ place, activity: a, date, hilo: d.hilo, offset: d.offset, fx: d.fx, limit, now: D.now });
  const low = r.low, [t0, t1] = dayBounds(date), g = d.fx.grid;
  const tideLine = (f) => {
    if (!f.low) return [f.value || 'Not low enough', f.why || `No daylight low tide below ${ft(limit)} this day.`];
    const l = f.low, real = l.real != null ? `About ${ft(l.real)}` : ft(l.low[1]);
    return f.verdict === 'no' ? [`${real}, not low enough`, `The tide table says ${ft(l.low[1])}, but the sea is running higher than that.`] : [`${real} at ${clock(l.low[0])}`, f.verdict === 'good' ? `Below ${ft(limit)} ${span(l.start, l.end)}. Tide table ${ft(l.low[1])}.` : `Close to your limit of ${ft(limit)}${l.real == null ? ' (no measured level to check against)' : ', so it might not get low enough'}. Tide table ${ft(l.low[1])}.`];
  };
  const factors = r.factors.map((f) => { const [v, w] = f.key === 'tide' ? tideLine(f) : [f.value, f.why]; return `<li>${mark(f.verdict)}<div><b>${esc(f.label)}: ${esc(v)}</b><div class="small">${esc(w)}</div></div></li>`; }).join('');
  const say = { good: 'This could be a good day.', caution: 'It might work. Look at the reasons.', no: 'Not this day.', unknown: low && low.chance !== 'no' ? 'The tide works. The weather is not known yet.' : 'There is not enough information yet.' }[r.verdict];
  const s = r.sun, moon = moonPhasesAround(t0 + 12 * 36e5);
  const moonText = moon.prev && moon.next ? (moon.prev.t >= t0 ? `${moon.prev.name} today` : moon.next.t < t1 ? `${moon.next.name} today` : `${moon.next.name} ${dShort(localDateString(moon.next.t, TZ))}`) : '';
  const blocks = []; for (let t = t0 + 6 * 36e5; t <= t0 + 18 * 36e5; t += 3 * 36e5) blocks.push(t);
  const cell = (f, t, u = '') => { const v = at(g && g[f], t); return v == null ? '–' : `${Math.round(v)}${u}`; };
  const hasWx = g && blocks.some((t) => at(g.wind, t) != null);
  const showSea = place.kind === 'beach';
  const wx = hasWx ? `<table class="plain"><thead><tr><th></th>${blocks.map((t) => `<th>${clock(t)}</th>`).join('')}</tr></thead><tr><th>Wind, kt</th>${blocks.map((t) => `<td>${cell('wind', t)}</td>`).join('')}</tr><tr><th>Gusts, kt</th>${blocks.map((t) => `<td>${cell('gust', t)}</td>`).join('')}</tr><tr><th>From</th>${blocks.map((t) => `<td>${compass(at(g.windDir, t)) || '–'}</td>`).join('')}</tr><tr><th>Air, °F</th>${blocks.map((t) => `<td>${cell('temp', t)}</td>`).join('')}</tr><tr><th>Rain</th>${blocks.map((t) => `<td>${cell('rain', t, '%')}</td>`).join('')}</tr></table>` : `<p class="mute">${d.stale ? 'The forecast is too old to show.' : d.errors.length ? 'Could not be loaded.' : 'Forecasts reach about a week ahead. Come back closer to the day.'}</p>`;
  const waves = showSea ? wavesCard(place, d, date, r.span) : null;
  const ev = cur && cur.value ? cur.value.filter((c) => c.t >= t0 && c.t < t1) : [];
  const dir = d.hilo ? d.hilo.filter((x) => x[0] >= t0 && x[0] < t1) : [];
  const current = `<section class="card"><h2>Current</h2>${ev.length ? `<table class="plain">${ev.map((c) => `<tr><td>${clock(c.t)}</td><td>${{ slack: 'Slack (turning)', flood: 'Flood, coming in', ebb: 'Ebb, going out' }[c.type] || esc(c.type)}</td><td>${c.type === 'slack' ? '' : `${c.kt.toFixed(1)} kt`}</td></tr>`).join('')}</table><p class="small mute">Predicted at the ${esc(place.currentName)}. Weaker close to the beach.</p>` : `<p>${dir.map((x) => `${x[2] === 'H' ? 'Going out from' : 'Coming in from'} ${clock(x[0])}`).join('<br>') || 'Not available.'}</p><p class="small mute">NOAA has no current speeds near here. These are the times the tide turns.</p>`}</section>`;
  const others = place.activities.length > 1 ? `<label class="field"><span>Trip</span><select id="act">${place.activities.map((x) => `<option value="${x}" ${x === a.id ? 'selected' : ''}>${esc(actOf(x).name)}</option>`).join('')}</select></label>` : `<p class="mute">${ICON[a.id]} ${esc(a.name)}</p>`;
  const m = frame(place.name, `${others}${dayNav(date)}${problems([d])}
    <section class="verdict ${r.verdict}"><div class="big">${mark(r.verdict)}${WORDS[r.verdict]}</div><p>${say}</p>${low && low.chance !== 'no' && a.arrive ? `<p class="small">Try to arrive by <b>${clock(Math.max(low.low[0] - a.arrive * 60e3, low.light[0]))}</b>.</p>` : ''}<ul class="factors">${factors}</ul></section>
    <section class="card"><h2>Tide</h2>${d.hilo ? tideChart({ date, hilo: d.hilo, offset: d.offset, sun: s, limit: a.tideMax != null ? limit : null, win: low && low.chance !== 'no' ? low : null, now: D.now }) : '<p class="mute">Tides could not be loaded.</p>'}<p class="small mute">${esc(place.tideName)}. ${place.notes.map(esc).join(' ')}</p></section>
    ${waves ? waves.html + forecaster(d) : ''}<section class="card"><h2>Weather</h2>${wx}${d.updated && !d.stale && hasWx ? `<p class="small mute">National Weather Service, updated ${fmtDuration(D.now - d.updated)} ago.</p>` : ''}</section>
    <section class="card"><h2>Light</h2><table class="plain"><thead><tr><th></th><th>Morning</th><th>Evening</th></tr></thead>${[['Sun', [s.rise, s.set]], ['Civil twilight', s.civil], ['Nautical', s.nautical], ['Astronomical', s.astro]].map(([n, [x, y]]) => `<tr><th>${n}</th><td>${clock(x)}</td><td>${clock(y)}</td></tr>`).join('')}</table><p class="small mute">${moonText}</p></section>
    ${current}${rulesCard(a.rules, date)}<p class="small mute">For planning only. Check the <a href="https://www.weather.gov/mtr/" target="_blank" rel="noopener">official forecast</a> and look at the water before you go.</p>`, { back: true });
  wireRetry(m); wireDayNav(m, 'day', p, date);
  if (d.hilo) wireChart(m, d);
  if (waves) waves.wire(m);
  const sel = m.querySelector('#act'); if (sel) sel.onchange = () => location.replace(link('day', { place: place.id, act: sel.value, date }));
}

// ---------------------------------------------------------------------------
// Boat check
// ---------------------------------------------------------------------------

const BOAT_ROWS = [['wind', 'Wind, kt'], ['gust', 'Gusts, kt'], ['chop', 'Chop, ft'], ['seas', 'Seas, ft'], ['period', 'Period, s'], ['vis', 'See, nm']];
const REASON = { wind: 'wind', gust: 'gusts', chop: 'wind chop', seas: 'wave height', steep: 'short, steep waves', vis: 'poor visibility', hazard: 'an official warning' };

async function boatPage(p) {
  const list = places().filter((x) => x.kind === 'boat'), place = list.find((x) => x.id === p.get('place')) || list[0], date = p.get('date') || today;
  frame('Can we take the boat?', skeleton(3), { tab: 'boat' });
  const d = await D.load(place);
  if (p.turn !== turn) return;
  const b = boat(), r = assessBoat({ place, boat: b, date, hilo: d.hilo, fx: d.fx, now: D.now });
  const reasons = boatReasons(r), words = (v) => reasons.filter((x) => x.verdict === v).map((x) => REASON[x.key]);
  const join = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '');
  const say = r.over ? 'Less than 3 hours of daylight are left today.' : r.verdict === 'good' ? `Best ${span(...r.run)}.` : r.verdict === 'caution' ? `Possible ${span(...r.run)}, with care: ${join(words('caution')) || 'conditions change during the day'}.` : r.verdict === 'no' ? `Stay in: ${join(words('no')) || 'no safe stretch of 3 hours'}.` : d.stale ? 'The forecast is too old to use.' : d.errors.length ? 'The forecast could not be loaded.' : 'Forecasts reach about 5 to 7 days ahead.';
  const gradeKey = { period: 'steep' };
  const any = r.hours.some((h) => h.values.wind != null);
  const tbl = any ? `<div class="scroll" tabindex="0"><table class="hours"><thead><tr><th></th>${r.hours.map((h) => `<th>${clock(h.t)}</th>`).join('')}</tr></thead><tr><th>Overall</th>${r.hours.map((h) => `<td class="${h.verdict}" aria-label="${WORDS[h.verdict]}">${GLYPH[h.verdict]}</td>`).join('')}</tr>
    ${BOAT_ROWS.filter(([k]) => !(place.sheltered && ['chop', 'seas', 'period'].includes(k))).map(([k, n]) => `<tr><th>${n}</th>${r.hours.map((h) => { const v = h.values[k]; return `<td class="${v == null ? '' : h.grades[gradeKey[k] || k] || ''}">${v == null ? '–' : k === 'vis' && v > 10 ? '10+' : Math.round(v)}</td>`; }).join('')}</tr>`).join('')}
    <tr><th>Tide</th>${r.hours.map((h) => `<td>${h.tide === 'falling' ? '↓' : h.tide ? '↑' : '–'}</td>`).join('')}</tr></table></div><p class="small mute">✓ good, ! care, ✕ stay in. ↓ tide going out, ↑ coming in. Period is the time between waves. Waves are steep, and worse, when the period in seconds is less than 2½ times the height in feet. Visibility (See) is only forecast about a day ahead.${place.sheltered ? ' The Weather Service does not forecast waves inside the bay: strong wind still raises chop.' : ''}</p>` : '<p class="mute">No hourly forecast for this day.</p>';
  const al = r.alerts && r.alerts.length ? `<section class="card" style="border-left:4px solid var(--no)"><h2>Official warnings</h2>${r.alerts.map((a) => `<p><b>${esc(a.event)}</b><br><span class="small">${esc(a.headline)}</span></p>`).join('')}</section>` : '';
  const mv = r.mouth && r.mouth.map((x) => x.verdict), mouth = r.mouth ? `<section class="card"><h2>Crossing the mouth</h2><p>${chip(mv.every((v) => v === 'unknown') ? 'unknown' : worst(mv), mv.every((v) => v === 'no') ? 'No, all day' : mv.every((v) => v === 'unknown') ? undefined : mv.some((v) => v === 'no') ? 'No for part of the day' : 'Always with care')}</p>
    ${any && !mv.every((v) => v === 'unknown') ? `<div class="scroll" tabindex="0"><table class="hours"><thead><tr><th></th>${r.mouth.map((h) => `<th>${clock(h.t)}</th>`).join('')}</tr></thead><tr><th>Mouth</th>${r.mouth.map((h) => `<td class="${h.verdict}">${GLYPH[h.verdict]}</td>`).join('')}</tr><tr><th>Seas, ft</th>${r.mouth.map((h) => `<td>${h.seas == null ? '–' : Math.round(h.seas)}</td>`).join('')}</tr><tr><th>Tide</th>${r.mouth.map((h) => `<td>${h.dir === 'falling' ? '↓' : h.dir ? '↑' : '–'}</td>`).join('')}</tr></table></div>` : ''}
    <p class="small">The bar here has killed many boaters. Swell breaks on it without warning, most when the tide is going out. The app never shows this as good.</p></section>` : '';
  const waves = place.beach ? wavesCard(place, d, date, [r.sun.rise, r.sun.set]) : null;
  const L = [['wind', 'Wind, kt', 'up to'], ['gust', 'Gusts, kt', 'up to'], ['chop', 'Chop, ft', 'up to'], ['seas', 'Seas, ft', 'up to'], ['vis', 'Visibility, nm', 'at least']];
  const limits = `<details class="card" id="limits"><summary>Limits for the ${esc(b.name)}</summary><table class="plain"><thead><tr><th></th><th>Good</th><th>Caution</th></tr></thead>${L.map(([k, n, w]) => `<tr><th>${n}<br><span class="small mute">${w}</span></th>${['green', 'yellow'].map((c) => `<td><input type="number" inputmode="decimal" step="0.5" min="0" data-k="${k}" data-c="${c}" value="${b[k][c]}" aria-label="${n} ${c === 'green' ? 'good' : 'caution'}"></td>`).join('')}</tr>`).join('')}</table>
    <p class="small mute">Beyond caution means stay in. The 15 kt wind and 2 ft chop limits come from <a href="https://content-calpoly-edu.s3.amazonaws.com/marine/1/images/Marine_Ops/Pier_Guidelines/CCMS_boating_manual.pdf" target="_blank" rel="noopener">Cal Poly’s boating rules</a> for trained crews. The others are starting guesses: set them to what you are comfortable with.</p><div class="two"><button class="btn" id="reset">Reset</button><button class="btn" id="save">Use these</button></div></details>`;
  const m = frame('Can we take the boat?', `<label class="field"><span>Where</span><select id="place">${list.map((x) => `<option value="${x.id}" ${x === place ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>${dayNav(date)}${problems([d])}
    <section class="verdict ${r.verdict}"><div class="big">${mark(r.verdict)}${WORDS[r.verdict]}${place.mouth ? ' inside the bay' : ''}</div><p>${say}</p>${place.mouth ? '<p class="small">This does not cover the mouth of the bay: see below.</p>' : ''}</section>${al}${mouth}<section class="card"><h2>${place.mouth ? 'Inside the bay, hour by hour' : 'Hour by hour'}</h2>${tbl}${d.updated && !d.stale ? `<p class="small mute">National Weather Service, updated ${fmtDuration(D.now - d.updated)} ago.</p>` : ''}</section>
    ${waves ? waves.html : ''}${forecaster(d)}${limits}<section class="card"><h2>Good to know</h2>${place.notes.map((n) => `<p>${esc(n)}</p>`).join('')}<p class="small mute">For planning only, not for navigation. Conditions can be worse than forecast. If it looks bad, stay in.</p></section>${rulesCard(['crab'], date)}`, { tab: 'boat' });
  wireRetry(m); wireDayNav(m, 'boat', new URLSearchParams({ place: place.id }), date);
  if (waves) waves.wire(m);
  m.querySelector('#place').onchange = (e) => location.replace(link('boat', { place: e.target.value, date }));
  m.querySelector('#reset').onclick = () => { store.set('boat', {}); route(); };
  m.querySelector('#save').onclick = () => { const o = {}; m.querySelectorAll('[data-k]').forEach((i) => { if (i.value !== '' && +i.value >= 0) (o[i.dataset.k] ||= {})[i.dataset.c] = +i.value; }); store.set('boat', o); route(); };
}

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------

function placesPage() {
  const own = new Set(store.get('places', []).map((x) => x.id));
  const m = frame('Places', `<a class="btn main" style="display:grid;place-items:center;text-decoration:none" href="#/add">Add a place</a>${places().map((p) => `<div class="card row"><a class="grow" style="text-decoration:none;color:inherit" href="${p.kind === 'boat' ? link('boat', { place: p.id }) : link('day', { place: p.id })}"><h3>${esc(p.name)}</h3><span class="small mute">${p.activities.map((a) => ICON[a] + ' ' + esc(actOf(a).short)).join(', ')}</span></a>${own.has(p.id) ? `<button class="btn" data-del="${esc(p.id)}">Remove</button>` : ''}</div>`).join('')}`, { tab: 'add' });
  m.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => { if (b.dataset.sure) { store.set('places', store.get('places', []).filter((x) => x.id !== b.dataset.del)); placesPage(); } else { b.dataset.sure = 1; b.textContent = 'Remove?'; } }; });
}

function add() {
  const m = frame('Add a place', '', { back: true });
  addPlace(m, { D, esc, ICON, save(p) { store.set('places', [...store.get('places', []), p]); location.hash = link(p.kind === 'boat' ? 'boat' : 'day', { place: p.id }); } });
}

// ---------------------------------------------------------------------------

const PAGES = { 'home-a': homeA, 'home-b': homeB, 'home-c': homeC, tides, day, boat: boatPage, places: placesPage, add };
async function route() {
  const me = ++turn, [name, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  window.__ready = false;
  const y = name === route.last ? scrollY : 0; route.last = name;
  const p = Object.assign(new URLSearchParams(query), { turn: me });
  try { await (PAGES[name] || PAGES[`home-${q.get('home') || 'a'}`] || homeA)(p); } catch (e) { console.error(e); app.innerHTML = `<main><div class="card warn"><h3>Something went wrong</h3><p class="small">${esc(e.message)}</p><p><a href="#/home-a">Go to the home screen</a></p></div></main>`; }
  if (me === turn) { const to = p.get('to') && document.getElementById(p.get('to')); if (to) scrollTo(0, to.getBoundingClientRect().top + scrollY - 95); else scrollTo(0, y); window.__ready = true; }
}

if (self !== top) document.documentElement.style.scrollbarWidth = 'none'; // in the review frames, look like a phone

try {
  D = await openData({ mode: SAMPLES[q.get('data')] ? q.get('data') : 'live', state: q.get('state') || '' });
  today = localDateString(D.now, TZ);
  addEventListener('hashchange', route);
  await route();
} catch (e) {
  app.innerHTML = `<main><div class="card warn"><h3>The app could not start</h3><p class="small">${esc(e.message)}</p></div></main>`;
}
