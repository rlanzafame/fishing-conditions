// Loads everything a page needs, live or from the saved sample, and never throws: every answer is
// { value, error, time } so a page can say exactly what is missing.

import * as noaa from './noaa.js';
import * as nws from './nws.js';
import { makeOffset } from './tide.js';
import { makeSample } from './sample.js';
import { prepare } from './rules.js';
import { beachUrl, nowSizeUrl, nowSize, nowUrl, parseBeach, makeBeach } from './waves.js';

const DAY = 864e5, MIN = 60e3;
/** A forecast older than this is not used for verdicts. */
export const STALE_MS = 24 * 60 * MIN;

/**
 * Read a web address. Servers sometimes leave one request hanging while the next is answered at once, so a second request
 * starts after `slow` ms and the first answer wins. A server error is tried again, three requests in all. Gives up after `stop` ms.
 */
export async function getJson(url, as = 'json', { slow = 6000, stop = 25000, pause = 1000 } = {}) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), stop);
  let next;
  try {
    return await new Promise((ok, no) => {
      let count = 0, open = 0;
      const read = async () => {
        const r = await fetch(url, { signal: ctl.signal });
        if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
        return r[as]();
      };
      const start = () => {
        clearTimeout(next); count++; open++;
        if (count < 2) next = setTimeout(start, slow);
        read().then(ok, (e) => {
          open--;
          if (ctl.signal.aborted) no(new Error('no answer in time'));
          else if (e.status && e.status < 500) no(e);
          else if (count < 3) { clearTimeout(next); next = setTimeout(start, pause * count); } else if (!open) no(e);
        });
      };
      ctl.signal.addEventListener('abort', () => no(new Error('no answer in time')));
      start();
    });
  } finally { clearTimeout(timer); clearTimeout(next); ctl.abort(); }
}

/** Remember parsed answers for this tab, so moving between pages does not download again. */
async function cached(key, ttl, load) {
  try { const s = JSON.parse(sessionStorage.getItem(key)); if (s && Date.now() - s.t < ttl) return s.v; } catch { /* unreadable: load again */ }
  const v = await load();
  try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v })); } catch { /* storage full: fine */ }
  return v;
}

/**
 * mode: 'live' | 'real' | 'mixed' | 'calm'. state (for reviewing the design): '' | 'loading' | 'offline' | 'old'.
 * base: path to the data folder.
 */
export async function openData({ mode = 'live', state = '', base = '../data/' }) {
  const file = async (n) => (await fetch(base + n)).json();
  const [P, A, rules] = await Promise.all([file('places.json'), file('activities.json'), file('rules.json')]);
  const sample = mode === 'live' ? null : makeSample(await file('sample/real.json'), mode);
  const now = sample ? sample.fetched : Date.now();
  const memo = new Map();
  const once = (key, fn) => {
    if (!memo.has(key)) memo.set(key, (async () => {
      if (state === 'loading') return new Promise(() => {});
      if (state === 'offline') return { value: null, error: 'No connection' };
      try { return { value: await fn(), error: null }; } catch (e) { memo.delete(key); return { value: null, error: e.message }; }
    })());
    return memo.get(key);
  };
  const need = (v) => { if (v == null) throw new Error('not in the sample'); return v; };

  // Tide predictions come with the app (data/tides.json). NOAA is asked for other stations, and when the file runs out.
  let tideFile = null;
  const savedTide = async (s) => {
    const f = await (tideFile ||= file('tides.json').catch(() => null)), rows = f && f.stations[s] ? noaa.unpackHilo(f.stations[s]).filter((r) => r[0] > now - 3 * DAY && r[0] < now + 400 * DAY) : [];
    return { rows, full: rows.length > 0 && rows[0][0] < now - 2 * DAY && rows.at(-1)[0] > now + 370 * DAY };
  };
  const hilo = (s) => once(`hilo ${s}`, async () => {
    if (sample && sample.hilo[s]) return sample.hilo[s];
    const saved = await savedTide(s);
    if (saved.full) return saved.rows;
    try { return await cached(`fc hilo ${s}`, 12 * 60 * MIN, async () => noaa.parseHilo(await getJson(noaa.hiloUrl(s, now - 3 * DAY, now + 400 * DAY)))); } catch (e) { if (saved.rows.length && saved.rows[0][0] < now - DAY) return saved.rows; throw e; }
  });
  const offset = (g) => once(`level ${g}`, async () => {
    const diff = (sample && sample.level[g]) || await cached(`fc level ${g}`, 30 * MIN, async () => {
      const [o, p] = await Promise.all([getJson(noaa.levelUrl(g, now - 30 * DAY, now)), getJson(noaa.predHourlyUrl(g, now - 30 * DAY, now))]);
      const m = new Map(noaa.parseSeries(p));
      return noaa.parseSeries(o).filter(([t]) => m.has(t)).map(([t, v]) => [t, +(v - m.get(t)).toFixed(3)]);
    });
    const off = makeOffset(diff, now);
    if (!off) throw new Error('no recent measurements');
    return off;
  });
  const grid = (c) => once(`grid ${c}`, async () => {
    const g = sample ? need(sample.grid[c]) : await cached(`fc grid ${c}`, 30 * MIN, async () => nws.parseGrid(await getJson(nws.gridUrl(c))));
    return state === 'old' ? { ...g, updated: now - 2.2 * DAY } : g;
  });
  const alerts = (z) => once(`alerts ${z}`, async () => (sample ? need(sample.alerts[z]) : cached(`fc alerts ${z}`, 10 * MIN, async () => nws.parseAlerts(await getJson(nws.alertsUrl(z))))));
  const product = (type) => once(`product ${type}`, () => cached(`fc ${type}`, 30 * MIN, () => nws.latestProduct(type, getJson)));
  const text = async (type, zone, key, parse) => {
    if (!zone) return { value: null, error: null };
    if (sample) return once(`${type} ${zone}`, async () => need(sample[key][zone]));
    const p = await product(type);
    return p.value ? { value: parse(p.value, zone), error: null } : p;
  };
  const beach = (b) => once(`beach ${b.id}`, async () => {
    const raw = sample ? need(sample.beach[b.id]) : await cached(`fc beach ${b.id}`, 60 * MIN, async () => {
      const get = async (url) => parseBeach(await getJson(url, 'text'));
      const soft = (x) => x.catch(() => null); // the second model and the recent hours are extras
      const [main, other, recent] = await Promise.all([soft(get(beachUrl(b.id, 'ecmwf_fc'))), soft(get(beachUrl(b.id, 'forecast'))), soft(getJson(nowSizeUrl(b.id), 'text').then((t) => get(nowUrl(b.id, nowSize(t)))))]);
      if (!main && !other) throw new Error('not available');
      return { main: main || other, other: main ? other : null, recent };
    });
    const v = makeBeach(raw, b.depth, now);
    if (!v) throw new Error('too old');
    return v;
  });
  const current = (c) => once(`current ${c}`, async () => (sample ? need(sample.current[c]) : cached(`fc current ${c}`, 12 * 60 * MIN, async () => noaa.parseCurrents(await getJson(noaa.currentUrl(c, now - DAY, now + 29 * DAY))))));

  /** Everything for one place: { hilo, offset, fx, marine, errors, updated, stale }. fx is null when it is too old to trust. */
  async function load(place) {
    const [h, o, g, sg, su, ma, be, ...al] = await Promise.all([hilo(place.tide), offset(place.gauge), grid(place.grid), place.seaGrid ? grid(place.seaGrid) : { value: null, error: null },
      text('SRF', place.surfZone, 'surf', nws.parseSurf), text('CWF', place.marineZone, 'marine', nws.parseMarine), place.beach ? beach(place.beach) : { value: null, error: null }, ...place.zones.map(alerts)]);
    const updated = g.value ? g.value.updated : null;
    const stale = updated != null && now - updated > STALE_MS;
    const seen = new Set();
    const list = al.some((a) => a.error) ? null : al.flatMap((a) => a.value).filter((a) => !seen.has(a.event + a.start) && seen.add(a.event + a.start));
    const errors = [];
    if (h.error) errors.push(['Tides', h.error]);
    if (o.error) errors.push(['Measured water level', o.error]);
    if (g.error) errors.push(['Wind and waves', g.error]);
    if (sg.error) errors.push(['Waves offshore', sg.error]);
    if (su.error) errors.push(['Surf forecast', su.error]);
    if (be.error) errors.push(['Waves at the beach', be.error]);
    if (!list) errors.push(['Warnings', al.find((a) => a.error).error]);
    return { hilo: h.value, offset: o.value, fx: stale ? { grid: null, seaGrid: null, alerts: list, surf: null, beach: null } : { grid: g.value, seaGrid: sg.value, alerts: list, surf: su.value, beach: be.value }, marine: ma.value, updated, stale, errors };
  }

  return { mode, state, now, sample: !!sample, builtIn: P.places, activities: A.activities, boat: A.boat, rules: prepare(rules, P.places), load, current, hilo, coast: () => file('coast.json'), stations: () => file('stations-ca.json'), beachPoints: async () => (await file('beach-points.json')).points, point: (lat, lon) => getJson(nws.pointUrl(lat, lon)) };
}
