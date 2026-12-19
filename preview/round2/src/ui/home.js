// Home: the circle with What, Where and When, the answer for that trip, and general information.

import { S, esc, trip, frame, skeleton, ICON, IC, rangeText, dayName, dShort, dDow, dNum, span, link, gmark, gchip, factorChips, warnList, stageText, loadPlaces, evalDay, problems, wireRetry, dialog, you, store, milesText, directions, clock, suggest } from './kit.js';
import { compare, seasonOn, warningsFor } from '../evaluate.js';
import { dayBounds, TZ } from '../verdict.js';
import { sunTimes } from '../sun.js';
import { moonPhasesAround } from '../moon.js';
import { localDateString } from '../time.js';
import { lineMap } from './map.js';

const VARS = [['what', 'What'], ['where', 'Where'], ['when', 'When']];

function wheel(t) {
  const face = { what: ICON[t.what.id], where: IC.pin, when: IC.cal }, value = { what: t.what.short, where: t.where.name, when: rangeText(t.from, t.to) };
  return `<div class="wheel" id="wheel"><div class="ring" aria-hidden="true"></div>
    ${VARS.map(([k, n]) => `<button class="var v-${k}" data-var="${k}" aria-label="${n}: ${esc(value[k])}. Tap to choose, or drag to the center to evaluate."><span class="face">${face[k]}</span><b>${n}</b><span class="val1">${esc(value[k])}</span></button>`).join('')}
    <button class="hub" id="hub" aria-label="Evaluate: find the best What, Where or When"><span>Evaluate</span></button></div>
    <p class="small mute center" id="tip">Tap to choose. Drag one to the center to find its best options.</p>`;
}

/** Tap a variable to choose it; drag it to the center to evaluate it; tap the center to pick which one to evaluate. */
function wireWheel(m) {
  const hub = m.querySelector('#hub'), box = m.querySelector('#wheel');
  hub.onclick = () => {
    const t = trip.get();
    const d = dialog('Find the best…', `<div class="pick3">${[['what', 'What', `at ${t.where.name}, ${rangeText(t.from, t.to)}`], ['where', 'Where', `for ${t.what.name.toLowerCase()}, ${rangeText(t.from, t.to)}`], ['when', 'When', `for ${t.what.name.toLowerCase()} at ${t.where.name}`]].map(([k, n, s]) => `<a class="card" href="#/eval-${k}"><h3>${n}</h3><span class="small mute">${esc(s)}</span></a>`).join('')}</div>`);
    d.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => d.close()));
  };
  box.querySelectorAll('.var').forEach((b) => {
    let s = null;
    const inHub = (e) => { const r = hub.getBoundingClientRect(); return Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < r.width * 0.75; };
    const end = () => { b.style.transform = ''; b.classList.remove('drag'); hub.classList.remove('hot', 'ready'); s = null; };
    b.addEventListener('pointerdown', (e) => { s = { x: e.clientX, y: e.clientY, moved: false }; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', (e) => {
      if (!s) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!s.moved && Math.hypot(dx, dy) < 8) return;
      s.moved = true; b.classList.add('drag'); hub.classList.add('ready');
      b.style.transform = `translate(${dx}px, ${dy}px)`; hub.classList.toggle('hot', inHub(e));
    });
    b.addEventListener('pointerup', (e) => { if (!s) return; const { moved } = s, hit = inHub(e); end(); if (moved) { b.dataset.skip = '1'; setTimeout(() => { delete b.dataset.skip; }, 50); if (hit) location.hash = `#/eval-${b.dataset.var}`; } });
    b.addEventListener('pointercancel', end);
    b.onclick = () => { if (!b.dataset.skip) location.hash = `#/${b.dataset.var}`; };
  });
}

/** The season of an activity as twelve small blocks, this month outlined. */
export const seasonBar = (a, date = S.today) => `<span class="season" role="img" aria-label="Open months">${[...a.season].map((x, i) => `<i class="${x === '1' ? 'open' : ''} ${i === +date.slice(5, 7) - 1 ? 'now' : ''}">${'JFMAMJJASOND'[i]}</i>`).join('')}</span>`;

export async function home(p) {
  const t = trip.get();
  frame('Fishing Conditions', `${wheel(t)}${skeleton(2)}`, { tab: 'home' });
  wireWheel(document);
  const data = (await loadPlaces([t.where])).get(t.where.id);
  if (p.turn !== S.turn) return;
  const fits = t.where.activities.includes(t.what.id), dates = t.dates.slice(0, 31);
  let answer;
  if (!fits) answer = `<section class="card"><h2>${esc(t.what.short)} at ${esc(t.where.name)}</h2><p>This place is not listed for ${esc(t.what.name.toLowerCase())}.</p><div class="two"><a class="btn center" href="#/eval-where">Find a place</a><a class="btn center" href="#/eval-what">What else is there?</a></div></section>`;
  else {
    const days = dates.map((d) => evalDay(t.where, t.what, d, data)), best = [...days].sort(compare)[0], w = best.windows[0], usable = ['good', 'ok', 'tide'].includes(best.grade);
    const why = !usable && w ? w.factors.filter((f) => f.grade === 'poor').map((f) => f.label.toLowerCase()).join(' and ') : '';
    answer = `<section class="card answer"><div class="row between"><h2 style="margin:0">${usable ? (dates.length > 1 ? `Best: ${dayName(best.date)}` : dayName(best.date)) : dates.length > 1 ? 'No good day in this period' : dayName(best.date)}</h2>${gchip(best)}</div>
      ${usable && w ? `<p class="num"><b>${span(w.start, w.end)}</b></p>${factorChips(w)}<p class="small mute">${esc(stageText(best, data))}</p>${warnList(best.warnings.filter((x) => x.type !== 'danger'))}` :`<p>${best.warnings.some((x) => x.serious) ? `The least bad day has a serious warning: ${esc(best.warnings.find((x) => x.serious).name.toLowerCase())}.` : why ? `Even the best day has poor ${esc(why)}.` : best.grade === 'none' ? 'No suitable tide in these days.' : 'There is not enough information.'}</p>`}
      ${dates.length > 1 ? `<div class="dots wrap">${days.slice(0, 14).map((r) => `<a href="${link(t.what.boat ? 'boat' : 'day', { place: t.where.id, act: t.what.id, date: r.date })}" aria-label="${dShort(r.date)}: ${esc(r.label)}">${dDow(r.date)} ${dNum(r.date)}${gmark(r)}</a>`).join('')}</div>` : ''}
      <div class="two" style="margin-top:8px"><a class="btn center" href="${link(t.what.boat ? 'boat' : 'day', { place: t.where.id, act: t.what.id, date: best.date })}">Details</a><a class="btn center" href="#/eval-when">Calendar</a></div></section>`;
  }
  const [a] = dayBounds(t.from), [, b] = dayBounds(t.to), warns = warningsFor({ place: t.where, activity: null, date: t.from, a, b, data, rules: S.D.rules.rules });
  const s = sunTimes(t.from, t.where.lat, t.where.lon), moon = moonPhasesAround(a + 12 * 36e5), spot = you();
  const m = frame('Fishing Conditions', `${wheel(t)}${problems([data])}${answer}
    <section class="card"><h2>Warnings</h2>${warns.length ? warnList(warns) : `<p class="mute">${data.fx.alerts ? `No official warnings for ${esc(t.where.name)} on these days.` : 'Could not be checked.'}</p>`}</section>
    <section class="card"><h2>Seasons</h2>${S.D.activities.filter((x) => !x.boat).map((x) => { const o = seasonOn(x, t.from, S.D.rules.rules); return `<a class="line" href="${link('sheet', { act: x.id })}"><span>${ICON[x.id]} ${esc(x.short)}</span><span class="chip ${o.open ? 'g-good' : 'g-no'}"><i aria-hidden="true">${o.open ? '✓' : '✕'}</i>${o.open ? 'Open' : 'Closed'}</span></a>`; }).join('')}<p class="small mute">Checked ${dShort(S.D.rules.checked)}. <a href="#/rules">All rules</a></p></section>
    <section class="card"><h2>Sun and moon, ${dShort(t.from)}</h2><p>☀️ ${clock(s.rise)} – ${clock(s.set)}<span class="mute small"> (light from ${clock(s.civil[0])} to ${clock(s.civil[1])})</span></p><p>🌙 ${moon.next ? `${esc(moon.next.name)} ${dShort(localDateString(moon.next.t, TZ))}` : ''}</p></section>
    <section class="card" id="you"><h2>Your location</h2>${spot ? `<p>${esc(t.where.name)} is <b>${milesText(t.where)}</b> away in a straight line. Driving is longer. ${directions(t.where)}</p>` : '<p class="mute">Set it to see distances everywhere in the app.</p>'}<div class="two"><button class="btn" id="gps">Use my phone</button><button class="btn" id="pick">Choose on map</button></div>${spot ? '<p><button class="linkish small" id="forget">Forget my location</button></p>' : ''}<p class="small mute" id="youmsg" role="status">It stays on this phone.</p></section>
    <p class="small mute">For planning only. Look at the water before you go. ${suggest('general', 'The app')}</p>`, { tab: 'home' });
  wireWheel(m); wireRetry(m);
  const set = (lat, lon) => { store.set('you', { lat, lon }); home({ turn: S.turn }); };
  m.querySelector('#gps').onclick = () => { const msg = m.querySelector('#youmsg'); if (!navigator.geolocation) { msg.textContent = 'This browser cannot give a location. Choose on the map.'; return; } msg.textContent = 'Looking…'; navigator.geolocation.getCurrentPosition((g) => set(+g.coords.latitude.toFixed(3), +g.coords.longitude.toFixed(3)), () => { msg.textContent = 'Location is not available. Choose on the map.'; }); };
  m.querySelector('#pick').onclick = () => { const d = dialog('Where are you?', '<p class="small">Tap the map.</p><div id="youmap"></div>'); lineMap(d.querySelector('#youmap'), { items: [], you: you(), onTap: (lat, lon) => { d.close(); set(lat, lon); } }); };
  const f = m.querySelector('#forget'); if (f) f.onclick = () => { store.set('you', null); home({ turn: S.turn }); };
}
