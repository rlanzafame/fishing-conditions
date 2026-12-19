// One answer for an activity at a place on a day, the same shape for every activity. Three things are kept apart:
//   suitability  how well the day fits the activity: good, ok, poor
//   safety       warnings; a serious one, or a closure, overrides a good day
//   certainty    how far the forecasts reach: 'official', 'early' (no official surf forecast yet), 'tide' (tide only)
// There is no score. Days and places are sorted by plain rules in `compare`.
// What the user ignores (activity.skip, see prefs.js) keeps its value but gets the grade 'skip', and the label says so.

import { at } from './nws.js';
import { levelAt } from './tide.js';
import { sunTimes } from './sun.js';
import { assessShore, assessBoat, boatReasons, alertsFor, dayBounds, TZ } from './verdict.js';
import { stepAt, officialSurf } from './waves.js';
import { localDateString } from './time.js';
import { ignores, WORD } from './prefs.js';
import { applies, openTime, shutAt } from './rules.js';

const HOUR = 36e5, MIN = 6e4;
const SERIOUS = /warning|high surf|beach hazard|tsunami|small craft|gale|storm|hazardous seas/i;

/** Where an official alert can be read in full. */
export const alertUrl = (zone) => `https://forecast.weather.gov/wwamap/wwatxtget.php?cwa=mtr&wwa=all${zone ? `&zone=${zone}` : ''}`;
const ALERTS_PAGE = 'https://www.weather.gov/mtr/', CDIP = 'https://cdip.ucsd.edu/';

export const GRADE = { good: 'Good', ok: 'OK', poor: 'Poor', no: 'No', unknown: 'Not known', skip: 'Ignored' };

/** Grade where small is better: [good up to, ok up to]. */
const small = (v, good, ok) => (v == null ? 'unknown' : v <= good ? 'good' : v <= ok ? 'ok' : 'poor');
const peak = (rows, a, b) => { let m = null; for (const [s, e, v] of rows || []) if (s < b && e > a && (m === null || v > m)) m = v; return m; };
const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));

const hhmm = (t) => new Date(t).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });

/** Season status on a date from the sheet's months and the dated rules: 'open' | 'closed'. Without a place: only rules that hold everywhere in the app. */
export function seasonOn(activity, date, rules = [], place = null) {
  const closed = rules.find((r) => r.level === 'closed' && (activity.topics || []).includes(r.topic) && applies(r, place) && (!r.from || date >= r.from) && (!r.to || date <= r.to));
  return { open: !closed && activity.season[+date.slice(5, 7) - 1] === '1', rule: closed || null };
}

/**
 * Warnings for a place between a and b, all in one form, worst first:
 * { type: 'danger' | 'hazard' | 'closure' | 'gap' | 'note', name, text, from, to, url, source, serious }
 */
export function warningsFor({ place, activity, date, a, b, data, rules = [], now = 0 }) {
  const out = [], kind = activity && activity.boat ? 'boat' : place.kind, fx = data.fx || {};
  for (const x of alertsFor(fx.alerts, kind, a, b)) { const off = !!activity && ignores(x.event, activity.skip); out.push({ type: 'danger', name: x.event, text: `${off ? 'Not counted, because you ignore this in your preferences. ' : ''}${x.headline}`, from: x.start, to: x.end, url: ALERTS_PAGE, source: 'National Weather Service', serious: !off && SERIOUS.test(x.event) }); }
  if (activity) {
    const s = seasonOn(activity, date, rules, place), shut = place.closed && place.closed[activity.id];
    if (shut) out.push({ type: 'closure', name: 'Not allowed here', text: shut.text, url: shut.url, source: shut.source, serious: true });
    if (!s.open) out.push({ type: 'closure', name: (s.rule && s.rule.name) || 'Season closed', text: s.rule ? s.rule.text : `${activity.name}: closed at this time of year.`, url: s.rule ? s.rule.url : 'https://wildlife.ca.gov/Fishing/Ocean/Regulations/Inseason', source: s.rule ? s.rule.source : 'CDFW', serious: true });
    // posted hours matter for a trip of some hours, not for a whole day
    const h = place.hours, o = h && b - a < 12 * HOUR ? openTime(place, date, a, b) : null;
    if (o && shutAt(place, date, a, b)) out.push({ type: 'closure', name: 'Closed at night', text: h.text, url: h.url, source: h.source, serious: true });
    else if (o && o.open < b - a) out.push({ type: 'hazard', name: 'Posted hours', text: `Part or all of this time is outside the posted hours. ${h.text} Closing time this day:${hhmm(o.closes)}.`, url: h.url, source: h.source, serious: false });
  }
  if (place.caution) out.push({ type: 'hazard', serious: false, ...place.caution });
  const step = place.kind === 'beach' && stepAt(fx.beach, (a + b) / 2);
  if (step && step.period >= 16 && step.hs >= 2) out.push({ type: 'hazard', name: 'Long swell', text: `${Math.round(step.period)} seconds between waves. Long calm gaps can end in a sudden big set. Never turn your back on the ocean.`, url: CDIP, source: 'Worked out from the CDIP model', serious: false });
  if (activity && activity.boat && place.mouth) out.push({ type: 'hazard', name: 'Bay mouth not included', text: 'The answer is for inside the bay only. Swell breaks on the bar at the mouth without warning, most when the tide is going out. It has killed many boaters.', url: ALERTS_PAGE, source: 'National Weather Service, marine forecasts', serious: false });
  if (data.stale) out.push({ type: 'gap', name: 'Old forecast', text: 'The forecast is more than a day old, so it is not used.', url: ALERTS_PAGE, source: 'National Weather Service', serious: false });
  if (data.errors && data.errors.length) out.push({ type: 'gap', name: 'Information missing', text: `Could not be loaded: ${data.errors.map((e) => e[0].toLowerCase()).join(', ')}.`, url: ALERTS_PAGE, source: 'Check the official forecast', serious: false });
  const rank = { danger: 0, closure: 0, hazard: 1, gap: 2, note: 3 };
  return out.sort((x, y) => y.serious - x.serious || rank[x.type] - rank[y.type]);
}

/** Activities with a window around high tide, such as crab from shore: one entry per high tide of the day. */
function tideWindows({ place, activity, date, data, now }) {
  const [d0, d1] = dayBounds(date), sun = sunTimes(date, place.lat, place.lon), w = activity.windows, skip = activity.skip || [], darkOk = skip.includes('dark'), { hilo, offset, fx } = data;
  const tides = hilo.filter((r) => r[0] >= d0 && r[0] < d1 && r[2] === (w.around === 'high' ? 'H' : 'L'));
  const top = Math.max(...tides.map((r) => r[1]));
  return tides.map((r) => {
    const start = r[0] - w.before * MIN, end = r[0] + w.after * MIN;
    if (end <= now) return null;
    const light = overlap(start, end, sun.rise, sun.set) / (end - start), dark = light * (end - start) < HOUR /* daylight if at least an hour of it is light */, real = offset ? r[1] + offset.at(r[0]) : r[1];
    const higher = tides.length > 1 && r[1] === top;
    const factors = [{ key: 'tide', label: 'Tide', grade: dark && !darkOk ? 'ok' : 'good', value: `High ${real.toFixed(1)} ft`, at: r[0], why: `${higher ? 'The higher high tide of the day. ' : ''}${dark ? 'Mostly in the dark.' : light < 0.99 ? 'Partly in the dark.' : 'In daylight.'}` }];
    if (place.kind === 'harbor') factors.push({ key: 'waves', label: 'Waves', grade: 'good', value: 'Sheltered', why: 'Protected water, so waves are not judged.' });
    else {
      const l = ((fx.beach && fx.beach.steps) || []).filter((s) => s.t >= start - 1.5 * HOUR && s.t <= end + 1.5 * HOUR);
      const hs = l.length ? Math.max(...l.map((s) => s.hs)) : null, surf = l.length ? Math.max(...l.map((s) => s.surf)) : null, off = peak(fx.seaGrid && fx.seaGrid.seas, start, end);
      const v = hs ?? off, grade = small(v == null ? null : Math.round(v * 10) / 10, activity.waves.good, activity.waves.ok);
      factors.push({ key: 'waves', label: 'Waves', grade, value: v == null ? 'No forecast' : `${v.toFixed(v < 10 ? 1 : 0)} ft`, why: v == null ? 'Wave forecasts reach about a week ahead.' : hs != null ? `Near the beach, before breaking. Breaking surf about ${Math.round(surf)} ft${off != null ? `; offshore ${Math.round(off)} ft` : ''}.` : 'Offshore height: the beach model is not available.' });
    }
    const wind = peak(fx.grid && fx.grid.wind, start, end), waves = factors[1].grade;
    let grade = small(wind == null ? null : Math.round(wind), activity.windKt.good, activity.windKt.ok), why = wind == null ? 'Wind forecasts reach about a week ahead.' : Math.round(wind) > activity.windKt.stop && !skip.includes('wind') ? `Over ${activity.windKt.stop} knots is not worth it.` : 'Strongest during this time.';
    if (grade === 'good' && waves === 'ok' && activity.wavesLowerWind && !skip.includes('waves')) { grade = 'ok'; why = 'Light, but counted as OK because of the waves.'; }
    factors.push({ key: 'wind', label: 'Wind', grade, value: wind == null ? 'No forecast' : `${Math.round(wind)} kt`, why });
    return { start, end, at: r[0], real, dark, darkOk, higher, factors, sun, shut: shutAt(place, date, start, end) };
  }).filter(Boolean);
}

/** Clams and mussels: the daylight low tide, from assessShore. */
function lowWindow({ place, activity, date, data, limit, now }) {
  const r = assessShore({ place, activity, date, hilo: data.hilo, offset: data.offset, fx: data.fx, limit, now });
  if (!r.low || r.low.chance === 'no') return [];
  const g = { good: 'good', caution: 'ok', no: 'poor', unknown: 'unknown' }, low = r.low, lvl = low.real ?? low.low[1];
  const factors = r.factors.filter((f) => f.key !== 'alerts').map((f) => (f.key === 'tide'
    ? { key: 'tide', label: 'Tide', grade: g[f.verdict], value: `Low ${lvl < 0 ? '−' : ''}${Math.abs(lvl).toFixed(1)} ft`, at: low.low[0], why: f.verdict === 'good' ? `Likely below ${limit.toFixed(1)} ft.` : `Close to your limit of ${limit.toFixed(1)} ft: it might not get low enough.` }
    : { key: f.key === 'surf' ? 'waves' : f.key, label: f.key === 'surf' ? 'Surf' : f.label, grade: f.key === 'surf' && f.calm ? 'good' : g[f.verdict], value: f.value, why: f.why }));
  return [{ start: low.start, end: low.end, at: low.low[0], real: lvl, dark: low.dark, factors, sun: low.sun }];
}

/** A boat day, from assessBoat. */
function boatWindow({ place, boat, date, data, now }) {
  const r = assessBoat({ place, boat, date, hilo: data.hilo, fx: data.fx, now }), g = { good: 'good', caution: 'ok', no: 'poor', unknown: 'unknown' };
  if (r.over) return [];
  const why = boatReasons(r), names = { wind: 'Wind', gust: 'Gusts', chop: 'Chop', seas: 'Seas', steep: 'Steep waves', vis: 'Visibility' }, unit = { wind: 'kt', gust: 'kt', chop: 'ft', seas: 'ft', vis: 'nm' };
  const hrs = r.run ? r.hours.filter((h) => h.t >= r.run[0] && h.t < r.run[1]) : r.hours;
  const top = (k) => { const v = hrs.map((h) => h.values[k]).filter((x) => x != null); return v.length ? (k === 'vis' ? Math.min(...v) : Math.max(...v)) : null; };
  const keys = ['seas', 'wind', ...['gust', 'chop', 'steep', 'vis'].filter((k) => why.some((x) => x.key === k))].filter((k) => !(place.sheltered && ['seas', 'chop', 'steep'].includes(k)));
  const factors = keys.map((k) => { const v = top(k), worst = hrs.map((h) => h.grades[k]).reduce((a, b) => (({ good: 0, caution: 1, unknown: 2, no: 3 })[b] > ({ good: 0, caution: 1, unknown: 2, no: 3 })[a] ? b : a), 'good'); return { key: k === 'seas' ? 'waves' : k, label: names[k], grade: v == null && k !== 'steep' ? 'unknown' : g[worst] || 'good', value: k === 'steep' ? 'Short period' : v == null ? 'No forecast' : `${Math.round(v)} ${unit[k]}`, why: k === 'steep' ? 'Short, steep waves.' : `Highest ${r.run ? 'in the best hours' : 'during the day'}.` }; });
  return [{ start: r.run ? r.run[0] : r.sun.rise, end: r.run ? r.run[1] : r.sun.set, at: null, dark: false, factors, sun: r.sun, none: !r.run && r.verdict === 'no' }];
}

const count = (w, g) => w.factors.filter((f) => f.grade === g).length;
/** Does the dark count against it? */
const dim = (w) => +(w.dark && !w.darkOk);
/** Better window first: the place is open, nothing poor, daylight, most good, most ok, the higher tide, longer. */
const better = (x, y) => +!!x.shut - +!!y.shut || count(x, 'poor') - count(y, 'poor') || dim(x) - dim(y) || count(y, 'good') - count(x, 'good') || count(y, 'ok') - count(x, 'ok') || (y.higher === true) - (x.higher === true) || (y.end - y.start) - (x.end - x.start);

/**
 * The answer for one day:
 * { grade: good|ok|poor|no|none|unknown, stage: official|early|tide, label, windows (best first), warnings, goods, oks, date, place, options, skipped }
 * 'none' = no usable tide that day. 'no' = dangerous or not allowed.
 * options: with more than one usable tide, a full answer for each, in order of time. `alt` marks those that are not the best.
 */
export function evaluate({ place, activity, date, data, boat, limit = activity.tideMax, rules = [], now = 0 }) {
  const [d0, d1] = dayBounds(date), base = { place, date, activity };
  const all = (a, b) => warningsFor({ place, activity, date, a, b, data, rules, now });
  if (!data.hilo && !activity.boat) return { ...base, grade: 'unknown', stage: 'tide', label: 'Not known', windows: [], warnings: all(d0, d1), goods: 0, oks: 0 };
  const args = { place, activity, date, data, boat, limit, now };
  const windows = (activity.windows ? tideWindows(args) : activity.boat ? boatWindow(args) : lowWindow(args));
  if (!activity.boat) for (const f of windows.flatMap((w) => w.factors)) if ((activity.skip || []).includes(f.key) && f.value !== 'Sheltered') { f.known = f.grade !== 'unknown'; f.grade = 'skip'; }
  windows.sort(better);
  if (!windows.length) { const w = all(d0, d1); const shut = w.some((x) => x.type === 'closure'); return { ...base, grade: shut ? 'no' : 'none', stage: 'tide', label: shut ? 'Not allowed' : activity.boat ? 'No time left' : now > d0 ? 'None left' : 'No tide', windows, warnings: w, goods: 0, oks: 0 }; }
  const list = windows.map((w, i) => ({ ...judge(w, { ...args, base, all }), alt: i > 0, windows: [w, ...windows.filter((x) => x !== w)] }));
  return { ...list[0], options: list.length > 1 ? list.sort((x, y) => x.windows[0].start - y.windows[0].start) : [] };
}

/** The answer for one window of a day. */
function judge(best, { place, activity, date, data, now, base, all }) {
  const [d0] = dayBounds(date), warnings = all(best.start, best.end), off = best.factors.filter((f) => f.grade === 'skip'), wx = best.factors.filter((f) => f.key !== 'tide' && f.grade !== 'skip' && f.value !== 'Sheltered');
  // with everything ignored, the forecasts still tell how far ahead the day is: a day months away is never Good
  const reached = wx.length ? wx.some((f) => f.grade !== 'unknown') : off.some((f) => f.known), missing = wx.some((f) => f.grade === 'unknown');
  const needsSurf = place.kind === 'beach' && !activity.boat && !off.some((f) => f.key === 'waves'), soon = !now || d0 - now < 2 * 24 * HOUR;
  const stage = !reached ? 'tide' : missing || !soon || (needsSurf && !(data.fx.surf && officialSurf(data.fx.surf, date, place.beach && place.beach.facing))) ? 'early' : 'official';
  const closed = warnings.some((w) => w.type === 'closure'), danger = warnings.some((w) => w.type === 'danger' && w.serious), alertsMissing = !data.fx || !data.fx.alerts;
  const poor = best.none || best.factors.some((f) => f.grade === 'poor'), ok = best.factors.some((f) => f.grade === 'ok'), broken = data.stale || (data.errors && data.errors.length && !reached);
  let grade, label;
  if (closed) { grade = 'no'; label = 'Not allowed'; }
  else if (danger) { grade = 'no'; label = 'Danger'; }
  else if (poor) { grade = 'poor'; label = 'Poor'; }
  else if (broken || alertsMissing) { grade = 'unknown'; label = 'Not known'; }
  else if (stage === 'tide') { const t = best.factors.find((f) => f.key === 'tide'); grade = t ? 'tide' : 'unknown'; label = !t ? 'No forecast yet' : t.grade === 'good' ? 'Good tide' : activity.windows ? 'Tide in the dark' : 'Possible tide'; }
  else if (missing) { grade = 'unknown'; label = 'Partly known'; }
  else { grade = ok ? 'ok' : 'good'; label = `${GRADE[grade]}${stage === 'early' ? ' so far' : ''}${off.length ? `, ${off.map((f) => WORD[f.key]).join(' and ')} ignored` : ''}${best.dark && best.darkOk ? ', in the dark' : ''}`; }
  return { ...base, grade, stage, label, warnings, skipped: off.map((f) => f.key), goods: count(best, 'good'), oks: count(best, 'ok') };
}

const ORDER = { good: 0, ok: 1, tide: 1.5, unknown: 2, poor: 3, none: 4, no: 5 };
/**
 * Sort answers, best first: good, OK, tide only, unknown, poor, not allowed or dangerous. Inside each group daylight first,
 * then nearest (miles may be missing), then most good things, most OK things, longer, and earlier.
 */
export function compare(a, b) {
  const x = a.windows[0], y = b.windows[0];
  return ORDER[a.grade] - ORDER[b.grade] || (x && y ? dim(x) - dim(y) : 0) || (a.miles ?? 0) - (b.miles ?? 0) || b.goods - a.goods || b.oks - a.oks
    || (x && y ? Math.round((y.end - y.start - (x.end - x.start)) / (30 * MIN)) : 0) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
}

/** Last date each forecast covers for a place: { official, weather, waves } as date strings or null. */
export function reach(data, place) {
  const end = (rows) => (rows && rows.length ? localDateString(rows.at(-1)[1] - 12 * HOUR, TZ) : null), fx = data.fx || {};
  return { official: fx.surf && fx.surf.days.length ? fx.surf.days.at(-1).date : null, weather: end(fx.grid && fx.grid.wind), waves: fx.beach ? localDateString(fx.beach.steps.at(-1).t - 12 * HOUR, TZ) : end((place.kind === 'boat' ? fx.grid : fx.seaGrid) && (place.kind === 'boat' ? fx.grid : fx.seaGrid).seas) };
}

/** Straight-line miles. */
export function miles(a, b) {
  const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

export { levelAt };
