// Find a low tide for clams or mussels: a limit slider over a month, as days or a calendar.

import { S, esc, prefs, tuned, gear, places, actOf, limitOf, trip, link, frame, skeleton, problems, wireRetry, dLong, dShort, dMonth, dNum, span, addDays, clock } from './kit.js';
import { assessShore, bestLow, WORDS, worst } from '../verdict.js';
import { ignores } from '../prefs.js';
import { fmtDuration } from '../time.js';
import { strip } from './charts.js';
import { chip } from './day.js';

const ft = (v) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)} ft`;

function monthCells(month, cell, sel) {
  const first = `${month}-01`, lead = new Date(`${first}T12:00:00Z`).getUTCDay();
  let html = '';
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) {
    const past = d < S.today, c = past ? { cls: '', html: '' } : cell(d);
    html += `<button data-date="${d}" class="${c.cls}" ${past ? 'disabled' : ''} aria-pressed="${d === sel}" aria-label="${dLong(d)}${c.label ? `, ${c.label}` : ''}" ${d === first ? `style="grid-column-start:${lead + 1}"` : ''}><span>${dNum(d)}</span>${c.html}</button>`;
  }
  return `<div class="daynav" style="margin:8px 0"><button class="btn" data-mo="-1" aria-label="Month before" ${month <= S.today.slice(0, 7) ? 'disabled' : ''}>‹</button><b>${dMonth(first)}</b><button class="btn" data-mo="1" aria-label="Next month" ${month >= addDays(S.today, 365).slice(0, 7) ? 'disabled' : ''}>›</button></div>
    <div class="cal">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => `<span class="dow">${x}</span>`).join('')}${html}</div>`;
}
function wireMonth(m, month, onMonth, onDay) {
  m.querySelectorAll('[data-mo]').forEach((b) => { b.onclick = () => onMonth(addDays(`${month}-15`, 30 * b.dataset.mo).slice(0, 7)); });
  m.querySelectorAll('[data-date]').forEach((b) => { b.onclick = () => onDay(b.dataset.date); });
}

export async function lowtide(p) {
  const acts = S.D.activities.filter((a) => a.tideMax != null);
  const t = trip.get(), a = actOf(p.get('act')) || (t.what.tideMax != null ? t.what : acts[0]);
  const list = places().filter((x) => x.activities.includes(a.id));
  const place = list.find((x) => x.id === (p.get('place') || t.where.id)) || list[0];
  frame('Find a low tide', skeleton(3), { back: true, tab: 'tides' });
  if (!place) { frame('Find a low tide', `<p>No place is set up for ${esc(a.name.toLowerCase())} yet.</p><p><a href="#/add">Add a place</a></p>`, { back: true, tab: 'tides' }); return; }
  const d = await S.D.load(place);
  if (p.turn !== S.turn) return;
  let limit = limitOf(a), month = (p.get('month') || S.today).slice(0, 7), view = p.get('view') || 'list';

  const controls = () => `<div class="two"><label class="field"><span>For</span><select id="act">${acts.map((x) => `<option value="${x.id}" ${x === a ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label class="field"><span>At</span><select id="place">${list.map((x) => `<option value="${x.id}" ${x === place ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label></div>
    <label class="field"><span>Water must get below <b id="lim" class="num" style="color:var(--ink)">${ft(limit)}</b></span><input id="limit" type="range" min="-2" max="2" step="0.1" value="${limit}"></label>
    <p class="small mute">${a.tideMaxNote && limit === a.tideMax ? `${esc(a.tideMaxNote)}. ` : ''}This is your limit in the whole app. The app’s own is ${ft(a.tideMax)}.</p>`;
  const level = () => {
    if (!d.offset) return '<div class="card warn small">Measured water levels could not be loaded, so this uses the tide table only. The real level may differ by half a foot or more.</div>';
    const o = d.offset.last;
    return `<details class="card small"><summary>The sea is ${Math.abs(o).toFixed(1)} ft ${o >= 0 ? 'higher' : 'lower'} than the tide table now</summary><p>Measured at ${esc(place.gaugeName)} over the last day, against NOAA’s prediction. The last 30 days averaged ${ft(d.offset.month)}. The app adds this to the tide table to estimate the real level.</p><p>The estimate is usually within 0.3 ft for the coming week and 0.4 ft two months ahead. A storm can push the water higher.</p></details>`;
  };
  const days = () => { const out = []; for (let x = month === S.today.slice(0, 7) ? S.today : `${month}-01`; x.startsWith(month); x = addDays(x, 1)) out.push({ date: x, low: bestLow({ hilo: d.hilo, offset: d.offset, place, date: x, limit, daylight: a.daylight, now: S.D.now }) }); return out.filter((x) => x.low && !(x.low.end < S.D.now)); };
  const item = ({ date, low }) => {
    const mine = tuned(a), skip = mine.skip || [], r = assessShore({ place, activity: mine, date, hilo: d.hilo, offset: d.offset, fx: d.fx, limit, now: S.D.now });
    const wx = r.factors.filter((f) => f.key !== 'tide' && !skip.includes(f.key === 'surf' ? 'waves' : f.key) && !(f.key === 'alerts' && ignores(f.value, skip))).map((f) => f.verdict), w = wx.length ? worst(wx) : 'unknown';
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
    const cal = monthCells(month, (date) => { const l = by.get(date); return l ? { cls: l.chance, label: l.chance === 'likely' ? 'likely low enough' : 'might be low enough', html: `<small class="num">${clock(l.start)}<br>${clock(l.end)}</small>` } : { cls: '', html: '' }; });
    const nav = cal.split('<div class="cal">')[0];
    return `<div class="seg" role="group" aria-label="View"><button data-view="list" aria-pressed="${view === 'list'}">Days</button><button data-view="cal" aria-pressed="${view === 'cal'}">Calendar</button></div>${view === 'cal' ? `${cal}<p class="small mute">Solid blue: likely low enough. Dashed: might be. Tap a day for details.</p>${count}` : `${nav}${count}${ok.map(item).join('') || '<p class="card">No daylight low tides like this here this month. Try the next month or a higher limit.</p>'}`}`;
  };
  const m = frame('Find a low tide', `${problems([d])}${controls()}${d.hilo ? level() : ''}<div id="out"></div>`, { back: true, tab: 'tides', actions: gear(a) });
  const out = m.querySelector('#out');
  const draw = () => {
    out.innerHTML = results();
    out.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => { view = b.dataset.view; draw(); }; });
    wireMonth(out, month, (mo) => { month = mo; draw(); }, (date) => { location.hash = link('day', { place: place.id, act: a.id, date }); });
  };
  draw(); wireRetry(m);
  m.querySelector('#act').onchange = (e) => { location.hash = link('lowtide', { act: e.target.value }); };
  m.querySelector('#place').onchange = (e) => { location.hash = link('lowtide', { act: a.id, place: e.target.value }); };
  const s = m.querySelector('#limit');
  s.oninput = () => { limit = +s.value; m.querySelector('#lim').textContent = ft(limit); clearTimeout(s.t); s.t = setTimeout(draw, 90); };
  s.onchange = () => { const all = prefs.get(); prefs.set({ ...all, [a.id]: { ...all[a.id], tide: limit } }); };
}
