// Preferences: your own limits. Every change is kept on the phone at once and used by every answer in the app.

import { S, esc, frame, trip, prefs, suggest, dialog, ICON } from './kit.js';
import { fields, same, say, describe, setLevel, levelOf, setSkip, skipsAll, LEVELS, SKIPS } from '../prefs.js';
import { locationCard, wireLocation } from './home.js';

const BOAT_NOTE = '<p class="small mute">Over the OK limit means stay in. The app’s limits for wind (15 knots) and chop (2 ft) come from <a href="https://content-calpoly-edu.s3.amazonaws.com/marine/1/images/Marine_Ops/Pier_Guidelines/CCMS_boating_manual.pdf" target="_blank" rel="noopener">Cal Poly’s boating rules</a> for trained crews. The others are starting guesses. Boat limits cannot be ignored.</p>';
const DARK_NOTE = '<p class="small mute">Only low tides in daylight are used here.</p>';

export function prefsPage(p) {
  const acts = S.D.activities, t = trip.get(), k = p.kept || {}, of = (id) => acts.find((a) => a.id === id);
  const open = new Set(k.open || ['shore', p.get('act') || t.what.id]);
  // the example beside each choice: what it means for crab
  const crab = of('crab-shore'), about = { careful: 'About a third lower', app: 'The app’s own limits', less: 'About a third higher' };
  const example = (level) => { const mine = setLevel({}, level, acts, S.D.boat)[crab.id] || {}, v = (key) => mine[key] || fields(crab).find((f) => f.key === key).app; return `${about[level]}. Crab: waves OK up to ${v('waves')[1]} ft, wind up to ${v('wind')[1]} knots.`; };
  let undo = null, m = null;
  S.save = () => ({ open: [...open] });

  const value = (a, f) => (prefs.get()[a.id] || {})[f.key] ?? f.app;
  const skipped = (a, f) => ((prefs.get()[a.id] || {}).skip || []).includes(f.key);
  const inputs = (a, f) => {
    const v = value(a, f), one = (i, x, name) => `<input type="range" data-f="${a.id}|${f.key}|${i}" min="${f.min}" max="${f.max}" step="${f.step}" value="${x}" aria-label="${esc(a.name)}, ${f.name.toLowerCase()}${name}">`;
    if (f.kind === 'one') return one(0, v, '');
    return `<div class="duo ${f.least ? 'least' : ''}"><i class="track"></i>${one(0, v[0], f.least ? ', good from' : ', good up to')}${one(1, v[1], f.least ? ', OK from' : ', OK up to')}</div>`;
  };
  const row = (a, f) => `<div class="lim-row" data-row="${a.id}|${f.key}"><div class="row between"><b>${f.name}</b>${f.skip ? `<label class="ign"><input type="checkbox" data-skip="${a.id}|${f.key}" aria-label="${esc(a.name)}, ignore ${f.name.toLowerCase()}"> Ignore</label>` : ''}</div>
    ${f.kind === 'switch' ? '' : `<p class="num val2"></p>${inputs(a, f)}`}${f.hint ? `<p class="small mute">${esc(f.hint)}</p>` : ''}<p class="small appval" hidden></p></div>`;

  /** Words, colors and marks, in place: the sliders stay, so a drag is not interrupted. */
  const paint = () => {
    const all = prefs.get();
    for (const a of acts) {
      let n = 0;
      for (const f of fields(a, S.D.boat)) {
        const el = m.querySelector(`[data-row="${a.id}|${f.key}"]`), v = value(a, f), off = skipped(a, f), moved = f.kind !== 'switch' && !same(f, v);
        n += moved + off; el.classList.toggle('changed', moved || off); el.classList.toggle('off', off);
        if (f.kind !== 'switch') {
          const s = say(f, v); el.querySelector('.val2').textContent = off ? 'Ignored: shown, but not counted' : s[0].toUpperCase() + s.slice(1);
          const l = el.querySelectorAll('input[type=range]');
          l.forEach((x, i) => { x.value = f.kind === 'two' ? v[i] : v; x.disabled = off; x.setAttribute('aria-valuetext', f.kind === 'two' ? `${v[i]} ${f.unit}` : s); });
          if (f.kind === 'two') { const pc = (x) => `${Math.min(100, (100 * (x - f.min)) / (f.max - f.min))}%`, duo = el.querySelector('.duo'); duo.style.setProperty('--a', pc(Math.min(...v))); duo.style.setProperty('--b', pc(Math.max(...v))); l[0].style.zIndex = v[0] > (f.min + f.max) / 2 ? 2 : 1; l[1].style.zIndex = v[0] > (f.min + f.max) / 2 ? 1 : 2; }
        }
        const back = el.querySelector('.appval'); back.hidden = !moved;
        if (moved) { const s = `Default: ${say(f, f.app)}`; if (back.dataset.s !== s) { back.dataset.s = s; back.innerHTML = `${esc(s)} <button class="linkish" data-undo="${a.id}|${f.key}" aria-label="${esc(a.name)}, ${f.name.toLowerCase()}: back to the default">Use default</button>`; } }
        const box = el.querySelector('[data-skip]'); if (box) box.checked = off;
      }
      const b = m.querySelector(`#p-${a.id} .badge2`); b.hidden = !n; b.textContent = `${n} changed`;
    }
    const lv = levelOf(all, acts, S.D.boat), any = Object.keys(all).length > 0;
    m.querySelectorAll('[data-level]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.level === lv));
    m.querySelectorAll('[data-all]').forEach((b) => b.setAttribute('aria-pressed', skipsAll(all, b.dataset.all, acts, S.D.boat)));
    const own = m.querySelector('#mine'); own.hidden = !!lv && lv !== 'less'; own.textContent = lv ? 'Only for people who know these waters.' : 'None is selected, because you set your own limits below. Picking one replaces your wave and wind limits.';
    m.querySelector('#share').disabled = m.querySelector('#reset').disabled = !any;
  };
  /** Save; `note` is for changes of many values at once, which can be taken back. */
  const save = (next, note = '') => {
    undo = note ? prefs.get() : null; prefs.set(next); paint();
    const s = m.querySelector('#msg'); s.innerHTML = note ? `${esc(note)} <button class="linkish" id="undo">Undo</button>` : '';
    s.hidden = !note; clearTimeout(s.t); if (note) s.t = setTimeout(() => { s.hidden = true; }, 10000);
  };
  const put = (id, key, v) => ({ ...prefs.get(), [id]: { ...prefs.get()[id], [key]: v } });

  const part = (a) => `<details class="card fold pact" id="p-${a.id}" ${open.has(a.id) ? 'open' : ''}><summary><span aria-hidden="true">${ICON[a.id]}</span> ${esc(a.name)} <span class="badge2" hidden></span></summary>${fields(a, S.D.boat).map((f) => row(a, f)).join('')}${a.boat ? BOAT_NOTE : a.windows ? '' : DARK_NOTE}</details>`;
  const draw = () => {
    m = frame('Preferences', `<p class="small mute">Your limits are used by every answer in the app. They stay on this phone.</p>
      <details class="card fold pact" id="p-shore" ${open.has('shore') ? 'open' : ''}><summary><span aria-hidden="true">🏖️</span> All shore trips</summary>
        <h3 class="pt">Wave and wind limits <span class="small mute">pick one</span></h3>
        <div class="picks" role="group" aria-label="Wave and wind limits, pick one">${LEVELS.map(([id, n]) => `<button data-level="${id}"><span class="radio" aria-hidden="true"></span><span>${n}<small>${example(id)}</small></span></button>`).join('')}</div><p class="small mute" id="mine"></p>
        <div class="sep"></div><h3 class="pt">Leave out <span class="small mute">separate from the limits above</span></h3>
        <div class="picks" role="group" aria-label="Leave out">${SKIPS.map(([id, n]) => `<button data-all="${id}"><span class="tickbox" aria-hidden="true"></span><span>${n}</span></button>`).join('')}</div>
        <p class="small mute">What you ignore is still shown, also official warnings about it, but it does not count. Other warnings, closures and seasons always count.</p></details>
      ${acts.filter((a) => a.boat).map(part).join('')}
      <h2>By species</h2>${acts.filter((a) => !a.boat).map(part).join('')}
      <div class="two"><button class="btn" id="reset">Reset all limits</button><button class="btn" id="share">Share my limits</button></div>
      ${locationCard(t.where)}<p>${suggest('general', 'Preferences', 'Suggest a preference')}</p><p class="toast" id="msg" role="status" hidden></p>`, { back: true, tab: 'home' });
    paint();
    wireLocation(m, draw);
    m.querySelectorAll('.pact').forEach((d) => { d.ontoggle = () => { if (d.open) open.add(d.id.slice(2)); else open.delete(d.id.slice(2)); }; });
    m.querySelectorAll('[data-f]').forEach((x) => {
      const [id, key, i] = x.dataset.f.split('|'), f = fields(of(id), S.D.boat).find((y) => y.key === key);
      x.oninput = () => {
        if (f.kind === 'one') { save(put(id, key, +x.value)); return; }
        const v = [...value(of(id), f)], o = 1 - i; v[i] = +x.value;
        // good can never be worse than OK: one handle pushes the other
        if (f.least ? v[0] < v[1] : v[0] > v[1]) v[o] = v[i];
        save(put(id, key, v));
      };
    });
    m.querySelectorAll('[data-skip]').forEach((x) => { const [id, key] = x.dataset.skip.split('|'); x.onchange = () => save(setSkip(prefs.get(), key, x.checked, [of(id)], acts, S.D.boat)); });
    m.querySelectorAll('[data-level]').forEach((b) => { b.onclick = () => save(setLevel(prefs.get(), b.dataset.level, acts, S.D.boat), `${LEVELS.find((l) => l[0] === b.dataset.level)[1]} limits set for crab, clams and mussels.`); });
    m.querySelectorAll('[data-all]').forEach((b) => { b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; save(setSkip(prefs.get(), b.dataset.all, on, acts, acts, S.D.boat), on ? `${b.textContent}: set for shore trips.` : 'It counts again.'); }; });
    m.querySelector('#reset').onclick = () => save({}, 'All limits are back to default.');
    m.querySelector('#share').onclick = share;
    m.onclick = (e) => {
      const b = e.target.closest('[data-undo]');
      if (b) { const [id, key] = b.dataset.undo.split('|'); save(put(id, key, undefined)); m.querySelector(`[data-f="${id}|${key}|0"]`).focus({ preventScroll: true }); }
      if (e.target.closest('#undo') && undo) save(undo);
    };
  };
  draw();
}

/** Shows the text first: it becomes public. */
function share() {
  const text = `My limits:\n\n${describe(prefs.get(), S.D.activities, S.D.boat)}`;
  const url = `https://github.com/rlanzafame/fishing-conditions/issues/new?${new URLSearchParams({ template: 'general.yml', title: '[general] My limits', about: 'My limits', page: 'prefs', change: text })}`;
  const d = dialog('Share my limits', `<p>This opens a filled-in form on GitHub. You need a GitHub account, and <b>everyone can read it</b>. Your location is not included.</p><pre class="sharetext">${esc(text)}</pre><div class="two"><button class="btn" id="copy">Copy the text</button><a class="btn main center" href="${esc(url)}" target="_blank" rel="noopener">Open GitHub</a></div>`);
  d.querySelector('#copy').onclick = async (e) => { try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Could not copy'; } };
}
