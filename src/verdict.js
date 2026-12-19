// Turning numbers into Good / Caution / No / Not known yet. Two rules everywhere:
// the worst factor decides, and missing data is never Good.

import { at } from './nws.js';
import { levelAt, lowWindows, chance, tideDirection } from './tide.js';
import { sunTimes, lightWindow } from './sun.js';
import { zonedToEpoch, addDaysToDateString } from './time.js';

export const TZ = 'America/Los_Angeles';
const HOUR = 36e5;
const RANK = { good: 0, caution: 1, unknown: 2, no: 3 };
export const WORDS = { good: 'Good', caution: 'Caution', no: 'No', unknown: 'Not known yet' };

/** Worst of a list. 'unknown' outranks 'caution' but not 'no': a known danger stands whatever else is missing. */
export const worst = (list) => list.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), 'good');

/** Grade where small is better (wind, waves). */
export const under = (v, { green, yellow }) => (v == null || Number.isNaN(v) ? 'unknown' : v <= green ? 'good' : v <= yellow ? 'caution' : 'no');
/** Grade where large is better (visibility, wave period per foot). */
export const over = (v, { green, yellow }) => (v == null || Number.isNaN(v) ? 'unknown' : v >= green ? 'good' : v >= yellow ? 'caution' : 'no');

export const dayBounds = (date) => {
  const f = (s) => { const [y, m, d] = s.split('-').map(Number); return zonedToEpoch(y, m, d, 0, 0, TZ); };
  return [f(date), f(addDaysToDateString(date, 1))];
};

const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
const peak = (rows, a, b) => { let m = null; for (const [s, e, v] of rows || []) if (overlap(s, e, a, b) > 0 && (m === null || v > m)) m = v; return m; };

/**
 * Daylight low tides on a date. Returns the best stretch or null:
 * { start, end (cut to daylight), low: [t, predicted], real, chance, offset, sun, light }.
 * `tableOnly` is true when the tide table says yes but the likely real level says no.
 */
export function bestLow({ hilo, offset, place, date, limit, daylight }) {
  const [d0, d1] = dayBounds(date);
  const sun = sunTimes(date, place.lat, place.lon);
  const light = daylight ? lightWindow(sun, daylight) : [d0, d1];
  let best = null;
  for (const r of hilo) {
    if (r[2] !== 'L' || r[0] < d0 - 3 * HOUR || r[0] > d1 + 3 * HOUR) continue;
    const off = offset ? offset.at(r[0]) : 0;
    const c = chance(r[1], limit, offset, r[0]);
    // the stretch is drawn from the likely real level; for a 'maybe' that does not reach it, from the optimistic end
    const slack = c === 'maybe' && r[1] + off >= limit && offset ? offset.typical(r[0]) : 0;
    const w = lowWindows(hilo, limit - off + slack, r[0] - 1, r[0] + 1)[0];
    const table = lowWindows(hilo, limit, r[0] - 1, r[0] + 1)[0];
    const cut = (x) => x && overlap(x.start, x.end, light[0], light[1]) >= 0.5 * HOUR && { start: Math.max(x.start, light[0]), end: Math.min(x.end, light[1]) };
    const use = c !== 'no' && cut(w);
    const inTable = !!cut(table);
    if (!use && !inTable) continue;
    const day = (use || cut(table)).start;
    if (day < d0 || day >= d1) continue;
    const item = { ...(use || cut(table)), low: [r[0], r[1]], real: offset ? r[1] + off : null, chance: use ? c : 'no', inTable, tableOnly: !use && inTable, dark: r[0] < light[0] || r[0] > light[1], sun, light };
    const score = (x) => ({ likely: 2, maybe: 1, no: 0 })[x.chance] * 1e9 + (x.end - x.start) / 1e3;
    if (!best || score(item) > score(best)) best = item;
  }
  return best;
}

const BEACH_ALERTS = /surf|beach|tsunami|rip|coastal flood|storm|hurricane|high wind|gale/i;
const HARBOR_ALERTS = /tsunami|coastal flood|storm|hurricane|high wind|wind advisory|gale|thunder/i;
const MARINE_ALERTS = /small craft|gale|storm|hurricane|hazardous seas|rough bar|marine|fog|tsunami|surf/i;
const SERIOUS = /warning|high surf|beach hazard|tsunami/i;

/** Alerts that matter for this kind of place between a and b. */
export const alertsFor = (alerts, kind, a, b) => (alerts || []).filter((x) => (kind === 'boat' ? MARINE_ALERTS : kind === 'harbor' ? HARBOR_ALERTS : BEACH_ALERTS).test(x.event) && overlap(x.start, x.end || x.start + 864e5, a, b) > 0);

/**
 * A shore trip on a date. `fx` = { grid, alerts, surf } (each may be null).
 * Returns { verdict, factors: [{ key, label, verdict, value, why }], low, span }.
 */
export function assessShore({ place, activity, date, hilo, offset, fx, limit = activity.tideMax }) {
  const factors = [];
  const sun = sunTimes(date, place.lat, place.lon);
  let span = [sun.rise, sun.set];
  let low = null;
  if (limit != null) {
    low = hilo ? bestLow({ hilo, offset, place, date, limit, daylight: activity.daylight }) : null;
    if (!hilo) factors.push({ key: 'tide', label: 'Tide', verdict: 'unknown', value: 'No tide data', why: 'NOAA could not be reached.' });
    else if (!low || low.chance === 'no') factors.push({ key: 'tide', label: 'Tide', verdict: 'no', low, limit });
    else { factors.push({ key: 'tide', label: 'Tide', verdict: low.chance === 'likely' ? 'good' : 'caution', low, limit }); span = [low.start, low.end]; }
  }
  const grid = fx && fx.grid;
  if (activity.surf && place.kind === 'beach') {
    const day = fx && fx.surf && fx.surf.days.find((d) => d.date === date);
    if (day) {
      const top = day.surf.reduce((a, b) => (b.hi > a.hi ? b : a));
      factors.push({ key: 'surf', label: 'Surf', verdict: under(top.hi, activity.surf), value: `${top.lo}–${top.hi} ft`, why: top.facing ? `Highest in the forecast, on ${top.facing.toLowerCase()} facing beaches.` : 'Weather Service surf forecast.' });
    } else {
      const s = peak(grid && grid.seas, ...span);
      factors.push({ key: 'surf', label: 'Waves offshore', verdict: under(s, activity.surf), value: s == null ? 'No forecast yet' : `${Math.round(s)} ft`, why: s == null ? 'Forecasts reach about 5 to 7 days ahead.' : 'No surf forecast for this day yet, so this uses waves offshore. Surf can be higher.' });
    }
  }
  const wind = peak(grid && grid.wind, ...span);
  factors.push({ key: 'wind', label: 'Wind', verdict: under(wind, activity.wind), value: wind == null ? 'No forecast yet' : `${Math.round(wind)} kt`, why: wind == null ? 'Forecasts reach about 7 days ahead.' : 'Strongest forecast during the trip.' });
  addAlerts(factors, fx, place.kind, span);
  return { verdict: worst(factors.map((f) => f.verdict)), factors, low, span, sun };
}

function addAlerts(factors, fx, kind, span) {
  if (!fx || !fx.alerts) factors.push({ key: 'alerts', label: 'Warnings', verdict: 'unknown', value: 'Could not check', why: 'The Weather Service could not be reached.' });
  else for (const a of alertsFor(fx.alerts, kind, ...span)) factors.push({ key: 'alerts', label: 'Warning', verdict: kind === 'boat' || SERIOUS.test(a.event) ? 'no' : 'caution', value: a.event, why: a.headline });
}

/** Every boat factor at one time. */
export function boatHour({ place, boat, t, hilo, fx }) {
  const g = (fx && fx.grid) || {};
  const v = { wind: at(g.wind, t), gust: at(g.gust, t), chop: at(g.chop, t), seas: at(g.seas, t), period: at(g.period, t), vis: at(g.vis, t), windDir: at(g.windDir, t), swellDir: at(g.swellDir, t) };
  const r = { wind: under(v.wind, boat.wind), gust: under(v.gust, boat.gust) };
  if (place.sheltered) {
    // the Weather Service gives 0 for waves here: that means "not worked out", not "flat"
    v.seas = v.chop = v.period = null;
  } else {
    r.chop = under(v.chop, boat.chop);
    r.seas = under(v.seas, boat.seas);
    v.steep = v.seas > 0 && v.period != null ? v.period / v.seas : v.seas === 0 ? 99 : null;
    r.steep = v.seas != null && v.seas <= 2 ? 'good' : over(v.steep, boat.steep);
  }
  // visibility is only forecast about a day ahead, so a missing value is reported but does not block
  if (v.vis != null) r.vis = over(v.vis, boat.vis);
  const hz = (at(g.hazards, t) || []).filter((h) => /^(SC|GL|SR|HF|SE|RB|SI|SW|MA|MF)\./.test(h));
  if (hz.length) r.hazard = 'no';
  return { t, values: v, grades: r, hazards: hz, tide: hilo ? tideDirection(hilo, t) : null, verdict: worst(Object.values(r)) };
}

/** Crossing the Tomales mouth at time t: never better than caution. */
export function mouthAt({ boat, t, hilo, seaGrid }) {
  const seas = at(seaGrid && seaGrid.seas, t);
  const dir = hilo ? tideDirection(hilo, t) : null;
  if (seas == null || !dir) return { verdict: 'unknown', seas, dir };
  return { verdict: seas > (dir === 'falling' ? boat.mouth.ebb : boat.mouth.flood) ? 'no' : 'caution', seas, dir };
}

/**
 * A boat day: hours between sunrise and sunset, and the best run of at least `need` hours.
 * Returns { verdict, hours, run: [start, end] | null, alerts, mouth }.
 */
export function assessBoat({ place, boat, date, hilo, fx, need = 3 }) {
  const sun = sunTimes(date, place.lat, place.lon);
  const hours = [];
  for (let t = Math.ceil(sun.rise / HOUR) * HOUR; t < sun.set; t += HOUR) hours.push(boatHour({ place, boat, t, hilo, fx }));
  const alerts = fx && fx.alerts ? alertsFor(fx.alerts, 'boat', sun.rise, sun.set) : null;
  for (const h of hours) {
    if (!alerts) h.verdict = worst([h.verdict, 'unknown']);
    else if (alerts.some((a) => h.t >= a.start && h.t < (a.end || Infinity))) { h.verdict = 'no'; h.grades.hazard = 'no'; }
  }
  const run = (ok) => { let best = null, s = -1; for (let i = 0; i <= hours.length; i++) { if (i < hours.length && ok(hours[i].verdict)) { if (s < 0) s = i; } else if (s >= 0) { if (i - s >= need && (!best || i - s > best[1] - best[0])) best = [s, i]; s = -1; } } return best && [hours[best[0]].t, hours[best[1] - 1].t + HOUR]; };
  let verdict = 'no', r = run((v) => v === 'good');
  if (r) verdict = 'good';
  else if ((r = run((v) => v === 'good' || v === 'caution'))) verdict = 'caution';
  else if (hours.some((h) => h.verdict === 'unknown') && hours.filter((h) => h.verdict === 'no').length <= hours.length - need) verdict = 'unknown';
  const mouth = place.mouth ? hours.map((h) => ({ t: h.t, ...mouthAt({ boat, t: h.t, hilo, seaGrid: fx && fx.seaGrid }) })) : null;
  return { verdict, hours, run: r, alerts, mouth, sun };
}

/** The factors that stop or limit a boat day most often: [{ key, verdict }] worst first. */
export function boatReasons(day) {
  const n = {};
  for (const h of day.hours) for (const [k, v] of Object.entries(h.grades)) if (v !== 'good') { n[k] = n[k] || { key: k, verdict: 'good', hours: 0 }; n[k].verdict = worst([n[k].verdict, v]); n[k].hours++; }
  return Object.values(n).sort((a, b) => RANK[b.verdict] - RANK[a.verdict] || b.hours - a.hours);
}

export { levelAt };
