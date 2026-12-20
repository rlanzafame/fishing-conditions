// Home: the circle with What, Where and When, the answer for that trip, and general information.

import { S, esc, trip, frame, skeleton, ICON, IC, rangeText, dayName, dShort, dDow, dNum, span, link, gmark, gchip, factorChips, warnList, warnBadges, dayLink, stageText, loadPlaces, evalDay, problems, wireRetry, dialog, you, store, milesText, directions, clock, suggest, skyLine, span24, tidesLink, gear, ownNote, tuned } from './kit.js';
import { ignores } from '../prefs.js';
import { dayPicture } from './charts.js';
import { kraken, wake } from './kraken.js';
import { moonLine, skyData, SUN } from './sky.js';
import { compare, seasonOn, warningsFor } from '../evaluate.js';
import { dayBounds } from '../verdict.js';
import { sunTimes } from '../sun.js';
import { lineMap } from './map.js';

const ACTIONS = `${gear()}<a class="hbtn" href="#/docs" aria-label="Help">${IC.help}</a>`;
const VARS = [['what', 'What'], ['where', 'Where'], ['when', 'When']];

function wheel(t) {
  const face = { what: ICON[t.what.id], where: IC.pin, when: IC.cal }, value = { what: t.what.short, where: t.where.name, when: rangeText(t.from, t.to) };
  return `<div class="wheel" id="wheel">
    ${VARS.map(([k, n]) => `<button class="var v-${k}" data-var="${k}" aria-label="${n}: ${esc(value[k])}. Tap to choose, or drag to the kraken to evaluate."><span class="face">${face[k]}</span><b>${n}</b><span class="val1">${esc(value[k])}</span></button>`).join('')}
    <button class="hub" id="hub" aria-label="Evaluate: find the best What, Where or When"></button>${kraken()}</div>
    <p class="small mute center tip" id="tip">Drag item to kraken to evaluate options.<br>Selections here are used on other pages.</p>`;
}

/** Tap a variable to choose it; drag it to the Kraken to evaluate it; tap the Kraken to pick which one to evaluate. */
function wireWheel(m) {
  const hub = m.querySelector('#hub'), box = m.querySelector('#wheel'), drag = wake(box);
  hub.onclick = () => {
    const t = trip.get();
    const d = dialog('Find the best…', `<div class="pick3">${[['what', 'What', `at ${t.where.name}, ${rangeText(t.from, t.to)}`], ['where', 'Where', `for ${t.what.name.toLowerCase()}, ${rangeText(t.from, t.to)}`], ['when', 'When', `for ${t.what.name.toLowerCase()} at ${t.where.name}`]].map(([k, n, s]) => `<a class="card" href="#/eval-${k}"><h3>${n}</h3><span class="small mute">${esc(s)}</span></a>`).join('')}</div>`);
    d.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => d.close()));
  };
  box.querySelectorAll('.var').forEach((b) => {
    let s = null;
    const inHub = (e) => { const r = hub.getBoundingClientRect(); return Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < r.width * 0.75; };
    const end = () => { b.style.transform = ''; b.classList.remove('drag'); box.classList.remove('hot', 'ready'); hub.classList.remove('hot'); drag(null); s = null; };
    b.addEventListener('pointerdown', (e) => { s = { x: e.clientX, y: e.clientY, moved: false }; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', (e) => {
      if (!s) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!s.moved && Math.hypot(dx, dy) < 8) return;
      s.moved = true; b.classList.add('drag'); box.classList.add('ready');
      b.style.transform = `translate(${dx}px, ${dy}px)`; const hot = inHub(e); hub.classList.toggle('hot', hot); box.classList.toggle('hot', hot); drag(b.dataset.var, dx, dy);
    });
    b.addEventListener('pointerup', (e) => { if (!s) return; const { moved } = s, hit = inHub(e); end(); if (moved) { b.dataset.skip = '1'; setTimeout(() => { delete b.dataset.skip; }, 50); if (hit) location.hash = `#/eval-${b.dataset.var}`; } });
    b.addEventListener('pointercancel', end);
    b.onclick = () => { if (!b.dataset.skip) location.hash = `#/${b.dataset.var}`; };
  });
}

/** The season of an activity as twelve small blocks, this month outlined. */
export const seasonBar = (a, date = S.today) => `<span class="season" role="img" aria-label="Open months">${[...a.season].map((x, i) => `<i class="${x === '1' ? 'open' : ''} ${i === +date.slice(5, 7) - 1 ? 'now' : ''}">${'JFMAMJJASOND'[i]}</i>`).join('')}</span>`;

/** Your location: from the phone or a tap on the map. Kept only on this phone. */
export function locationCard(where) {
  const spot = you();
  return `<section class="card" id="you"><h2>Your location</h2>${spot ? `<p>${esc(where.name)} is <b>${milesText(where)}</b> away in a straight line. Driving is longer. ${directions(where)}</p>` : '<p class="mute">Set it to see distances everywhere in the app.</p>'}<div class="two"><button class="btn" id="gps">Use my phone</button><button class="btn" id="pick">Choose on map</button></div>${spot ? '<p><button class="linkish small" id="forget">Forget my location</button></p>' : ''}<p class="small mute" id="youmsg" role="status">It stays on this phone.</p></section>`;
}
export function wireLocation(m, redo) {
  const set = (lat, lon) => { store.set('you', { lat, lon }); redo(); };
  m.querySelector('#gps').onclick = () => { const msg = m.querySelector('#youmsg'); if (!navigator.geolocation) { msg.textContent = 'This browser cannot give a location. Choose on the map.'; return; } msg.textContent = 'Looking…'; navigator.geolocation.getCurrentPosition((g) => set(+g.coords.latitude.toFixed(3), +g.coords.longitude.toFixed(3)), () => { msg.textContent = 'Location is not available. Choose on the map.'; }); };
  m.querySelector('#pick').onclick = () => { const d = dialog('Where are you?', '<p class="small">Tap the map.</p><div id="youmap"></div>'); lineMap(d.querySelector('#youmap'), { items: [], you: you(), onTap: (lat, lon) => { d.close(); set(lat, lon); } }); };
  const f = m.querySelector('#forget'); if (f) f.onclick = () => { store.set('you', null); redo(); };
}

export async function home(p) {
  const t = trip.get();
  frame('Fishing Conditions', `<div class="first"><div class="card over"><p class="mute small" role="status">Getting tides and forecasts…</p></div>${wheel(t)}</div>${skeleton(2)}`, { tab: 'home', actions: ACTIONS });
  wireWheel(document);
  const data = (await loadPlaces([t.where])).get(t.where.id);
  if (p.turn !== S.turn) return;
  const fits = t.where.activities.includes(t.what.id), dates = t.dates.slice(0, 31);
  const [a, b] = [dayBounds(t.from)[0], dayBounds(t.to)[1]], warns = warningsFor({ place: t.where, activity: null, date: t.from, a, b, data, rules: S.D.rules.rules });
  let answer, over, look = t.from, win = null;
  if (!fits) over = `<b>${esc(t.where.name)} is not listed for ${esc(t.what.name.toLowerCase())}</b><p class="small"><a href="#/eval-where">Find a place</a></p>`;
  if (!fits) answer = `<section class="card"><h2>${esc(t.what.short)} at ${esc(t.where.name)}</h2><p>This place is not listed for ${esc(t.what.name.toLowerCase())}.</p><div class="two"><a class="btn center" href="#/eval-where">Find a place</a><a class="btn center" href="#/eval-what">What else is there?</a></div></section>`;
  else {
    const days = dates.map((d) => evalDay(t.where, t.what, d, data)), best = [...days].sort(compare)[0], w = best.windows[0], usable = ['good', 'ok', 'tide'].includes(best.grade);
    const why = !usable && w ? w.factors.filter((f) => f.grade === 'poor').map((f) => f.label.toLowerCase()).join(' and ') : '';
    const skip = tuned(t.what).skip; look = best.date; win = usable ? w : null;
    over = `<a class="plainlink" href="${dayLink(best)}"><span class="row between"><b>${usable ? `${dates.length > 1 ? 'Best: ' : ''}${dayName(best.date)}` : dates.length > 1 ? 'No good day' : dayName(best.date)}</b>${gchip(best)}</span></a><div class="row between small"><span class="num">${usable && w ? span24(w.start, w.end) : why ? `Poor ${esc(why)}` : ''}</span>${warnBadges([...warns.map((x) => (x.type === 'danger' && ignores(x.name, skip) ? { ...x, serious: false } : x)), ...best.warnings.filter((x) => x.type !== 'danger' && !warns.some((y) => y.name === x.name))])}</div>`;
    answer = `<section class="card answer"><div class="row between"><h2 style="margin:0">${usable ? (dates.length > 1 ? `Best: ${dayName(best.date)}` : dayName(best.date)) : dates.length > 1 ? 'No good day in this period' : dayName(best.date)}</h2>${gchip(best)}</div>
      ${usable && w ? `<p class="num"><b>${span(w.start, w.end)}</b></p>${factorChips(w)}<p class="small mute">${esc(stageText(best, data))}</p>${warnList(best.warnings.filter((x) => x.type !== 'danger'))}` :`<p>${best.warnings.some((x) => x.serious) ? `The least bad day has a serious warning: ${esc(best.warnings.find((x) => x.serious).name.toLowerCase())}.` : why ? `Even the best day has poor ${esc(why)}.` : best.grade === 'none' ? 'No suitable tide in these days.' : 'There is not enough information.'}</p>`}${ownNote(t.what)}
      ${dates.length > 1 ? `<div class="dots wrap">${days.slice(0, 14).map((r) => `<a href="${link(t.what.boat ? 'boat' : 'day', { place: t.where.id, act: t.what.id, date: r.date })}" aria-label="${dShort(r.date)}: ${esc(r.label)}">${dDow(r.date)} ${dNum(r.date)}${gmark(r)}</a>`).join('')}</div>` : ''}
      <div class="two" style="margin-top:8px"><a class="btn center" href="${link(t.what.boat ? 'boat' : 'day', { place: t.where.id, act: t.what.id, date: best.date })}">Details</a><a class="btn center" href="#/eval-when">Calendar</a></div></section>`;
  }
  // the best day (or the first one) as a picture; it only shows where the screen is tall enough
  if (data.hilo) over += `<a class="plainlink pic" href="${tidesLink(t.where, look, win)}">${dayPicture({ date: look, hilo: data.hilo, offset: data.offset, sun: sunTimes(look, t.where.lat, t.where.lon), win, sky: skyData(t.where, look) })}</a><div class="pic row between small mute"><span><i class="k6"></i>0 ft tide</span><button class="moonbtn" ${skyData(t.where, look)}>${moonLine(look)}</button></div>`;
  const s = sunTimes(t.from, t.where.lat, t.where.lon);
  const m = frame('Fishing Conditions', `<div class="first"><div class="card over">${over}</div>${wheel(t)}</div>${problems([data])}${answer}
    <section class="card"><h2>Warnings</h2>${warns.length ? warnList(warns) : `<p class="mute">${data.fx.alerts ? `No official warnings for ${esc(t.where.name)} on these days.` : 'Could not be checked.'}</p>`}</section>
    <section class="card"><h2>Seasons</h2>${S.D.activities.filter((x) => !x.boat).map((x) => { const o = seasonOn(x, t.from, S.D.rules.rules); return `<a class="line" href="${link('sheet', { act: x.id })}"><span>${ICON[x.id]} ${esc(x.short)}</span><span class="chip ${o.open ? 'g-good' : 'g-no'}"><i aria-hidden="true">${o.open ? '✓' : '✕'}</i>${o.open ? 'Open' : 'Closed'}</span></a>`; }).join('')}<p class="small mute">Checked ${dShort(S.D.rules.checked)}. <a href="#/rules">All rules</a></p></section>
    <section class="card"><h2>Sun and moon, ${dShort(t.from)}</h2>${skyLine(t.where, t.from)}<p class="small mute">${SUN} Light from ${clock(s.civil[0])} to ${clock(s.civil[1])}. Tap for more.</p></section>
    ${locationCard(t.where)}
    <p class="small mute">For planning only. Look at the water before you go. ${suggest('general', 'The app')}</p>`, { tab: 'home', actions: ACTIONS });
  wireWheel(m); wireRetry(m);
  wireLocation(m, () => home({ turn: S.turn }));
}
