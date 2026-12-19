// Evaluate mode: which What, Where or When is best, given the other two. Reasons are always shown; there is no score.

import { S, esc, trip, places, placeOf, actOf, frame, skeleton, choose, seg, wireSeg, ICON, IC, gmark, gchip, factorChips, factorList, warnBadges, warnList, stageTag, stageText, reachBar, evalDay, loadPlaces, problems, wireRetry, dialog, tideSwitch, tidesLink, dShort, dDow, dNum, dLong, dayName, rangeText, span, span24, skyLine, DARK, t24, addDays, datesOf, milesText, dayLink, fixedBar, you, clock, gear, ownNote } from './kit.js';
import { compare } from '../evaluate.js';
import { lineMap } from './map.js';
import { months, wireRange } from './cal.js';

export const usable = (r) => ['good', 'ok', 'tide'].includes(r.grade);

// which tide was chosen for a place and day, and the answers on the page, so a tap on a tide can swap them
const chosen = new Map(), shown = new Map(); let count = 0;
const tideKey = (r) => `${r.place.id}|${r.activity.id}|${r.date}`;
const current = (r) => (r.options || []).find((o) => o.windows[0].at === chosen.get(tideKey(r))) || r;
/** A new visit starts with the best tides; coming back keeps the chosen ones. */
const fresh = (kept) => { chosen.clear(); shown.clear(); for (const [k, v] of (kept && kept.tides) || []) chosen.set(k, v); };
const dialogOpen = () => !!document.querySelector('#dlg[open]');

/** One answer in full, for dialogs and opened rows. `pick` = html of the button that selects it. */
export function detail(r, data, pick = '') {
  const id = `d${++count}`; shown.set(id, { r, data });
  return `<div data-det="${id}">${answer(r, data)}</div><div class="two"><a class="btn center" href="${dayLink(current(r))}" data-full="${id}" data-close>Full day</a>${pick}</div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-det] [data-tide]'); if (!b) return;
  const box = b.closest('[data-det]'), id = box.dataset.det, { r, data } = shown.get(id) || {}; if (!r) return;
  chosen.set(tideKey(r), +b.dataset.tide);
  box.innerHTML = answer(r, data); box.querySelector('.tsw [aria-pressed=true]').focus({ preventScroll: true });
  document.querySelectorAll(`[data-full="${id}"]`).forEach((a) => { a.href = dayLink(current(r)); });
});
function answer(day, data) {
  const r = current(day), w = r.windows[0];
  return `${tideSwitch(r, day.options)}<div class="row between">${gchip(r)}${stageTag(r)}</div>${w ? `<p class="num one"><b>${dShort(r.date)}</b><span>${span24(w.start, w.end)}</span>${w.at ? `<a class="plainlink" href="${tidesLink(r.place, r.date, w)}" aria-label="${r.activity.windows ? 'High' : 'Low'} tide ${t24(w.at)}, open the tide chart">${IC.tide}${r.activity.windows ? '▲' : '▼'} ${t24(w.at)}</a>` : ''}${w.dark ? `<span aria-label="in the dark">${DARK}</span>` : ''}</p>${skyLine(r.place, r.date)}${factorList(w, r.place, tidesLink(r.place, r.date, w))}` : ''}
    <p class="small mute">${esc(stageText(r, data))}</p>${warnList(r.warnings)}`;
}
const KEY = '<p class="small mute key"><span class="mark g-good">✓</span> good <span class="mark g-ok">~</span> OK <span class="mark g-poor">–</span> poor <span class="mark g-no">✕</span> danger or not allowed <span class="mark g-tide">≋</span> only the tide is known <span class="mark g-none">·</span> no tide. A dashed ring is an early forecast.</p>';
const HOW = '<details class="small"><summary>How they are sorted</summary><p>Good days first, then OK, then days where only the tide is known. Poor, dangerous and not allowed come last. Inside each group daylight comes before dark, then the nearest place: from you, or from the Golden Gate until you set your location.</p></details>';

// ---- Where ----

export async function evalWhere(p) {
  const k = p.kept || {}; fresh(p.kept);
  const t = trip.get(), dates = t.dates.slice(0, 31), list = places().filter((x) => x.activities.includes(t.what.id)), day0 = k.day ?? p.get('day');
  let view = k.view || p.get('view') || 'list', day = dates.includes(day0) ? day0 : '', open = new Set(k.open), on = k.on || null, map = null, got = new Map(), pop = null;
  S.save = () => ({ view, day, open: [...open], on, pop: dialogOpen() ? pop : null, tides: [...chosen] });
  const rows = new Map(); // place id -> answers for every date
  const m = frame('Best Where', `${fixedBar('where')}${ownNote(t.what)}${seg('View', [['list', 'Ranked'], ['grid', 'By day'], ['map', 'Map']], view)}<div id="days"></div><div id="prob"></div><p class="small mute" id="prog" role="status">Getting forecasts…</p><div id="out">${'<div class="skeleton"></div>'.repeat(3)}</div><div id="foot"></div><button class="btn jump" id="jump" hidden></button>`, { back: true, tab: 'home', actions: gear(t.what) });
  const $ = (s) => m.querySelector(s), out = $('#out');
  // a button that always shows the way to the other end of the list
  const atEnd = () => innerHeight + scrollY > document.documentElement.scrollHeight - 160;
  const jump = () => { const b = $('#jump'); if (!b || !m.isConnected) { removeEventListener('scroll', jump); return; } b.hidden = view !== 'list' || document.documentElement.scrollHeight < innerHeight * 1.5; const t2 = atEnd() ? '↑ Top' : '↓ End of list'; if (b.textContent !== t2) b.textContent = t2; };
  $('#jump').onclick = () => scrollTo({ top: atEnd() ? 0 : document.documentElement.scrollHeight, behavior: 'smooth' });
  addEventListener('scroll', jump, { passive: true });
  const bestOf = (id) => { const l = rows.get(id); return day ? l.find((r) => r.date === day) : [...l].sort(compare)[0]; };
  const row = (r, n) => {
    const l = rows.get(r.place.id), w = r.windows[0], good = l.filter(usable).length;
    return `<details class="card rank" data-id="${esc(r.place.id)}" ${open.has(r.place.id) ? 'open' : ''}><summary><span class="no">${n || ''}</span><span class="grow"><span class="row between"><h3>${esc(r.place.name)}</h3>${gchip(r)}</span>
      <span class="small num">${usable(r) || day || dates.length === 1 ? `<b>${dayName(r.date)}</b>${w ? ` ${span24(w.start, w.end)}` : ''}` : r.warnings.some((x) => x.type === 'closure') ? esc(r.warnings.find((x) => x.type === 'closure').text) : `No good day${dates.length > 1 ? `. Least bad: ${dayName(r.date)}` : ''}`}</span>${w ? factorChips(w) : ''}
      <span class="row between small mute"><span>${esc(r.place.county || 'Your place')}${milesText(r.place) ? `, ${milesText(r.place)}` : ''}${dates.length > 1 && !day ? ` · ${good} of ${dates.length} days` : ''}</span>${warnBadges(r.warnings)}</span></span></summary>
      <div class="inside">${dates.length > 1 ? `<div class="dots wrap">${l.map((x) => `<button data-cell="${esc(x.place.id)}|${x.date}" aria-label="${dShort(x.date)}: ${esc(x.label)}">${dDow(x.date)} ${dNum(x.date)}${gmark(x)}</button>`).join('')}</div><p class="small mute sect">${day ? 'This day' : usable(r) ? 'Best day' : 'Least bad day'}</p>` : ''}${detail(r, got.get(r.place.id), pickBtn(r))}</div></details>`;
  };
  const pickBtn = (r) => `<button class="btn main" data-sel="${esc(r.place.id)}|${r.date}">Select</button>`;
  const ranked = () => [...rows.keys()].map(bestOf).sort(compare);
  const show = (id, date) => { pop = [id, date]; const r = rows.get(id).find((x) => x.date === date), d = dialog(`${r.place.name}, ${dShort(date)}`, detail(r, got.get(id), pickBtn(r))); wire(d); };
  const wire = (el) => {
    // Select sets the place; the dates stay as they were
    el.querySelectorAll('[data-sel]').forEach((b) => { b.onclick = () => { const dlg = document.getElementById('dlg'); if (dlg && dlg.open) dlg.close(); choose({ where: b.dataset.sel.split('|')[0] }); }; });
    el.querySelectorAll('[data-cell]').forEach((b) => { b.onclick = () => show(...b.dataset.cell.split('|')); });
    el.querySelectorAll('details.rank').forEach((d) => { d.ontoggle = () => { if (d.open) open.add(d.dataset.id); else open.delete(d.dataset.id); }; });
  };
  const draw = async () => {
    m.querySelectorAll('[data-seg]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.seg === view));
    $('#days').innerHTML = dates.length > 1 && view !== 'grid' ? `<div class="daychips" role="group" aria-label="Day"><button data-day="" aria-pressed="${!day}">Any day</button>${dates.map((d) => `<button data-day="${d}" aria-pressed="${d === day}">${dDow(d)} ${dNum(d)}</button>`).join('')}</div>` : '';
    $('#days').querySelectorAll('[data-day]').forEach((b) => { b.onclick = () => { day = b.dataset.day; const x = $('.daychips').scrollLeft; draw(); $('.daychips').scrollLeft = x; }; });
    if (!rows.size) return;
    if (view === 'list') {
      const l = ranked(), yes = l.filter(usable), rest = l.filter((r) => !usable(r));
      let n = 0;
      out.innerHTML = `${yes.map((r) => row(r, ++n)).join('') || '<p class="card">No place looks good on these days.</p>'}${rest.length ? `<h2>${day || dates.length === 1 ? 'Not this day' : 'Not these days'}</h2>${rest.map((r) => row(r)).join('')}` : ''}${HOW}`;
    } else if (view === 'grid') {
      const l = [...rows.values()].sort((a, b) => b[0].place.lat - a[0].place.lat);
      out.innerHTML = `<div class="gridwrap" tabindex="0"><table class="evgrid"><thead><tr><th></th>${dates.map((d) => `<th>${dDow(d)}<br>${dNum(d)}</th>`).join('')}</tr></thead>${l.map((rs) => `<tr><th>${esc(rs[0].place.name)}</th>${rs.map((r) => `<td><button data-cell="${esc(r.place.id)}|${r.date}" aria-label="${esc(r.place.name)}, ${dShort(r.date)}: ${esc(r.label)}">${gmark(r)}</button></td>`).join('')}</tr>`).join('')}</table></div><p class="small mute">North at the top. Tap a mark for the reasons.</p>`;
    } else {
      const items = ranked().map((r) => ({ lat: r.place.lat, lon: r.place.lon, name: r.place.name, id: r.place.id, cls: `g-${r.grade}`, on: r.place.id === on }));
      if (!out.querySelector('#map2')) { out.innerHTML = '<div id="map2"></div><div id="picked"></div>'; map = null; }
      $('#picked').innerHTML = on && rows.has(on) ? row(bestOf(on)) : '<p class="small mute">Tap a dot for the details.</p>';
      if (map) map.redraw({ items });
      else { map = { redraw() {} }; map = await lineMap($('#map2'), { items, you: you(), onPick: (near) => { const i = near.findIndex((x) => x.id === on); on = near[(i + 1) % near.length].id; open = new Set([on]); draw(); } }); map.redraw({ items: ranked().map((r) => ({ lat: r.place.lat, lon: r.place.lon, name: r.place.name, id: r.place.id, cls: `g-${r.grade}`, on: r.place.id === on })) }); }
    }
    wire(out); jump();
  };
  wireSeg(m, (v) => { view = v; draw(); });
  let timer = 0;
  got = await loadPlaces(list, (o) => {
    if (p.turn !== S.turn) return;
    got = o;
    for (const [id, d] of o) if (!rows.has(id)) { const pl = placeOf(id); rows.set(id, dates.map((x) => evalDay(pl, t.what, x, d))); }
    $('#prog').textContent = `Checked ${o.size} of ${list.length} places…`;
    if (!timer) timer = setTimeout(() => { timer = 0; if (p.turn === S.turn) draw(); }, 250);
  });
  clearTimeout(timer);
  if (p.turn !== S.turn) return;
  $('#prog').textContent = `${list.length} places, ${rangeText(t.from, t.to)}.${t.dates.length > 31 ? ' Only the first 31 days are compared.' : ''}${milesText(list[0] || {}) ? '' : ' Nearest to the Golden Gate first; set your location on the home page to change that.'}`;
  $('#prob').innerHTML = problems([...got.values()]); wireRetry(m);
  $('#foot').innerHTML = `${list.length ? reachBar(got.get(list[0].id), list[0]) : ''}${KEY}`;
  if (list.length) { await draw(); if (k.pop && rows.has(k.pop[0]) && dates.includes(k.pop[1])) show(...k.pop); } else out.innerHTML = '<p class="card">No place is set up for this yet. <a href="#/add">Add a place</a></p>';
}

// ---- When ----

export async function evalWhen(p) {
  const k = p.kept || {}; fresh(p.kept);
  const t = trip.get(), a = actOf(p.get('act')) || t.what, spots = places().filter((x) => x.activities.includes(a.id));
  const place = placeOf(p.get('place')) || (t.where.activities.includes(a.id) ? t.where : spots[0]);
  if (!place || !place.activities.includes(a.id)) { frame('Best When', `<p class="card">${esc((place || t.where).name)} is not listed for ${esc(a.name.toLowerCase())}. <a href="#/eval-where">Find a place</a></p>`, { back: true, tab: 'home' }); return; }
  let view = k.view || p.get('view') || 'month', date = k.date || p.get('date') || t.from, picking = false, sel = null, far = k.far || 60, pop = null;
  S.save = () => ({ view, date, far, pop: dialogOpen() ? pop : null, months: document.querySelector('.months')?.scrollTop, tides: [...chosen] });
  frame('Best When', skeleton(2), { back: true, tab: 'home' });
  const data = await S.D.load(place);
  if (p.turn !== S.turn) return;
  const memo = new Map(), ev = (d) => { if (!memo.has(d)) memo.set(d, evalDay(place, a, d, data)); return memo.get(d); };
  const m = frame('Best When', `<div class="fixed"><a href="#/what?back=eval-when">${ICON[a.id]} ${esc(a.name)}</a><a href="#/where?back=eval-when">${IC.pin} ${esc(place.name)}</a></div>${ownNote(a)}${seg('View', [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['list', 'List']], view)}${problems([data])}${reachBar(data, place)}<div id="out"></div><div id="bar" class="stick"></div>${KEY}`, { back: true, tab: 'home', actions: gear(a) });
  const out = m.querySelector('#out'), bar = m.querySelector('#bar'); let cal = null;
  const use = (from, to) => choose({ what: a.id, where: place.id, from, to });
  const drawBar = () => {
    bar.innerHTML = view === 'day' || view === 'list' ? '' : sel ? `<div class="two"><button class="btn" id="no">Cancel</button><button class="btn main" id="yes">Select ${esc(rangeText(...sel))}</button></div>` : `<button class="btn" id="pick" aria-pressed="${picking}">${picking ? 'Tap the first and the last day' : 'Select days'}</button><span class="small mute"> Or hold a day and swipe.</span>`;
    const on = (id, f) => { const b = bar.querySelector(id); if (b) b.onclick = f; };
    on('#no', () => { sel = null; picking = false; paint(); drawBar(); }); on('#yes', () => use(...sel)); on('#pick', () => { picking = !picking; drawBar(); });
  };
  const paint = () => { if (cal) cal.mark(...(sel || [])); out.querySelectorAll('.week [data-date]').forEach((b) => b.classList.toggle('insel', !!sel && b.dataset.date >= sel[0] && b.dataset.date <= sel[1])); };
  const more = (d) => { pop = d; const r = ev(d), box = dialog(dLong(d), detail(r, data, '<button class="btn main" id="one">Select</button>')); box.querySelector('#one').onclick = () => { box.close(); use(d, d); }; };
  const range = {
    onTap: (d) => { if (!picking) { more(d); return; } sel = sel && sel[0] === sel[1] ? (d < sel[0] ? [d, sel[0]] : [sel[0], d]) : [d, d]; paint(); drawBar(); },
    onSwipe: (x, y) => { sel = [x, y]; paint(); }, onRange: (x, y) => { sel = [x, y]; picking = true; paint(); drawBar(); },
  };
  const small = (w) => w.factors.map((f) => `<i class="f g-${f.grade}" aria-hidden="true">${{ tide: '≋', waves: '🌊', wind: '💨' }[f.key] || '!'}</i>`).join('');
  const nav = (n, text) => `<div class="daynav"><button class="btn" data-n="${-n}" aria-label="Back" ${date <= S.today ? 'disabled' : ''}>‹</button><b>${text}</b><button class="btn" data-n="${n}" aria-label="Forward">›</button></div>`;
  const draw = () => {
    m.querySelectorAll('[data-seg]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.seg === view));
    const box = document.createElement('div'); out.replaceChildren(box); cal = null; // a new box, so old touch handlers are gone
    if (view === 'month') { cal = months(box, { start: date, cell: (d) => { const r = ev(d), w = r.windows[0]; return { cls: `c-${r.grade} ${r.stage === 'early' ? 'early' : ''}`, label: r.label, html: `${gmark(r)}<small class="num">${w && usable(r) ? clock(w.start) : ''}</small>` }; } }); wireRange(box, range); }
    if (view === 'week') {
      const l = datesOf(date, addDays(date, 6));
      box.innerHTML = `${nav(7, rangeText(l[0], l[6]))}<div class="week">${l.map((d) => { const r = ev(d), w = r.windows[0]; return `<button data-date="${d}" class="c-${r.grade} ${r.stage === 'early' ? 'early' : ''}" aria-label="${dLong(d)}: ${esc(r.label)}"><span>${dDow(d)}<br><b>${dNum(d)}</b></span>${gmark(r)}${w ? `${small(w)}<small class="num">${clock(w.start)}</small>${w.dark ? `<small>${DARK}</small>` : ''}` : ''}${r.warnings.length ? `<i class="w-${r.warnings[0].type} serious" aria-hidden="true">!</i>` : ''}</button>`; }).join('')}</div>`;
      wireRange(box.querySelector('.week'), range);
    }
    if (view === 'day') { const r = ev(date); box.innerHTML = `${nav(1, dLong(date))}<section class="card">${detail(r, data, '<button class="btn main" id="one">Select this day</button>')}</section>`; box.querySelector('#one').onclick = () => use(date, date); }
    if (view === 'list') {
      const l = datesOf(S.today, addDays(S.today, far)).map(ev).filter(usable);
      box.innerHTML = `<p class="small mute">Days that could work in the next ${far} days.</p>${l.map((r) => { const w = r.windows[0]; return `<button class="card lrow" data-more="${r.date}"><span class="row between"><h3>${dShort(r.date)}</h3>${gchip(r)}</span><span class="num small"><b>${span(w.start, w.end)}</b></span>${factorChips(w)}</button>`; }).join('') || '<p class="card">No suitable day found.</p>'}<button class="btn" id="far">Look further ahead</button>`;
      box.querySelector('#far').onclick = () => { far = Math.min(360, far + 60); const y = scrollY; draw(); scrollTo(0, y); };
      box.querySelectorAll('[data-more]').forEach((b) => { b.onclick = () => more(b.dataset.more); });
    }
    box.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => { date = addDays(date, +b.dataset.n); if (date < S.today) date = S.today; draw(); }; });
    paint(); drawBar();
  };
  wireSeg(m, (v) => { view = v; sel = null; picking = false; draw(); }); wireRetry(m);
  draw();
  if (k.months != null && view === 'month') m.querySelector('.months').scrollTop = k.months;
  if (k.pop) more(k.pop);
}

// ---- What ----

export async function evalWhat(p) {
  const t = trip.get(), dates = t.dates.slice(0, 31);
  frame('Best What', `${fixedBar('what')}${skeleton(2)}`, { back: true, tab: 'home' });
  const data = (await loadPlaces([t.where])).get(t.where.id);
  if (p.turn !== S.turn) return;
  const all = t.where.activities.map(actOf).filter(Boolean).map((a) => ({ a, days: dates.map((d) => evalDay(t.where, a, d, data)) })).map((x) => ({ ...x, best: [...x.days].sort(compare)[0], n: x.days.filter(usable).length }));
  const good = all.filter((x) => usable(x.best)), other = all.filter((x) => !usable(x.best));
  const line = (x) => { const w = x.best.windows[0]; return `<section class="card"><div class="row between"><h3>${ICON[x.a.id]} ${esc(x.a.name)}</h3>${gchip(x.best)}</div><p class="num"><b>${dayName(x.best.date)}</b>${w ? `, ${span(w.start, w.end)}` : ''}${dates.length > 1 ? ` <span class="mute small">${x.n} of ${dates.length} days could work</span>` : ''}</p>${w ? factorChips(w) : ''}${ownNote(x.a)}${warnList(x.best.warnings)}<div class="two"><a class="btn center" href="${dayLink(x.best)}">Full day</a><button class="btn main" data-set="${x.a.id}">Select</button></div></section>`; };
  const m = frame('Best What', `${fixedBar('what')}${problems([data])}${good.length ? good.map(line).join('') : `<p class="card">Nothing stands out at ${esc(t.where.name)} on these days.</p>`}
    ${other.length ? `<p class="mute">${other.map((x) => `${ICON[x.a.id]} ${esc(x.a.name)}: ${esc(x.best.label.toLowerCase())}`).join('<br>')}</p>` : ''}
    <p class="small mute">Only trips listed for ${esc(t.where.name)} are checked.</p><p><a href="#/highlights">Look at all places</a></p>`, { back: true, tab: 'home', actions: gear() });
  wireRetry(m);
  m.querySelectorAll('[data-set]').forEach((b) => { b.onclick = () => choose({ what: b.dataset.set }); });
}
