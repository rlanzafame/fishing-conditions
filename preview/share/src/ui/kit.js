// Shared by every screen: the chosen trip (what, where, when), labels, warnings, and the page frame.

import { SAMPLES } from '../sample.js';
import { evaluate, alertUrl, miles, reach, GRADE } from '../evaluate.js';
import { TZ } from '../verdict.js';
import { addDaysToDateString as addDays, localDateString } from '../time.js';
import { clock, t24 } from './charts.js';
import { DARK, skyLine, skyDetail } from './sky.js';
import { clean, fromOld, tune, tuneBoat, WORD } from '../prefs.js';

export const q = new URLSearchParams(location.search);
export const app = document.getElementById('app');
export const S = { D: null, today: '', turn: 0, from: '', save: null };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// with ?trip= (the review page) nothing is remembered, so frames side by side do not disturb each other
const fixedTrip = q.get('trip'), memory = new Map();
export const store = {
  get(k, d) { if (fixedTrip) return memory.has(k) ? memory.get(k) : d; try { return JSON.parse(localStorage.getItem(`fc.${k}`)) ?? d; } catch { return d; } },
  set(k, v) { if (fixedTrip) { memory.set(k, v); return; } try { localStorage.setItem(`fc.${k}`, JSON.stringify(v)); } catch { /* private mode */ } },
};

// ---- dates ----
const dateFmt = (o) => { const f = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }); return (d) => f.format(new Date(`${d}T12:00:00Z`)); };
export const dLong = dateFmt({ weekday: 'long', month: 'short', day: 'numeric' }), dShort = dateFmt({ weekday: 'short', month: 'short', day: 'numeric' }), dDow = dateFmt({ weekday: 'short' }), dMonth = dateFmt({ month: 'long', year: 'numeric' }), dNum = dateFmt({ day: 'numeric' }), dMd = dateFmt({ month: 'short', day: 'numeric' });
export const dayName = (d) => (d === S.today ? 'Today' : d === addDays(S.today, 1) ? 'Tomorrow' : dShort(d));
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const datesOf = (from, to) => Array.from({ length: Math.max(1, daysBetween(from, to) + 1) }, (_, i) => addDays(from, i));
export const rangeText = (a, b) => (a === b ? dayName(a) : `${dMd(a)} – ${dMd(b)}`);
export const span = (a, b) => `${clock(a)} – ${clock(b)}`;
/** The same in 24-hour time, where a day, its hours and the tide must fit on one line. */
export const span24 = (a, b) => `${t24(a)}–${t24(b)}`;
export const compass = (d) => (d == null ? '' : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8]);

// ---- places and activities ----
let own = [], ownKey = '[]';
/** Built-in places and your own. The same objects each time, so they can be compared. */
export const places = () => { const l = store.get('places', []), k = JSON.stringify(l); if (k !== ownKey) { own = l; ownKey = k; } return S.D.builtIn.concat(own); };
export const placeOf = (id) => places().find((p) => p.id === id);
export const actOf = (id) => S.D.activities.find((a) => a.id === id);
export const link = (page, p = {}) => `#/${page}${Object.keys(p).length ? `?${new URLSearchParams(p)}` : ''}`;

// ---- your own limits (see prefs.js) ----
export const prefs = {
  // until something is saved here, limits from before version 1.4 are used
  get() { return clean(store.get('prefs', null) || fromOld(store.get('limits', {}), store.get('boat', {})), S.D.activities, S.D.boat); },
  set(p) { store.set('prefs', clean(p, S.D.activities, S.D.boat)); },
};
/** The activity with your limits in it. */
export const tuned = (a) => tune(a, prefs.get()[a.id]);
export const limitOf = (a) => tuned(a).tideMax;
export const boat = () => tuneBoat(S.D.boat, prefs.get().boat);
const prefsLink = (a) => link('prefs', a ? { act: a.id, to: `p-${a.id}` } : {});
/** The button to the limits of an activity, for the top of a page. */
export const gear = (a) => `<a class="hbtn" href="${prefsLink(a)}" aria-label="${a ? `Your limits for ${esc(a.name.toLowerCase())}` : 'Preferences'}">${IC.gear}</a>`;
/** A note that answers use your own limits. Empty when they are the app's. Without an activity: for any of them. */
export function ownNote(a) {
  const p = prefs.get(), mine = a ? p[a.id] : Object.keys(p).length ? {} : null; if (!mine) return '';
  const off = (mine.skip || []).map((k) => WORD[k]), changed = !a || Object.keys(mine).some((k) => k !== 'skip');
  return `<p class="own"><a href="${prefsLink(a)}">${IC.gear} ${changed ? 'Your limits' : 'Your preferences'}${off.length ? `: ${off.join(', ')} ignored` : ''}</a></p>`;
}

// ---- the trip ----
export const trip = {
  get() {
    const t = store.get('trip', null) || {}, f = !store.get('trip', null) && fixedTrip ? fixedTrip.split(',') : [];
    const what = actOf(t.what || f[0]) || actOf('crab-shore'), where = placeOf(t.where || f[1]) || placeOf('baker');
    let from = t.from || f[2] || S.today, to = t.to || f[3] || addDays(S.today, 6);
    if (from < S.today) from = S.today;
    if (to < from) to = from;
    return { what, where, from, to, dates: datesOf(from, to) };
  },
  set(o) { const t = trip.get(); store.set('trip', { what: t.what.id, where: t.where.id, from: t.from, to: t.to, ...o }); },
};

// ---- icons ----
const svg = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const SKIFF = svg('<path d="M6.500 11.500H22c-1 3.700-2.900 5.900-5.500 6.500H8z"/><path d="M11 11.500V14M15.500 11.500V14"/><path d="M1.800 6.500h3.400v4H1.800z" fill="currentColor"/><path d="M3.500 10.500V20M2 20h3M5.200 8.500l3-1"/>');
export const IC = {
  home: svg('<path d="M4 11l8-7 8 7v9h-5.500v-5h-5v5H4z"/>'), star: svg('<path d="M12 4l2.400 5.100 5.600.7-4.100 3.900 1 5.500-4.900-2.700-4.900 2.700 1-5.500L4 9.800l5.600-.7z"/>'),
  tide: svg('<path d="M3 9c3-3 6-3 9 0s6 3 9 0M3 15c3-3 6-3 9 0s6 3 9 0"/>'), sea: svg('<path d="M3 17c2.500 0 2.500-1.500 5-1.500s2.500 1.500 5 1.500 2.500-1.500 5-1.500 1.500.8 3 1.200"/><path d="M4 13c1-5 5-8.500 9.500-8 2.500.3 4 2.200 3.500 4.200-2.200-1.200-4.600-.2-4.600 2.300"/>'),
  rules: svg('<path d="M6 3.500h9l3.500 3.500v13.500H6zM9 10h6M9 13.500h6M9 17h4"/>'), pin: svg('<path d="M12 21c4.500-5.500 6.500-8.700 6.500-11.500a6.500 6.500 0 0 0-13 0C5.500 12.300 7.500 15.500 12 21z"/><circle cx="12" cy="9.500" r="2.300"/>'),
  gear: svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>'),
  help: svg('<circle cx="12" cy="12" r="8.500"/><path d="M9.700 9.600c.2-1.300 1.200-2 2.400-2 1.300 0 2.400.8 2.400 2.100 0 1.900-2.500 1.900-2.500 3.700M12 16.300v.1"/>'),
  share: svg('<path d="M12 14.500V3.500M8 7l4-3.700L16 7M8.500 10.500H5.500v10h13v-10h-3"/>'),
  cal: svg('<path d="M4 6h16v14H4zM4 10.500h16M8 3.500V8M16 3.500V8"/>'),
};
export const ICON = { horseneck: '🐚', mussels: '🦪', 'crab-shore': '🦀', boat: SKIFF };

// ---- grades ----
export const G = { good: '✓', ok: '~', poor: '–', no: '✕', none: '·', unknown: '?', tide: '≋', skip: '○' };
export const gmark = (r) => `<span class="mark g-${r.grade} ${r.stage === 'early' && r.grade !== 'no' ? 'early' : ''}" role="img" aria-label="${esc(r.label)}">${G[r.grade]}</span>`;
export const gchip = (r, word = r.label) => `<span class="chip g-${r.grade} ${r.stage === 'early' && r.grade !== 'no' ? 'early' : ''}"><i aria-hidden="true">${G[r.grade]}</i>${esc(word)}</span>`;
const F_ICON = { tide: '≋', waves: '🌊', wind: '💨', gust: '💨', chop: '〰️', steep: '〰️', vis: '🌫️' };
/** The factors of a window as small colored labels. */
export const factorChips = (w) => `<span class="fchips">${w.factors.map((f) => `<span class="fc g-${f.grade}" title="${esc(`${f.label}: ${f.value}${f.grade === 'skip' ? ', ignored' : ''}`)}"><b aria-hidden="true">${F_ICON[f.key] || ''}</b>${esc(f.value.replace(/^(High|Low) /, ''))}</span>`).join('')}${w.dark ? `<span class="fc" title="Mostly in the dark"><b aria-hidden="true">${DARK}</b>dark</span>` : ''}</span>`;

const STAGE = { official: ['Official forecast', 'The official forecasts cover this day.'], early: ['Early forecast', 'No official surf forecast yet. This can still change.'], tide: ['Tide only', 'Weather and wave forecasts do not reach this day yet.'] };
export const stageTag = (r) => `<span class="stage s-${r.stage}">${STAGE[r.stage][0]}</span>`;
/** What the certainty of a day means, with the date the next forecast starts. */
export function stageText(r, data) {
  if (r.grade === 'none' || r.grade === 'unknown') return '';
  if (r.stage === 'tide') { const last = reach(data, r.place).weather, start = addDays(r.date, -Math.max(5, last ? daysBetween(S.today, last) : 6)); return `Only the tide is known. ${start > S.today ? `The weather and wave forecast for this day starts about ${dShort(start)}.` : 'The weather and wave forecast starts soon.'}`; }
  if (r.stage === 'early') return `Early forecast. ${r.place.kind === 'beach' && !r.activity.boat && !(r.skipped || []).includes('waves') ? `The official surf forecast for this day comes about ${dShort(addDays(r.date, -1) < S.today ? S.today : addDays(r.date, -1))}.` : 'It can still change.'}`;
  return STAGE.official[1];
}

// ---- warnings ----
const W_GLYPH = { danger: '!', hazard: '≈', closure: '⊘', gap: '?', note: 'i' };
const kept = new Map(); let keep = 0;
/** Small round buttons that open the warnings. */
export function warnBadges(list) {
  if (!list.length) return '';
  const id = `w${++keep}`; kept.set(id, list);
  const kinds = [...new Map(list.map((w) => [w.type + w.serious, w])).values()];
  return `<button class="warns" data-warn="${id}" aria-label="${list.length} ${list.length === 1 ? 'warning' : 'warnings'}: ${esc(list.map((w) => w.name).join(', '))}">${kinds.map((w) => `<i class="w-${w.type} ${w.serious ? 'serious' : ''}" aria-hidden="true">${W_GLYPH[w.type]}</i>`).join('')}</button>`;
}
/** The same signs without a button, for headings. */
export const warnText = (list) => [...new Map(list.map((w) => [w.type + w.serious, w])).values()].map((w) => `<i class="w-${w.type} ${w.serious ? 'serious' : ''}" aria-hidden="true">${W_GLYPH[w.type]}</i>`).join('');
const SOURCE = { tide: (p) => [`https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=${p.tide}`, 'NOAA tides'], waves: () => ['https://cdip.ucsd.edu/', 'CDIP, UC San Diego'], wind: (p) => [`https://forecast.weather.gov/MapClick.php?lat=${p.lat}&lon=${p.lon}`, 'National Weather Service'] };
/** The factors of a window in full, each with its source. tides: where a tap on the tide goes. */
export const factorList = (w, place, tides = '') => `<ul class="factors">${w.factors.map((f) => { const [u, n] = (f.key === 'waves' && (place.kind === 'boat' || !/beach/.test(f.why)) ? SOURCE.wind : SOURCE[f.key] || SOURCE.wind)(place); return `<li><span class="mark g-${f.grade}" role="img" aria-label="${GRADE[f.grade] || ''}">${G[f.grade]}</span><div>${f.key === 'tide' && tides ? `<a class="totides" href="${esc(tides)}"><b>${esc(f.label)}: ${esc(f.value)}</b><span>Tide chart ›</span></a>` : `<b>${esc(f.label)}: ${esc(f.value)}${f.grade === 'skip' ? ', ignored' : ''}</b>`}<div class="small">${esc(f.why)} <a href="${esc(u)}" target="_blank" rel="noopener">${n}</a></div></div></li>`; }).join('')}</ul>`;
/** How far the forecasts reach, as three blocks with dates. */
export function reachBar(data, place) {
  const r = reach(data, place), beach = place.kind === 'beach', two = addDays(S.today, 1), known = [r.weather, beach ? r.waves : r.weather].filter(Boolean).sort()[0];
  if (!known) return '<p class="small mute">No weather forecast is loaded: only tides are known.</p>';
  const off = beach ? r.official : two;
  return `<div class="reach" role="img" aria-label="Official forecast to ${off ? dShort(off) : 'nothing'}, early forecast to ${dShort(known)}, then only the tide is known"><span class="s-official"><b>Official</b>${off ? `to ${dShort(off)}` : 'none'}</span><span class="s-early"><b>Early</b>to ${dShort(known)}</span><span class="s-tide"><b>Tide only</b>after that</span></div>`;
}
/** Warnings in full: tap to open, then a link to the source. */
export const warnList = (list, open = false) => list.map((w) => `<details class="warn-item" ${open ? 'open' : ''}><summary><i class="w-${w.type} ${w.serious ? 'serious' : ''}" aria-hidden="true">${W_GLYPH[w.type]}</i><b>${esc(w.name)}</b>${w.to ? `<span class="small mute">until ${esc(dShort(localDateString(w.to, TZ)))}</span>` : ''}</summary><p class="small">${esc(w.text)}</p><p class="small"><a href="${esc(w.url)}" target="_blank" rel="noopener">Open the source: ${esc(w.source)}</a> · ${suggest('warning', w.name)}</p></details>`).join('');

/** A pop-up. Another id opens on top of one that is already there. */
export function dialog(title, html, id = 'dlg') {
  const d = document.getElementById(id) || document.body.appendChild(Object.assign(document.createElement('dialog'), { id }));
  d.innerHTML = `<div class="row between"><h2 style="margin:0">${esc(title)}</h2><button class="btn" data-close aria-label="Close">✕</button></div>${html}`;
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); };
  if (!d.open) d.showModal();
  return d;
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-warn]'); if (!b) return; e.preventDefault(); e.stopPropagation(); dialog('Warnings', warnList(kept.get(b.dataset.warn) || [], true)); }, true);

document.addEventListener('click', (e) => { const b = e.target.closest('[data-sky]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const [lat, lon, d] = b.dataset.sky.split(','); dialog(`Sun and moon, ${dShort(d)}`, skyDetail(+lat, +lon, d), 'dlg2'); }, true);

// ---- suggestions ----
/** type: what, where, when, warning or general. Opens the issue form in .github/ISSUE_TEMPLATE, filled in with the page and item. */
export const suggest = (type, item, text = 'Suggest a change') => `<a class="small" target="_blank" rel="noopener" href="https://github.com/rlanzafame/fishing-conditions/issues/new?${new URLSearchParams({ template: `${type}.yml`, title: `[${type}] ${item}: `, about: item, page: location.hash.replace(/^#\/?/, '') || 'home' })}">${esc(text)}</a>`;

export const dayLink = (r) => link(r.activity.boat ? 'boat' : 'day', { place: r.place.id, act: r.activity.id, date: r.date, ...(r.alt ? { tide: r.windows[0].at } : {}) });

// ---- to the Tides page and back ----
const PAGE_NAMES = { home: 'Home', 'eval-where': 'Best Where', 'eval-when': 'Best When', day: 'the details' };
/** The Tides page for a place and day, with a button back to this page. w: the hours to show in the chart. */
export const tidesLink = (place, date, w = null) => link('tides', { place: place.id, date, ...(w ? { a: w.start, b: w.end } : {}), from: location.hash.replace(/^#\/?/, '').split('?')[0] || 'home' });
/** The button back, for under the title. Empty when the page was not opened from another one. */
export const backBar = (from) => (PAGE_NAMES[from] ? `<button class="backbar" data-backto="${from}"><span aria-hidden="true">‹</span> Back to ${PAGE_NAMES[from]}</button>` : '');
document.addEventListener('click', (e) => { const b = e.target.closest('[data-backto]'); if (!b) return; if (S.from === b.dataset.backto) history.back(); else location.hash = `#/${b.dataset.backto}`; });

// ---- more than one usable tide on a day ----
/** Buttons for the tides of a day, the shown one pressed. Empty when there is only one. */
export const tideSwitch = (shown, options) => (options && options.length > 1 ? `<div class="tsw" role="group" aria-label="High tides this day">${options.map((o) => { const w = o.windows[0]; return `<button data-tide="${w.at}" aria-pressed="${w.at === shown.windows[0].at}" aria-label="High tide ${t24(w.at)}, ${w.real.toFixed(1)} feet${w.dark ? ', in the dark' : ''}: ${esc(o.label)}${o.alt ? '' : ', best'}">${gmark(o)}<span><b class="num">▲ ${t24(w.at)}</b> <span class="num">${w.real.toFixed(1)} ft</span><small>${o.alt ? 'other' : 'best'}, ${w.dark ? 'dark' : 'daylight'}</small></span></button>`; }).join('')}</div>` : '');

// ---- distance ----
export const you = () => store.get('you', null);
/** Places are sorted from here until you set your location. */
const GOLDEN_GATE = { lat: 37.8199, lon: -122.4783 };
export const milesTo = (p) => (you() ? miles(you(), p) : null);
export const milesText = (p) => { const m = milesTo(p); return m == null ? '' : `${m < 10 ? m.toFixed(1) : Math.round(m)} mi`; };
export const directions = (p) => `<a target="_blank" rel="noopener" href="${/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? `https://maps.apple.com/?daddr=${p.lat},${p.lon}` : `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`}">Directions</a>`;

// ---- evaluation ----
export const evalDay = (place, activity, date, data) => Object.assign(evaluate({ place, activity: tuned(activity), date, data, boat: boat(), rules: S.D.rules.rules, now: S.D.now }), { miles: miles(you() || GOLDEN_GATE, place) });
export { alertUrl };

/** Load places a few at a time, calling `each` as they arrive, so long lists fill in instead of blocking. */
export async function loadPlaces(list, each = () => {}) {
  const out = new Map(), todo = [...list];
  await Promise.all(Array.from({ length: 5 }, async () => { while (todo.length) { const p = todo.shift(); out.set(p.id, await S.D.load(p)); each(out); } }));
  return out;
}

// ---- page frame ----
const TABS = [['home', 'home', IC.home, 'Home'], ['highlights', 'highlights', IC.star, 'Highlights'], ['tides', 'tides', IC.tide, 'Tides'], ['sea', 'sea', IC.sea, 'Sea'], ['rules', 'rules', IC.rules, 'Rules']];
export function frame(title, body, { tab = '', back = false, sub = '', actions = '', under = '' } = {}) {
  app.classList.toggle('sampled', S.D.sample);
  app.innerHTML = `<header class="top">${S.D.sample ? `<p class="sample" style="margin:0">Sample: ${esc(SAMPLES[S.D.mode])}</p>` : ''}<div>${back ? '<button class="back" aria-label="Back">‹</button>' : ''}<h1>${esc(title)}${sub ? `<small>${sub}</small>` : ''}</h1>${actions}</div>${under}</header>
    <main>${body}</main>
    <nav class="tabs">${TABS.map(([k, r, i, t]) => `<a href="#/${r}" ${tab === k ? 'aria-current="page"' : ''}>${i}${t}</a>`).join('')}</nav>`;
  const b = app.querySelector('.back');
  if (b) b.onclick = () => (history.length > 1 ? history.back() : (location.hash = '#/home'));
  return app.querySelector('main');
}
export const skeleton = (n = 4) => `<p class="mute small" role="status">Getting tides and forecasts…</p>${'<div class="skeleton"></div>'.repeat(n)}`;

/** The two fixed variables at the top of an evaluation page, each a link to change it. */
export function fixedBar(which) {
  const t = trip.get(), v = { what: `${ICON[t.what.id]} ${esc(t.what.name)}`, where: `${IC.pin} ${esc(t.where.name)}`, when: `${IC.cal} ${esc(rangeText(t.from, t.to))}` };
  return `<div class="fixed">${['what', 'where', 'when'].filter((k) => k !== which).map((k) => `<a href="#/${k}?back=eval-${which}">${v[k]}</a>`).join('')}</div>`;
}
/** Set a variable and go back to where the choice started. */
export function choose(o, p) { trip.set(o); location.hash = `#/${(p && p.get('back')) || 'home'}`; }

/** A plain note when something is missing or old. */
export function problems(list) {
  const errs = new Map(), old = list.find((d) => d.stale);
  for (const d of list) for (const [what, why] of d.errors) errs.set(what, why);
  return (errs.size ? `<div class="card warn"><h3>Some information is missing</h3><p class="small">${esc([...errs.keys()].join(', '))} could not be loaded. Anything that depends on it says “Not known”.</p><button class="btn" data-retry>Try again</button></div>` : '')
    + (old ? `<div class="card warn"><h3>The forecast is old</h3><p class="small">It was last updated ${Math.round((S.D.now - old.updated) / 36e5)} hours ago, so it is not used. Check the official forecast before you go.</p><button class="btn" data-retry>Try again</button></div>` : '');
}
export const wireRetry = (m) => m.querySelectorAll('[data-retry]').forEach((b) => { b.onclick = () => location.reload(); });
export const seg = (name, list, on) => `<div class="seg" role="group" aria-label="${esc(name)}">${list.map(([k, t]) => `<button data-seg="${k}" aria-pressed="${k === on}">${esc(t)}</button>`).join('')}</div>`;
export const wireSeg = (m, f) => m.querySelectorAll('[data-seg]').forEach((b) => { b.onclick = () => f(b.dataset.seg); });
export { addDays, clock, t24, skyLine, DARK };
