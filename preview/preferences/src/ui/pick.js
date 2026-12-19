// Select mode: choose What, Where or When. Also the data sheet of an activity.

import { S, esc, store, trip, places, placeOf, actOf, link, frame, choose, seg, wireSeg, ICON, dShort, dLong, rangeText, daysBetween, addDays, milesText, directions, suggest, you, reachBar, gear, prefs } from './kit.js';
import { describe } from '../prefs.js';
import { seasonOn, reach } from '../evaluate.js';
import { lineMap } from './map.js';
import { months, wireRange } from './cal.js';
import { seasonBar } from './home.js';

const backTo = (p) => (p.get('back') ? `&back=${p.get('back')}` : '');
export const openChip = (a, date) => { const o = seasonOn(a, date, S.D.rules.rules); return `<span class="chip ${o.open ? 'g-good' : 'g-no'}"><i aria-hidden="true">${o.open ? '✓' : '✕'}</i>${o.open ? 'Open' : 'Closed'}</span>`; };

// ---- What ----

export function what(p) {
  const t = trip.get();
  const m = frame('What', `${S.D.activities.map((a) => `<section class="card ${a === t.what ? 'current' : ''}"><a class="row plainlink" href="${link('sheet', { act: a.id })}${backTo(p)}"><span class="icon" aria-hidden="true">${ICON[a.id]}</span><span class="grow"><span class="row between"><h3>${esc(a.name)}</h3>${a.boat ? '' : openChip(a, t.from)}</span><span class="small mute">${esc(a.sheet.summary)}</span></span></a>
      ${a.boat ? '' : seasonBar(a, t.from)}<div class="two"><a class="btn center" href="${link('sheet', { act: a.id })}${backTo(p)}">All details</a><button class="btn ${a === t.what ? '' : 'main'}" data-set="${a.id}">${a === t.what ? 'Selected' : 'Select'}</button></div></section>`).join('')}
    <p><a href="#/eval-what">What is best at ${esc(t.where.name)}, ${esc(rangeText(t.from, t.to))}?</a></p><p>${suggest('what', 'New activity', 'Suggest another activity')}</p>`, { back: true, tab: 'home' });
  m.querySelectorAll('[data-set]').forEach((b) => { b.onclick = () => choose({ what: b.dataset.set }, p); });
}

/** Everything the app knows about one activity. */
export function sheet(p) {
  const t = trip.get(), a = actOf(p.get('act')) || t.what, list = places().filter((x) => x.activities.includes(a.id));
  const rules = S.D.rules.rules.filter((r) => (a.topics || []).includes(r.topic) && (!r.to || t.from <= r.to));
  const own = prefs.get()[a.id], mine = own && describe({ [a.id]: own }, [a], S.D.boat).split('\n').slice(1).map((x) => x.replace(/^- /, ''));
  const ul = (l) => `<ul class="notes">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const m = frame(a.name, `<p>${esc(a.sheet.summary)}</p><div class="two"><a class="btn center" href="${link('eval-when', { act: a.id })}">Calendar</a><button class="btn main" id="set">Select</button></div>
    <section class="card"><h2>When it is good</h2>${ul(a.sheet.best)}<p class="small mute">${esc(a.sheet.numbers)}</p>${mine ? `<h3>Your changes</h3>${ul(mine)}` : ''}<p><a href="${link('prefs', { act: a.id, to: `p-${a.id}` })}">Change these limits</a></p></section>
    ${a.boat ? '' : `<section class="card"><h2>Season</h2><div class="row between">${seasonBar(a, t.from)}${openChip(a, t.from)}</div>${rules.map((r) => `<p class="small">${r.from && r.from > S.today ? `<b>From ${dShort(r.from)}:</b> ` : ''}${esc(r.text)} <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.source)}</a></p>`).join('')}</section>`}
    ${a.sheet.rules.length ? `<section class="card"><h2>Rules</h2>${ul(a.sheet.rules)}<p class="small mute">Checked ${dShort(S.D.rules.checked)}. Check again before you go.</p></section>` : ''}
    <section class="card"><h2>Places</h2><p>${list.map((x) => `<a href="${link('where', { place: x.id })}">${esc(x.name)}</a>`).join(', ')}</p></section>
    <details class="card"><summary>Where these numbers come from</summary><table class="plain">${a.sheet.sources.map(([x, who, u]) => `<tr><th>${esc(x)}</th><td>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(who)}</a>` : esc(who)}</td></tr>`).join('')}</table></details>
    <p>${suggest('what', a.name)}</p>`, { back: true, tab: 'home', actions: gear(a) });
  m.querySelector('#set').onclick = () => choose({ what: a.id }, p);
}

// ---- Where ----

/** Places by county, north to south, in parts that fold. row(place) -> html */
export function byCounty(list, row) {
  const groups = new Map();
  for (const x of list) { const c = x.county || 'Your places'; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(x); }
  for (const l of groups.values()) l.sort((a, b) => b.lat - a.lat);
  return [...groups].sort((a, b) => (a[0] === 'Your places') - (b[0] === 'Your places') || Math.max(...b[1].map((x) => x.lat)) - Math.max(...a[1].map((x) => x.lat))).map(([c, l]) => `<details class="county" open><summary>${esc(c)} <span class="mute small">&nbsp;${l.length}</span></summary>${l.map(row).join('')}</details>`).join('');
}

const placeCard = (x, t) => `<section class="card" id="pcard"><div class="row between"><h2 style="margin:0">${esc(x.name)}</h2><span class="mute">${milesText(x)}</span></div>
    <p>${x.activities.map((a) => `${ICON[a]} ${esc(actOf(a).short)}${x.closed && x.closed[a] ? ' <b>not allowed</b>' : ''}`).join(', ')}</p>${x.closed ? Object.values(x.closed).map((c) => `<p class="small">${esc(c.text)} <a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.source)}</a></p>`).join('') : ''}
    ${x.notes.map((n) => `<p class="small">${esc(n)}</p>`).join('')}<p class="small mute">${x.id.startsWith('own-') ? 'A place you added.' : 'Nobody has checked this place on site for the app: look at access and signs.'} ${directions(x)} · ${suggest('where', x.name)}</p>
    <div class="two"><a class="btn center" href="${link('eval-when', { place: x.id, act: x.activities.includes(t.what.id) ? t.what.id : x.activities[0] })}">Calendar</a><button class="btn main" data-set="${esc(x.id)}">${x.id === t.where.id ? 'Selected' : 'Select'}</button></div>${x.id.startsWith('own-') ? `<p><button class="linkish small" data-del="${esc(x.id)}">Remove this place</button></p>` : ''}</section>`;

export async function where(p) {
  const t = trip.get(), all = places();
  let view = p.get('view') || 'map', fit = p.get('all') !== '1', on = placeOf(p.get('place')) || t.where;
  const m = frame('Where', `<div class="ctl">${seg('View', [['map', 'Map'], ['list', 'List']], view)}</div><label class="choice"><input type="checkbox" id="fit" ${fit ? 'checked' : ''}>Only places for ${esc(t.what.name.toLowerCase())}</label><div id="out"></div>
    <p><a href="#/eval-where">Which place is best, ${esc(rangeText(t.from, t.to))}?</a></p><p><a href="#/add">Add a place</a> · ${suggest('where', 'New place', 'Suggest a place for everyone')}</p>`, { back: true, tab: 'home' });
  const out = m.querySelector('#out');
  const wire = () => {
    out.querySelectorAll('[data-set]').forEach((b) => { b.onclick = () => choose({ where: b.dataset.set }, p); });
    out.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to remove it'; return; } store.set('places', store.get('places', []).filter((x) => x.id !== b.dataset.del)); where(p); }; });
    out.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { on = placeOf(b.dataset.open); draw(); out.querySelector('#pcard').scrollIntoView({ block: 'nearest' }); }; });
  };
  const draw = async () => {
    m.querySelectorAll('[data-seg]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.seg === view));
    const list = all.filter((x) => !fit || x.activities.includes(t.what.id));
    if (view === 'list') {
      out.innerHTML = byCounty(list, (x) => (x === on ? placeCard(x, t) : `<button class="prow" data-open="${esc(x.id)}"><span class="grow">${esc(x.name)}</span><span class="small mute">${milesText(x)}</span><span aria-label="${esc(x.activities.map((a) => actOf(a).short).join(', '))}">${x.activities.map((a) => ICON[a]).join('')}</span></button>`));
      wire(); return;
    }
    if (!out.querySelector('#map2')) {
      out.innerHTML = '<div id="map2"></div><div id="picked"></div>';
    }
    out.querySelector('#picked').innerHTML = placeCard(on, t); wire();
    const items = list.map((x) => ({ lat: x.lat, lon: x.lon, name: x.name, id: x.id, on: x === on, cls: x.closed && x.closed[t.what.id] ? 'g-no' : '' }));
    if (draw.map && out.contains(draw.el)) { draw.map.redraw({ items }); return; }
    draw.el = out.querySelector('#map2');
    draw.map = await lineMap(draw.el, { items, you: you(), onPick: (near) => {
      if (near.length === 1 || near.some((n) => n.id === on.id)) { const i = near.findIndex((n) => n.id === on.id); on = placeOf(near[(i + 1) % near.length].id); } else on = placeOf(near[0].id);
      draw();
    } });
  };
  wireSeg(m, (v) => { view = v; draw(); });
  m.querySelector('#fit').onchange = (e) => { fit = e.target.checked; draw(); };
  await draw();
}

// ---- When ----

export async function when(p) {
  const t = trip.get();
  let { from, to } = t, how = p.get('how') || 'ends', half = false, len = daysBetween(from, to) + 1;
  const LEN = [[1, '1 day'], [3, '3 days'], [7, 'Week'], [14, '2 weeks'], [30, 'Month']];
  const m = frame('When', `<section class="card"><p class="big2 center" id="range" role="status"></p><div class="steps"><button class="btn" data-s="-1" aria-label="Earlier">◀ Earlier</button><button class="btn" data-g="-1" aria-label="One day shorter">− Day</button><button class="btn" data-g="1" aria-label="One day longer">+ Day</button><button class="btn" data-s="1" aria-label="Later">Later ▶</button></div>
      <div class="steps">${LEN.map(([n, x]) => `<button class="btn" data-len="${n}">${x}</button>`).join('')}</div></section><div id="reach"></div>
    ${seg('How to choose', [['ends', 'Start, then end'], ['len', 'Length, then start']], how)}<p class="small mute" id="tip"></p><div id="cal"></div>
    <div class="stick"><button class="btn main" id="use">Use these dates</button></div><p><a href="#/eval-when">Which days are best?</a></p>`, { back: true, tab: 'home' });
  let fc = null, cal = null;
  const draw = () => {
    len = daysBetween(from, to) + 1;
    m.querySelector('#range').innerHTML = `<b>${esc(len === 1 ? dLong(from) : `${dShort(from)} – ${dShort(to)}`)}</b><br><span class="small mute">${len} ${len === 1 ? 'day' : 'days'}${fc && to > fc ? `, forecast to ${dShort(fc)}` : ''}</span>`;
    m.querySelector('#tip').textContent = how === 'len' ? `Pick a length above, then tap the first day. Now: ${len} ${len === 1 ? 'day' : 'days'}.` : half ? 'Now tap the last day.' : 'Tap the first day, then the last. Or hold a day and swipe.';
    m.querySelectorAll('[data-seg]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.seg === how));
    m.querySelectorAll('[data-len]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.len === len));
    m.querySelector('[data-s="-1"]').disabled = from <= S.today; m.querySelector('[data-g="-1"]').disabled = len === 1;
    if (cal) cal.mark(from, to);
  };
  const build = () => { cal = months(m.querySelector('#cal'), { start: from, cell: (d) => ({ cls: fc && d > fc ? 'far' : '', label: fc && d > fc ? 'only the tide is known' : '', html: '' }) }); draw(); };
  build();
  wireRange(m.querySelector('#cal'), {
    onTap: (d) => { if (how === 'len') { const n = len; from = d; to = addDays(d, n - 1); } else if (half && d >= from) { to = d; half = false; } else { from = to = d; half = true; } draw(); },
    onSwipe: (a, b) => cal.mark(a, b), onRange: (a, b) => { from = a; to = b; half = false; draw(); },
  });
  m.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { const n = len; from = addDays(from, +b.dataset.s * n); if (from < S.today) from = S.today; to = addDays(from, n - 1); half = false; draw(); }; });
  m.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { to = addDays(to, +b.dataset.g); half = false; draw(); }; });
  m.querySelectorAll('[data-len]').forEach((b) => { b.onclick = () => { to = addDays(from, +b.dataset.len - 1); half = false; draw(); }; });
  wireSeg(m, (v) => { how = v; half = false; draw(); });
  m.querySelector('#use').onclick = () => choose({ from, to }, p);
  const data = await S.D.load(t.where);
  if (p.turn !== S.turn) return;
  fc = reach(data, t.where).weather;
  m.querySelector('#reach').innerHTML = `${reachBar(data, t.where)}<p class="small mute">Striped days are past the weather forecast for ${esc(t.where.name)}: only the tide is known.</p>`;
  build();
}
