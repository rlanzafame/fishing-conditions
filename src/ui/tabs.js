// The tabs beside Home: Highlights, Tides, Sea and Rules. They start from the chosen trip and look around it.

import { S, esc, trip, places, placeOf, link, frame, skeleton, loadPlaces, evalDay, problems, wireRetry, warnList, ICON, SKIFF, IC, gchip, dShort, dDow, dNum, dMd, dayName, rangeText, span, addDays, datesOf, daysBetween, dayLink, suggest, seg, wireSeg, clock, skyLine, backBar, gear, ownNote } from './kit.js';
import { compare, warningsFor } from '../evaluate.js';
import { dayBounds, TZ } from '../verdict.js';
import { at } from '../nws.js';
import { sunTimes } from '../sun.js';
import { moonPhasesAround } from '../moon.js';
import { localDateString } from '../time.js';
import { tideChart, wireChart } from './charts.js';
import { dayNav, wireDayNav, wavesCard, forecaster, ruleGroups, placeRules } from './day.js';
import { rulesFor, whereText } from '../rules.js';
import { seasonBar } from './home.js';
import { openChip } from './pick.js';
import { usable } from './best.js';
import { moonIcon } from './sky.js';

const tripLine = (t) => `<div class="fixed"><a href="#/what">${ICON[t.what.id]} ${esc(t.what.short)}</a><a href="#/where">${IC.pin} ${esc(t.where.name)}</a><a href="#/when">${IC.cal} ${esc(rangeText(t.from, t.to))}</a></div>`;

// ---- Highlights ----

export async function highlights(p) {
  const t = trip.get(), dates = t.dates.slice(0, 14), list = places();
  const m = frame('Highlights', `${tripLine(t)}<p class="small mute" id="prog" role="status">Getting forecasts…</p>${skeleton(3)}`, { tab: 'highlights' });
  const got = await loadPlaces(list, (o) => { const e = m.querySelector('#prog'); if (e) e.textContent = `Checked ${o.size} of ${list.length} places…`; });
  if (p.turn !== S.turn) return;
  const item = (icon, title, text, to, extra = '') => `<${to ? `a href="${to}"` : 'section'} class="card hl"><span class="icon" aria-hidden="true">${icon}</span><span class="grow"><b>${title}</b><span class="small">${text}</span>${extra}</span></${to ? 'a' : 'section'}>`;
  // best of every activity, over all places
  const best = S.D.activities.map((a) => {
    const l = list.filter((x) => x.activities.includes(a.id)).flatMap((x) => dates.map((d) => evalDay(x, a, d, got.get(x.id)))).sort(compare), b = l[0];
    if (!b || !usable(b)) return item(ICON[a.id], esc(a.name), b && b.warnings.some((w) => w.serious) ? 'No good day: warnings or closures everywhere.' : 'No good day at any place.', '');
    const n = new Set(l.filter((r) => r.date === b.date && usable(r)).map((r) => r.place.id)).size, w = b.windows[0];
    return item(ICON[a.id], `${esc(a.short)}: ${dayName(b.date)} at ${esc(b.place.name)}`, `${span(w.start, w.end)}${n > 1 ? `. ${n - 1} other ${n === 2 ? 'place' : 'places'} could work that day` : ''}`, dayLink(b), `<span>${gchip(b)}</span>`);
  });
  const around = [];
  // the lowest daylight tide
  const flats = list.filter((x) => x.activities.includes('horseneck') && got.get(x.id).hilo); let low = null;
  for (const x of flats) for (const d of dates) { const [a, b] = dayBounds(d), s = sunTimes(d, x.lat, x.lon), g = got.get(x.id); for (const r of g.hilo) if (r[2] === 'L' && r[0] >= a && r[0] < b && r[0] > s.rise && r[0] < s.set) { const v = r[1] + (g.offset ? g.offset.at(r[0]) : 0); if (!low || v < low.v) low = { v, t: r[0], d, x }; } }
  if (low) around.push(item('≋', `Lowest daylight tide: ${dayName(low.d)}`, `About ${low.v < 0 ? '−' : ''}${Math.abs(low.v).toFixed(1)} ft at ${clock(low.t)}, ${esc(low.x.name)}`, link('lowtide', { place: low.x.id, act: 'horseneck' })));
  // calmest and roughest day over the beaches, in daylight
  const beach = list.filter((x) => x.kind === 'beach' && got.get(x.id).fx.beach), sizes = dates.map((d) => { const [a, b] = dayBounds(d), v = beach.map((x) => got.get(x.id).fx.beach.steps.filter((s) => s.t >= a + 6 * 36e5 && s.t < b - 6 * 36e5)).filter((l) => l.length >= 3).map((l) => Math.max(...l.map((s) => s.surf))); return v.length >= beach.length / 2 && v.length ? { d, v: v.sort((x, y) => x - y)[v.length >> 1] } : null; }).filter(Boolean);
  if (sizes.length > 1) { const s = [...sizes].sort((a, b) => a.v - b.v), lo = s[0], hi = s.at(-1); around.push(item(IC.sea, `Calmest surf: ${dayName(lo.d)}`, `About ${Math.round(lo.v)} ft at a typical beach. Roughest: ${dayName(hi.d)}, about ${Math.round(hi.v)} ft. Forecast to ${dShort(sizes.at(-1).d)}.`, '#/sea')); }
  const mo = moonPhasesAround(dayBounds(t.from)[0]).next;
  if (mo && localDateString(mo.t, TZ) <= addDays(t.to, 3)) around.push(item(moonIcon(mo.phase / 4), `${esc(mo.name)} ${dShort(localDateString(mo.t, TZ))}`, 'High and low tides are more extreme within a few days of a full or new moon.', '#/tides'));
  // rules that change soon
  for (const r of S.D.rules.rules) if (r.from && r.from > S.today && daysBetween(S.today, r.from) <= 45) around.push(item('📅', `Changes ${dShort(r.from)}`, `${esc(r.text)} ${r.where ? `Applies to: ${esc(whereText(r.where))}.` : ''}`, '#/rules'));
  // official warnings, one line each with the places they touch
  const [a, b] = [dayBounds(t.from)[0], dayBounds(t.to)[1]], warns = new Map();
  for (const x of list) for (const w of warningsFor({ place: x, activity: null, date: t.from, a, b, data: got.get(x.id) })) if (w.type === 'danger') { const k = w.name; if (!warns.has(k)) warns.set(k, { ...w, at: [] }); warns.get(k).at.push(x.name); }
  const W = [...warns.values()].map((w) => ({ ...w, text: `${w.text} Applies to: ${w.at.length > 6 ? `${w.at.slice(0, 5).join(', ')} and ${w.at.length - 5} more` : w.at.join(', ')}.` }));
  const n = frame('Highlights', `${tripLine(t)}${ownNote()}${problems([...got.values()])}${W.length ? `<h2>Warnings</h2><section class="card">${warnList(W)}</section>` : ''}<h2>Best of everything, ${esc(rangeText(dates[0], dates.at(-1)))}</h2>${best.join('')}${around.length ? `<h2>Worth knowing</h2>${around.join('')}` : ''}${t.dates.length > 14 ? '<p class="small mute">Only the first 14 days are searched.</p>' : ''}`, { tab: 'highlights', actions: gear() });
  wireRetry(n);
}

// ---- Tides ----

export async function tides(p) {
  const t = trip.get(), place = placeOf(p.get('place')) || t.where, date = p.get('date') || t.from;
  // opened from an answer: keep the way back, also after changing the day or place here, and show the hours it was about
  const from = p.get('from') || '', under = backBar(from), keep = from ? { from, a: p.get('a') || '', b: p.get('b') || '' } : {}, [a0, b0] = dayBounds(date), win = +p.get('a') >= a0 && +p.get('a') < b0 && +p.get('b') > 0 ? { start: +p.get('a'), end: +p.get('b') } : null;
  frame('Tides', skeleton(3), { tab: 'tides', under });
  const others = [...new Map(S.D.builtIn.map((x) => [x.tide, x])).values()].filter((x) => x.tide !== place.tide);
  const [d, ...more] = await Promise.all([S.D.load(place), ...others.map((x) => S.D.hilo(x.tide))]);
  if (p.turn !== S.turn) return;
  const s = sunTimes(date, place.lat, place.lon), first = addDays(t.from, -3) < S.today ? S.today : addDays(t.from, -3), last = addDays(t.to > addDays(t.from, 20) ? addDays(t.from, 20) : t.to, 4);
  const turns = (hilo, x, off) => { const [a, b] = dayBounds(x); return hilo.filter((r) => r[0] >= a && r[0] < b).map((r) => ({ t: r[0], v: r[1] + (off ? off.at(r[0]) : 0), hi: r[2] === 'H' })); };
  const cell = (r, sun) => `<td class="${r.t < sun.rise || r.t > sun.set ? 'darkcell' : ''}"><span aria-label="${r.hi ? 'high' : 'low'}">${r.hi ? '▲' : '▽'}</span> ${clock(r.t)}<br><span class="${r.hi ? '' : 'b'}">${r.v.toFixed(1)}</span></td>`;
  const table = !d.hilo ? '' : `<div class="scroll" tabindex="0"><table class="plain tt">${datesOf(first, last).map((x) => { const sun = sunTimes(x, place.lat, place.lon); return `<tr class="${x >= t.from && x <= t.to ? 'mine' : ''}"><th><a data-stay href="${link('tides', { place: place.id, date: x, ...keep })}">${dDow(x)} ${dNum(x)}</a></th>${turns(d.hilo, x, d.offset).map((r) => cell(r, sun)).join('')}</tr>`; }).join('')}</table></div>`;
  const cmp = [[place, d.hilo], ...others.map((x, i) => [x, more[i].value])].filter((x) => x[1]).sort((a, b) => b[0].lat - a[0].lat);
  const m = frame('Tides', `${tripLine(t)}<label class="field"><span>Place</span><select id="place">${places().map((x) => `<option value="${esc(x.id)}" ${x === place ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>${dayNav(date)}${problems([d])}
    <section class="card">${d.hilo ? tideChart({ date, hilo: d.hilo, offset: d.offset, sun: s, limit: null, win, now: S.D.now }) : '<p class="mute">Tides could not be loaded.</p>'}${win ? `<p class="small">Blue: your hours, ${span(win.start, win.end)}.</p>` : ''}<p class="small mute">${esc(place.tideName)}. </p>${skyLine(place, date)}</section>
    <a class="card hl" href="${link('lowtide', { act: t.what.tideMax != null ? t.what.id : 'horseneck' })}"><span class="icon" aria-hidden="true">🐚</span><span class="grow"><b>Find a low tide</b><span class="small">For clams and mussels, months ahead</span></span></a>
    ${table ? `<h2>Around your dates</h2><section class="card">${table}<p class="small mute">Your dates are marked. ▲ high, ▽ low, in feet${d.offset ? ', with the measured sea level added' : ''}. Gray: in the dark.</p></section>` : ''}
    <h2>Other places, ${dShort(date)}</h2><section class="card"><div class="scroll" tabindex="0"><table class="plain tt">${cmp.map(([x, h]) => `<tr class="${x === place ? 'mine' : ''}"><th>${esc(x.tideName)}</th>${turns(h, date).map((r) => cell(r, s)).join('')}</tr>`).join('')}</table></div><p class="small mute">From the tide table, north at the top.</p></section>`, { tab: 'tides', under });
  wireRetry(m); wireDayNav(m, 'tides', new URLSearchParams({ place: place.id, ...keep }), date);
  m.querySelectorAll('[data-stay]').forEach((x) => { x.onclick = (e) => { e.preventDefault(); location.replace(x.getAttribute('href')); }; });
  if (d.hilo) wireChart(m, d);
  m.querySelector('#place').onchange = (e) => location.replace(link('tides', { place: e.target.value, date, ...keep }));
}

// ---- Sea ----

const KINDS = { waves: ['Waves', 'ft', 'Highest waves near the beach in daylight, before they break. CDIP model.'], surf: ['Surf', 'ft', 'Highest breaking waves in daylight, worked out from the CDIP model.'], seas: ['Offshore', 'ft', 'Highest waves in open water in daylight. National Weather Service.'], wind: ['Wind', 'kt', 'Strongest wind in daylight, in knots. National Weather Service.'] };
export async function sea(p) {
  const t = trip.get(), all = places(), start = t.from > addDays(S.today, 6) ? S.today : t.from, dates = datesOf(start, addDays(start, 6));
  let kind = p.get('kind') || 'waves';
  const boatTo = all.find((x) => x.id === t.where.id && x.kind === 'boat') || all.find((x) => x.kind === 'boat');
  const m = frame('Sea', `${tripLine(t)}<a class="card hl" href="${link('boat', { place: boatTo.id, date: start })}"><span class="icon" aria-hidden="true">${SKIFF}</span><span class="grow"><b>Can we take the boat?</b><span class="small">Hour by hour for ${esc(boatTo.name)} and others</span></span></a><div id="mine"></div><h2>All places, ${esc(rangeText(dates[0], dates[6]))}</h2>${seg('Show', Object.entries(KINDS).map(([k, v]) => [k, v[0]]), kind)}<p class="small mute" id="prog" role="status">Getting forecasts…</p><div id="out">${'<div class="skeleton"></div>'.repeat(2)}</div>`, { tab: 'sea' });
  const d = await S.D.load(t.where);
  if (p.turn !== S.turn) return;
  const sel = t.from >= dates[0] && t.from <= dates[6] ? t.from : dates[0], s = sunTimes(sel, t.where.lat, t.where.lon), waves = t.where.kind !== 'harbor' && t.where.beach ? wavesCard(t.where, d, sel, [s.rise, s.set]) : null;
  m.querySelector('#mine').innerHTML = `${problems([d])}<h2>${esc(t.where.name)}, ${dShort(sel)}</h2>${waves ? waves.html : '<p class="card">Protected water: waves are not forecast here.</p>'}${forecaster(d)}`;
  wireRetry(m); if (waves) waves.wire(m);
  let got = new Map();
  const value = (x, day) => {
    const g = got.get(x.id), u = sunTimes(day, x.lat, x.lon), top = (l) => (l.length ? Math.max(...l) : null);
    if (kind === 'waves' || kind === 'surf') return top(((g.fx.beach && g.fx.beach.steps) || []).filter((q) => q.t >= u.rise - 36e5 && q.t <= u.set + 36e5).map((q) => (kind === 'surf' ? q.surf : q.hs)));
    const rows = kind === 'wind' ? g.fx.grid && g.fx.grid.wind : x.sheltered ? null : ((x.kind === 'boat' ? g.fx.grid : g.fx.seaGrid) || {}).seas, l = [];
    for (let q = u.rise; q < u.set; q += 36e5) { const v = at(rows, q); if (v != null) l.push(v); }
    return top(l);
  };
  const max = { waves: 10, surf: 14, seas: 14, wind: 25 };
  const draw = () => {
    m.querySelectorAll('[data-seg]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.seg === kind));
    const l = all.filter((x) => got.has(x.id) && (kind === 'wind' || (kind === 'seas' ? x.kind !== 'harbor' && !x.sheltered : x.beach))).filter((x) => !(kind === 'surf' && x.kind === 'boat')).sort((a, b) => b.lat - a.lat);
    if (!l.length) return;
    m.querySelector('#out').innerHTML = `<div class="gridwrap" tabindex="0"><table class="evgrid heat"><thead><tr><th></th>${dates.map((x) => `<th>${dDow(x)}<br>${dNum(x)}</th>`).join('')}</tr></thead>${l.map((x) => `<tr class="${x === t.where ? 'mine' : ''}"><th>${esc(x.name)}</th>${dates.map((q) => { const v = value(x, q); return `<td style="--h:${v == null ? 0 : Math.round(Math.min(1, v / max[kind]) * 70)}%">${v == null ? '–' : Math.round(v)}</td>`; }).join('')}</tr>`).join('')}</table></div><p class="small mute">${KINDS[kind][2]} In ${KINDS[kind][1] === 'ft' ? 'feet' : 'knots'}; darker is more. A dash means no forecast.</p>`;
  };
  wireSeg(m, (v) => { kind = v; draw(); });
  await loadPlaces(all, (o) => { if (p.turn !== S.turn) return; got = o; m.querySelector('#prog').textContent = o.size < all.length ? `Checked ${o.size} of ${all.length} places…` : ''; if (o.size === all.length || o.size % 6 === 0) draw(); });
}

// ---- Rules ----

export function rules(p) {
  const open = new Set(p.kept && p.kept.open); // the kinds of catch start closed; going back shows them as they were left
  S.save = () => ({ open: [...open] });
  const t = trip.get(), R = S.D.rules, age = daysBetween(R.checked, S.today), old = age > R.staleDays;
  const acts = S.D.activities.filter((a) => !a.boat), own = S.D.builtIn.filter((x) => x.closed || x.hours || x.caution);
  const of = (topics) => rulesFor(R.rules, { topics, since: S.today });
  const z = R.areas.zone3;
  const m = frame('Rules', `<section class="card ${old ? 'warn' : ''}"><p style="margin:0">Checked by Claude, ${dShort(R.checked)}${old ? `, <b>${age} days ago. Check the official pages.</b>` : ', from official pages. Rules can change any day.'}</p></section>
    <section class="card" id="zones"><h2>Where a rule applies</h2><p>Some rules cover all of California, others only a part of the coast, a county or one beach. ${IC.pin} shows where each rule applies.</p><p>Every place that comes with the app is in <b>${esc(z.name)}</b>, ${esc(z.text)}. For a trip elsewhere, check the rules there: they can differ. <a href="https://wildlife.ca.gov/Fishing/Ocean/Regulations/Fishing-Map/san-francisco" target="_blank" rel="noopener">CDFW: rules for this region</a></p><p class="small"><a href="${link('day', { place: t.where.id, act: t.where.activities.includes(t.what.id) ? t.what.id : t.where.activities[0], date: t.from, to: 'rules' })}">Only the rules for ${esc(t.where.name)}, ${dMd(t.from)}</a></p></section>
    <h2>Seasons</h2><section class="card">${acts.map((a) => `<div class="srow"><span class="row between"><button class="jumpto" data-jump="r-${a.id}" aria-label="${esc(a.short)}: go to the rules"><b>${ICON[a.id]} ${esc(a.short)}</b><span class="arrow" aria-hidden="true">↓</span></button>${openChip(a, t.from)}</span>${seasonBar(a, t.from)}</div>`).join('')}<p class="small mute">For the places that come with the app. Filled months are open for all or part of the month. The outlined month is ${dShort(t.from).split(', ')[1].split(' ')[0]}, the start of your dates.</p></section>
    <h2>Rules by species</h2>${acts.map((a) => `<details class="card fold" id="r-${a.id}" ${open.has(a.id) ? 'open' : ''}><summary><span aria-hidden="true">${ICON[a.id]}</span> ${esc(a.name)}</summary>${ruleGroups(of(a.topics.filter((x) => x !== 'shellfish')))}<p class="small"><a href="${link('sheet', { act: a.id })}">Data sheet</a> · ${suggest('what', `${a.name}: rules`)}</p></details>`).join('')}
    <h2>Clams and mussels: health warnings</h2><section class="card">${ruleGroups(of(['shellfish']))}</section>
    <h2>Protected areas</h2><section class="card">${ruleGroups(of(['place']))}<p class="small mute">The maps show these areas. Read the signs on site.</p></section>
    <h2>Single places</h2><section class="card">${own.map((x) => `<div class="rgroup"><h3 class="rwhere">${IC.pin}<span>${esc(x.name)}</span></h3>${placeRules(x)}</div>`).join('')}<p class="small mute">For the other places the app has no hours or closures of their own. That does not mean there are none.</p></section>`, { tab: 'rules' });
  for (const a of acts) { const d = m.querySelector(`#r-${a.id}`); d.ontoggle = () => { if (d.open) open.add(a.id); else open.delete(a.id); }; }
  // the arrow opens the rules of that species and goes there
  m.querySelectorAll('[data-jump]').forEach((b) => { b.onclick = () => {
    const d = m.querySelector(`#${b.dataset.jump}`); d.open = true;
    d.querySelector('summary').focus({ preventScroll: true });
    d.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }; });
}
