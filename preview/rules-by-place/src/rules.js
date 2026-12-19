// Which rule applies where. Rules come from data/rules.json; each names an area, or covers all of California.

import { sunTimes } from './sun.js';
import { addDaysToDateString } from './time.js';
import { dayBounds } from './verdict.js';

const MIN = 6e4, HOUR = 36e5;

/** San Francisco and San Pablo bays, roughly: east of the Golden Gate Bridge. Ocean beaches south of the city stay outside. */
const inBay = (p) => p.lat > 37.4 && p.lat < 38.2 && p.lon > (p.lat > 37.6 ? -122.478 : -122.35);

/**
 * Does this rule apply at this place? A place the user added has no county, so it gets the rules of every county.
 * Without a place: only rules that hold at every place in the app.
 */
export function applies(rule, place) {
  const w = rule.where;
  if (rule.area && !w) throw new Error('rules must go through prepare() first');
  if (!w) return true;
  if (!place) return !!w.everywhere;
  if (w.bay) return inBay(place);
  if (w.places) return w.places.includes(place.id);
  if (w.county) return !place.county || place.county === w.county;
  if (w.lon && !(place.lon >= w.lon[0] && place.lon <= w.lon[1])) return false;
  return place.lat >= w.lat[0] && place.lat <= w.lat[1];
}

/** Put each rule's area into the rule, and mark the areas that hold every place in the app. */
export function prepare(R, places) {
  const areas = Object.fromEntries(Object.entries(R.areas).map(([k, w]) => [k, { ...w, id: k }]));
  for (const w of Object.values(areas)) w.everywhere = places.every((p) => applies({ where: w }, p));
  return { ...R, areas, rules: R.rules.map((r) => { if (r.area && !areas[r.area]) throw new Error(`unknown area ${r.area}`); return { ...r, where: r.area ? areas[r.area] : null }; }) };
}

export const ALL = 'All of California';
/** "Fishing Zones 1 to 5: Oregon border to Point Conception" */
export const whereText = (w) => (w ? `${w.name}${w.text ? `: ${w.text}` : ''}` : ALL);

/** The rules for some topics: at a place (or every area when place is undefined), on a date (or from a date on). */
export const rulesFor = (rules, { topics, place, date, since }) => rules.filter((r) => topics.includes(r.topic) && (place === undefined || applies(r, place))
  && (!date || ((!r.from || date >= r.from) && (!r.to || date <= r.to))) && (!since || !r.to || since <= r.to));

/** The same rules in groups by area: [{ where, list }]. First the parts of the coast that hold every place in the app (they change most), then all of California, then smaller areas, and areas far from the app's places last. */
export function byArea(list) {
  const groups = new Map();
  for (const r of list) { const k = r.where ? r.where.id : ''; if (!groups.has(k)) groups.set(k, { where: r.where, list: [] }); groups.get(k).list.push(r); }
  const rank = ({ where: w }) => (!w ? 1 : w.everywhere ? 0 : w.away ? 3 : 2);
  return [...groups.values()].sort((a, b) => rank(a) - rank(b));
}

/** Is a point inside a ring of [lon, lat]? */
export function inside(ring, lat, lon) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [x1, y1] = ring[i], [x2, y2] = ring[j]; if ((y1 > lat) !== (y2 > lat) && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) odd = !odd; }
  return odd;
}

/** The app's rules were checked for the coast between these latitudes. */
export const covered = (R, place) => place.lat >= R.covers[0] && place.lat <= R.covers[1];

/**
 * How much of [a, b] (ms) falls inside a place's posted hours. hours.open is "HH:MM"; hours.close is minutes after sunset.
 * Returns { open: ms, closes: the closing time that matters }, or null without posted hours.
 */
export function openTime(place, date, a, b) {
  if (!place.hours) return null;
  const [h, m] = place.hours.open.split(':').map(Number);
  let open = 0, closes = null;
  for (const d of [-1, 0, 1]) {
    const day = addDaysToDateString(date, d), from = dayBounds(day)[0] + h * HOUR + m * MIN, to = sunTimes(day, place.lat, place.lon).set + place.hours.close * MIN;
    open += Math.max(0, Math.min(b, to) - Math.max(a, from));
    if (d === 0) closes = to;
  }
  return { open, closes };
}

/** Closed to everyone for all but an hour of this time? An hour is enough to count, as for daylight. */
export function shutAt(place, date, a, b) {
  const o = place.hours && place.hours.firm ? openTime(place, date, a, b) : null;
  return !!o && o.open < Math.min(HOUR, b - a);
}
