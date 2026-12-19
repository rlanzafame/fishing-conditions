// Starts the app and opens a screen for each address after the #. Query switches for reviewing:
//   ?data=live|real|mixed|calm   ?state=loading|offline|old   ?trip=what,where,from,to (a fixed trip; nothing is remembered)

import { openData } from '../data.js';
import { SAMPLES } from '../sample.js';
import { TZ } from '../verdict.js';
import { localDateString } from '../time.js';
import { S, app, q, esc, store, link, frame, ICON } from './kit.js';
import { home } from './home.js';
import { what, where, when, sheet } from './pick.js';
import { evalWhat, evalWhere, evalWhen } from './best.js';
import { day, boatPage } from './day.js';
import { highlights, tides, sea, rules } from './tabs.js';
import { lowtide } from './lowtide.js';
import { prefs, docs } from './pages.js';
import { addPlace } from './addplace.js';

function add() {
  const m = frame('Add a place', '', { back: true, tab: 'home' });
  addPlace(m, { D: S.D, esc, ICON, save(p) { store.set('places', [...store.get('places', []), p]); location.hash = link('where', { place: p.id, view: 'list', all: 1 }); } });
}

const PAGES = { home, what, where, when, sheet, 'eval-what': evalWhat, 'eval-where': evalWhere, 'eval-when': evalWhen, day, boat: boatPage, highlights, tides, lowtide, sea, rules, add, prefs, docs };
let last = '';
async function route() {
  const me = ++S.turn, [name, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  window.__ready = false;
  const dlg = document.getElementById('dlg'); if (dlg && dlg.open) dlg.close();
  const y = name === last ? scrollY : 0; last = name;
  const p = Object.assign(new URLSearchParams(query), { turn: me });
  try { await (PAGES[name] || home)(p); } catch (e) { console.error(e); app.innerHTML = `<main><div class="card warn"><h3>Something went wrong</h3><p class="small">${esc(e.message)}</p><p><a href="#/home">Go to the home screen</a></p></div></main>`; }
  if (me === S.turn) { const to = p.get('to') && document.getElementById(p.get('to')); if (to) scrollTo(0, to.getBoundingClientRect().top + scrollY - 95); else scrollTo(0, y); window.__ready = true; }
}

if (self !== top) document.documentElement.style.scrollbarWidth = 'none'; // in the review frames, look like a phone

try {
  S.D = await openData({ mode: SAMPLES[q.get('data')] ? q.get('data') : 'live', state: q.get('state') || '', base: new URL('../../data/', import.meta.url).href });
  S.today = localDateString(S.D.now, TZ);
  addEventListener('hashchange', route);
  await route();
} catch (e) {
  console.error(e);
  app.innerHTML = `<main><div class="card warn"><h3>The app could not start</h3><p class="small">${esc(e.message)}</p></div></main>`;
}
