// A day at a place, and the boat check: every number behind an answer, with links to the sources.

import { S, esc, store, placeOf, actOf, limitOf, places, boat, trip, link, frame, skeleton, problems, wireRetry, dLong, dShort, span, compass, ICON, G, stageTag, stageText, evalDay, warnList, warnText, factorList, tideSwitch, tidesLink, suggest, directions, milesText, choose, addDays, clock, skyLine, gear, ownNote, dMd, IC, daysBetween } from './kit.js';
import { rulesFor, byArea, whereText, covered } from '../rules.js';
import { fields, say } from '../prefs.js';
import { assessBoat, boatReasons, dayBounds, WORDS, TZ, worst } from '../verdict.js';
import { warningsFor } from '../evaluate.js';
import { at } from '../nws.js';
import { sunTimes } from '../sun.js';
import { moonPhasesAround } from '../moon.js';
import { localDateString, fmtDuration } from '../time.js';
import { tideChart, wireChart, wavesChart, wireWaves } from './charts.js';
import { stepAt, officialSurf, waveInsights } from '../waves.js';

const GLYPH = { good: '✓', caution: '!', no: '✕', unknown: '?' };
export const mark = (v) => `<span class="mark ${v}" role="img" aria-label="${WORDS[v]}">${GLYPH[v]}</span>`;
export const chip = (v, word = WORDS[v]) => `<span class="chip ${v}"><i aria-hidden="true">${GLYPH[v]}</i>${esc(word)}</span>`;
/** A part that folds and stays the way it was left. */
export const fold = (key, title, html, open = true) => `<details class="card fold" data-fold="${key}" ${store.get('folds', {})[key] ?? open ? 'open' : ''}><summary>${title}</summary>${html}</details>`;
export const wireFolds = (m) => m.querySelectorAll('[data-fold]').forEach((d) => { d.ontoggle = () => store.set('folds', { ...store.get('folds', {}), [d.dataset.fold]: d.open }); });

export const dayNav = (date) => `<div class="daynav"><button class="btn" data-go="-1" aria-label="Day before" ${date <= S.today ? 'disabled' : ''}>‹</button><b>${dLong(date)}${date === S.today ? ' (today)' : ''}</b><button class="btn" data-go="1" aria-label="Next day">›</button></div>`;
export function wireDayNav(m, page, p, date) { m.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { const n = new URLSearchParams(p); n.set('date', addDays(date, +b.dataset.go)); location.replace(`#/${page}?${n}`); }; }); }

const R_ICON = { ok: '•', note: '!', closed: '✕' };
const src = (r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.source)}</a>`;
/** One rule as a line. */
export const ruleLine = (r) => `<p>${R_ICON[r.level]} ${r.from && r.from > S.today ? `<b>From ${dMd(r.from)}:</b> ` : ''}${esc(r.text)} ${src(r)}</p>`;
/** Rules in groups, each under the area it applies to. */
export function ruleGroups(list) {
  const groups = byArea(list), far = groups.filter((g) => g.where && g.where.away), html = (l) => l.map((g) => `<div class="rgroup"><h3 class="rwhere">${IC.pin}<span>${esc(whereText(g.where))}</span></h3>${g.list.map(ruleLine).join('')}</div>`).join('');
  return html(groups.filter((g) => !far.includes(g))) + (far.length ? `<details class="small"><summary>Other limits far from here: ${esc(far.map((g) => g.where.name).join(', '))}</summary>${html(far)}</details>` : '');
}
/** Rules of one place only: not allowed, posted hours, a danger nearby. */
export const placeRules = (x) => [...Object.entries(x.closed || {}).map(([k, c]) => `<p class="small">✕ <b>${esc(actOf(k).short)} not allowed:</b> ${esc(c.text)} ${src(c)}</p>`),
  ...(x.hours ? [`<p class="small">${x.hours.firm ? '!' : '•'} ${esc(x.hours.text)} ${src(x.hours)}</p>`] : []), ...(x.caution ? [`<p class="small">! ${esc(x.caution.text)} ${src(x.caution)}</p>`] : [])].join('');

/** The rules that apply at this place on this day, each with the area it covers. */
export function rulesCard(topics, date, place) {
  const R = S.D.rules, list = rulesFor(R.rules, { topics: [...topics, 'place'], place, date }), own = placeRules(place);
  const age = daysBetween(R.checked, S.today), old = age > R.staleDays;
  return `<details class="card ${old ? 'warn' : ''}" id="rules" ${/[?&]to=rules/.test(location.hash) ? 'open' : ''}><summary>Rules at this place</summary>${covered(R, place) ? '' : `<p>! <b>The app’s rules were checked only for the coast ${esc(R.coversText)}.</b> Look up the rules for this place yourself.</p>`}${own ? `<div class="rgroup"><h3 class="rwhere">${IC.pin}<span>${esc(place.name)}</span></h3>${own}</div>` : ''}${ruleGroups(list)}<p class="small mute">Checked ${dShort(R.checked)}${old ? `, ${age} days ago. <b>Check the official pages.</b>` : '. Rules can change any day.'} <a href="#/rules">All rules</a></p></details>`;
}

/** The NOAA coastal marine forecast as written. */
export function forecaster(d) {
  return d.marine ? `<details class="card"><summary>Coastal marine forecast, in the forecaster’s words</summary>${d.marine.headlines.map((h) => `<p><b>${esc(h)}</b></p>`).join('')}${d.marine.periods.map((x) => `<p class="small"><b>${esc(x.name)}</b> ${esc(x.text)}</p>`).join('')}<p class="small mute">National Weather Service coastal marine forecast, issued ${dShort(localDateString(d.marine.issued, TZ))} ${clock(d.marine.issued)}.</p></details>` : '';
}

/** Waves at the beach and offshore side by side: what they mean together, the week, and the day in numbers. */
export function wavesCard(place, d, date, span) {
  const boating = place.kind === 'boat', beach = d.fx.beach, sea = place.kind === 'boat' && !place.sheltered ? d.fx.grid : d.fx.seaGrid;
  const where = place.beach && place.beach.near ? place.beach.near : place.name, [t0] = dayBounds(date);
  const start = date > addDays(S.today, 6) ? date : S.today, dates = Array.from({ length: 7 }, (_, i) => addDays(start, i));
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

export async function day(p) {
  const t = trip.get(), place = placeOf(p.get('place')) || t.where, date = p.get('date') || t.from;
  const a = actOf(p.get('act')) || (place.activities.includes(t.what.id) ? t.what : actOf(place.activities[0]));
  if (a.boat) { location.replace(link('boat', { place: place.id, date })); return; }
  frame(place.name, skeleton(3), { back: true });
  const [d, cur] = await Promise.all([S.D.load(place), place.current ? S.D.current(place.current) : null]);
  if (p.turn !== S.turn) return;
  const best = evalDay(place, a, date, d), r = (best.options || []).find((o) => o.windows[0].at === +p.get('tide')) || best, w = r.windows[0], s = sunTimes(date, place.lat, place.lon), limit = limitOf(a);
  const [t0, t1] = dayBounds(date), g = d.fx.grid;
  const verdict = { good: 'This could be a good day.', ok: 'It could work. Look at the reasons.', poor: 'Not worth it, going by the limits.', no: 'Not this day: see the warnings.', tide: 'The tide works. The weather is not known yet.', unknown: 'There is not enough information.', none: date === S.today ? 'No suitable tide is left today.' : 'No suitable tide this day.' }[r.grade];
  const moon = moonPhasesAround(t0 + 12 * 36e5);
  const moonText = moon.prev && moon.next ? (moon.prev.t >= t0 ? `${moon.prev.name} today` : moon.next.t < t1 ? `${moon.next.name} today` : `${moon.next.name} ${dShort(localDateString(moon.next.t, TZ))}`) : '';
  const blocks = []; for (let t = t0 + 6 * 36e5; t <= t0 + 18 * 36e5; t += 3 * 36e5) blocks.push(t);
  const cell = (f, t, u = '') => { const v = at(g && g[f], t); return v == null ? '–' : `${Math.round(v)}${u}`; };
  const hasWx = g && blocks.some((t) => at(g.wind, t) != null);
  const wx = hasWx ? `<table class="plain"><thead><tr><th></th>${blocks.map((t) => `<th>${clock(t)}</th>`).join('')}</tr></thead><tr><th>Wind, kt</th>${blocks.map((t) => `<td>${cell('wind', t)}</td>`).join('')}</tr><tr><th>Gusts, kt</th>${blocks.map((t) => `<td>${cell('gust', t)}</td>`).join('')}</tr><tr><th>From</th>${blocks.map((t) => `<td>${compass(at(g.windDir, t)) || '–'}</td>`).join('')}</tr><tr><th>Air, °F</th>${blocks.map((t) => `<td>${cell('temp', t)}</td>`).join('')}</tr><tr><th>Rain</th>${blocks.map((t) => `<td>${cell('rain', t, '%')}</td>`).join('')}</tr></table>` : `<p class="mute">${d.stale ? 'The forecast is too old to show.' : d.errors.length ? 'Could not be loaded.' : 'Forecasts reach about a week ahead. Come back closer to the day.'}</p>`;
  const waves = place.kind === 'beach' ? wavesCard(place, d, date, w ? [w.start, w.end] : [s.rise, s.set]) : null;
  const ev = cur && cur.value ? cur.value.filter((c) => c.t >= t0 && c.t < t1) : [];
  const dir = d.hilo ? d.hilo.filter((x) => x[0] >= t0 && x[0] < t1) : [];
  const current = `<section class="card"><h2>Current</h2>${ev.length ? `<table class="plain">${ev.map((c) => `<tr><td>${clock(c.t)}</td><td>${{ slack: 'Slack (turning)', flood: 'Flood, coming in', ebb: 'Ebb, going out' }[c.type] || esc(c.type)}</td><td>${c.type === 'slack' ? '' : `${c.kt.toFixed(1)} kt`}</td></tr>`).join('')}</table><p class="small mute">Predicted at the ${esc(place.currentName)}. Weaker close to the beach.</p>` : `<p>${dir.map((x) => `${x[2] === 'H' ? 'Going out from' : 'Coming in from'} ${clock(x[0])}`).join('<br>') || 'Not available.'}</p><p class="small mute">NOAA has no current speeds near here. These are the times the tide turns.</p>`}</section>`;
  const others = place.activities.length > 1 ? `<label class="field"><span>Trip</span><select id="act">${place.activities.map((x) => `<option value="${x}" ${x === a.id ? 'selected' : ''}>${esc(actOf(x).name)}</option>`).join('')}</select></label>` : `<p class="mute">${ICON[a.id]} ${esc(a.name)}${milesText(place) ? `, ${milesText(place)} away` : ''}</p>`;
  const tide = `<section class="card"><h2>Tide</h2>${d.hilo ? tideChart({ date, hilo: d.hilo, offset: d.offset, sun: s, limit: a.tideMax != null ? limit : null, win: w || null, now: S.D.now }) : '<p class="mute">Tides could not be loaded.</p>'}<p class="small mute">${esc(place.tideName)}. ${place.notes.map(esc).join(' ')}</p></section>`;
  const m = frame(place.name, `${others}${dayNav(date)}${ownNote(a)}${problems([d])}${tideSwitch(r, best.options)}
    <section class="verdict g-${r.grade}"><div class="big"><span class="mark g-${r.grade}" aria-hidden="true">${G[r.grade]}</span>${esc(r.label)}</div><p>${verdict}</p>
      ${w ? `<p class="num"><b>${span(w.start, w.end)}</b>${a.windows ? `, high tide ${clock(w.at)}` : ''}</p>` : ''}${w && a.arrive ? `<p class="small">Try to arrive by <b>${clock(Math.max(w.at - a.arrive * 60e3, s.civil[0]))}</b>.</p>` : ''}
      <p class="small">${w ? `${stageTag(r)} ${esc(stageText(r, d).replace(/^(Early forecast|Only the tide is known)\. /, ''))}` : ''}</p></section>
    ${r.warnings.length ? fold('warnings', `Warnings ${warnText(r.warnings)}`, warnList(r.warnings)) : ''}
    ${w ? fold('why', 'Why', factorList(w, place, tidesLink(place, date, w)) + `<p class="small mute">${esc(a.sheet.numbers)} <a href="${link('sheet', { act: a.id })}">All limits and sources</a></p>`) : ''}
    <div class="two"><a class="btn center" href="${link('eval-when', { act: a.id, place: place.id })}">Calendar</a><button class="btn" id="use">Select this trip</button></div>
    ${waves ? waves.html + forecaster(d) : ''}${tide}<section class="card"><h2>Weather</h2>${wx}${d.updated && !d.stale && hasWx ? `<p class="small mute">National Weather Service, updated ${fmtDuration(S.D.now - d.updated)} ago.</p>` : ''}</section>
    <section class="card"><h2>Light</h2><table class="plain"><thead><tr><th></th><th>Morning</th><th>Evening</th></tr></thead>${[['Sun', [s.rise, s.set]], ['Civil twilight', s.civil], ['Nautical', s.nautical], ['Astronomical', s.astro]].map(([n, [x, y]]) => `<tr><th>${n}</th><td>${clock(x)}</td><td>${clock(y)}</td></tr>`).join('')}</table>${skyLine(place, date)}<p class="small mute">${moonText}</p></section>
    ${current}${rulesCard(a.topics, date, place)}<p>${directions(place)} · ${suggest('where', place.name, 'Suggest a change to this place')}</p><p class="small mute">For planning only. Check the <a href="https://www.weather.gov/mtr/" target="_blank" rel="noopener">official forecast</a> and look at the water before you go.</p>`, { back: true, actions: gear(a) });
  wireRetry(m); wireFolds(m); wireDayNav(m, 'day', p, date);
  m.querySelectorAll('[data-tide]').forEach((b) => { b.onclick = () => location.replace(link('day', { ...Object.fromEntries(p), tide: b.dataset.tide })); });
  if (d.hilo) wireChart(m, d);
  if (waves) waves.wire(m);
  m.querySelector('#use').onclick = () => choose({ what: a.id, where: place.id, from: date, to: date });
  const sel = m.querySelector('#act'); if (sel) sel.onchange = () => location.replace(link('day', { place: place.id, act: sel.value, date }));
}

// ---- boat check ----

const BOAT_ROWS = [['wind', 'Wind, kt'], ['gust', 'Gusts, kt'], ['chop', 'Chop, ft'], ['seas', 'Seas, ft'], ['period', 'Period, s'], ['vis', 'See, nm']];
const REASON = { wind: 'wind', gust: 'gusts', chop: 'wind chop', seas: 'wave height', steep: 'short, steep waves', vis: 'poor visibility', hazard: 'an official warning' };

export async function boatPage(p) {
  const list = places().filter((x) => x.kind === 'boat'), t = trip.get(), place = list.find((x) => x.id === (p.get('place') || t.where.id)) || list[0], date = p.get('date') || t.from;
  frame('Can we take the boat?', skeleton(3), { back: true, tab: 'sea' });
  const d = await S.D.load(place);
  if (p.turn !== S.turn) return;
  const b = boat(), r = assessBoat({ place, boat: b, date, hilo: d.hilo, fx: d.fx, now: S.D.now });
  const reasons = boatReasons(r), words = (v) => reasons.filter((x) => x.verdict === v).map((x) => REASON[x.key]);
  const join = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || '');
  const verdict = r.over ? 'Less than 3 hours of daylight are left today.' : r.verdict === 'good' ? `Best ${span(...r.run)}.` : r.verdict === 'caution' ? `Possible ${span(...r.run)}, with care: ${join(words('caution')) || 'conditions change during the day'}.` : r.verdict === 'no' ? `Stay in: ${join(words('no')) || 'no safe stretch of 3 hours'}.` : d.stale ? 'The forecast is too old to use.' : d.errors.length ? 'The forecast could not be loaded.' : 'Forecasts reach about 5 to 7 days ahead.';
  const gradeKey = { period: 'steep' };
  const any = r.hours.some((h) => h.values.wind != null);
  const tbl = any ? `<div class="scroll" tabindex="0"><table class="hours"><thead><tr><th></th>${r.hours.map((h) => `<th>${clock(h.t)}</th>`).join('')}</tr></thead><tr><th>Overall</th>${r.hours.map((h) => `<td class="${h.verdict}" aria-label="${WORDS[h.verdict]}">${GLYPH[h.verdict]}</td>`).join('')}</tr>
    ${BOAT_ROWS.filter(([k]) => !(place.sheltered && ['chop', 'seas', 'period'].includes(k))).map(([k, n]) => `<tr><th>${n}</th>${r.hours.map((h) => { const v = h.values[k]; return `<td class="${v == null ? '' : h.grades[gradeKey[k] || k] || ''}">${v == null ? '–' : k === 'vis' && v > 10 ? '10+' : Math.round(v)}</td>`; }).join('')}</tr>`).join('')}
    <tr><th>Tide</th>${r.hours.map((h) => `<td>${h.tide === 'falling' ? '↓' : h.tide ? '↑' : '–'}</td>`).join('')}</tr></table></div><p class="small mute">✓ good, ! care, ✕ stay in. ↓ tide going out, ↑ coming in. Period is the time between waves. Waves are steep, and worse, when the period in seconds is less than 2½ times the height in feet. Visibility (See) is only forecast about a day ahead.${place.sheltered ? ' The Weather Service does not forecast waves inside the bay: strong wind still raises chop.' : ''}</p>` : '<p class="mute">No hourly forecast for this day.</p>';
  const act = S.D.activities.find((x) => x.boat), warns = warningsFor({ place, activity: act, date, a: r.sun.rise, b: r.sun.set, data: d }), al = warns.length ? fold('warnings', `Warnings ${warnText(warns)}`, warnList(warns)) : '';
  const mv = r.mouth && r.mouth.map((x) => x.verdict), mouth = r.mouth ? `<section class="card"><h2>Crossing the mouth</h2><p>${chip(mv.every((v) => v === 'unknown') ? 'unknown' : worst(mv), mv.every((v) => v === 'no') ? 'No, all day' : mv.every((v) => v === 'unknown') ? undefined : mv.some((v) => v === 'no') ? 'No for part of the day' : 'Always with care')}</p>
    ${any && !mv.every((v) => v === 'unknown') ? `<div class="scroll" tabindex="0"><table class="hours"><thead><tr><th></th>${r.mouth.map((h) => `<th>${clock(h.t)}</th>`).join('')}</tr></thead><tr><th>Mouth</th>${r.mouth.map((h) => `<td class="${h.verdict}">${GLYPH[h.verdict]}</td>`).join('')}</tr><tr><th>Seas, ft</th>${r.mouth.map((h) => `<td>${h.seas == null ? '–' : Math.round(h.seas)}</td>`).join('')}</tr><tr><th>Tide</th>${r.mouth.map((h) => `<td>${h.dir === 'falling' ? '↓' : h.dir ? '↑' : '–'}</td>`).join('')}</tr></table></div>` : ''}
    <p class="small">The bar here has killed many boaters. Swell breaks on it without warning, most when the tide is going out. The app never shows this as good.</p></section>` : '';
  const waves = place.beach ? wavesCard(place, d, date, [r.sun.rise, r.sun.set]) : null;
  const limits = `<section class="card" id="limits"><h2>Limits for the ${esc(b.name)}</h2><ul class="notes">${fields(act, b).map((f) => `<li>${f.name}: ${say(f, f.app)}</li>`).join('')}</ul><p class="small mute">Beyond OK means stay in.</p><p><a href="${link('prefs', { act: act.id, to: `p-${act.id}` })}">Change these limits</a></p></section>`;
  const m = frame('Can we take the boat?', `${ownNote(act)}<label class="field"><span>Where</span><select id="place">${list.map((x) => `<option value="${x.id}" ${x === place ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>${dayNav(date)}${problems([d])}
    <section class="verdict ${r.verdict}"><div class="big">${mark(r.verdict)}${WORDS[r.verdict]}${place.mouth ? ' inside the bay' : ''}</div><p>${verdict}</p>${place.mouth ? '<p class="small">This does not cover the mouth of the bay: see below.</p>' : ''}</section>${al}${mouth}<section class="card"><h2>${place.mouth ? 'Inside the bay, hour by hour' : 'Hour by hour'}</h2>${tbl}${d.updated && !d.stale ? `<p class="small mute">National Weather Service, updated ${fmtDuration(S.D.now - d.updated)} ago.</p>` : ''}</section>
    ${waves ? waves.html : ''}${forecaster(d)}${limits}<section class="card"><h2>Good to know</h2>${place.notes.map((n) => `<p>${esc(n)}</p>`).join('')}<p class="small mute">For planning only, not for navigation. Conditions can be worse than forecast. If it looks bad, stay in.</p></section><div class="two"><a class="btn center" href="${link('eval-when', { act: act.id, place: place.id })}">Calendar</a><button class="btn" id="use">Select this trip</button></div>`, { back: true, tab: 'sea', actions: gear(act) });
  wireFolds(m); m.querySelector('#use').onclick = () => choose({ what: act.id, where: place.id, from: date, to: date });
  wireRetry(m); wireDayNav(m, 'boat', new URLSearchParams({ place: place.id }), date);
  if (waves) waves.wire(m);
  m.querySelector('#place').onchange = (e) => location.replace(link('boat', { place: e.target.value, date }));
}
