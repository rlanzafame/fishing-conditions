// National Weather Service: grid forecast, alerts, and two text forecasts (surf zone and coastal waters).

import { zonedParts, addDaysToDateString, localDateString } from './time.js';

const API = 'https://api.weather.gov';
const TZ = 'America/Los_Angeles';

export const gridUrl = (cell) => `${API}/gridpoints/${cell}`;
export const alertsUrl = (zone) => `${API}/alerts/active?zone=${zone}`;
export const pointUrl = (lat, lon) => `${API}/points/${lat.toFixed(4)},${lon.toFixed(4)}`;

/** "P1DT6H" -> ms */
export function durationMs(s) {
  const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(s);
  if (!m) return 0;
  const [, w = 0, d = 0, h = 0, min = 0] = m;
  return (((+w * 7 + +d) * 24 + +h) * 60 + +min) * 60e3;
}

const KT = 1 / 1.852, FT = 1 / 0.3048, NM = 1 / 1852;
const FIELDS = {
  wind: ['windSpeed', KT], gust: ['windGust', KT], windDir: ['windDirection', 1], seas: ['waveHeight', FT], period: ['wavePeriod', 1],
  swell: ['primarySwellHeight', FT], swellDir: ['primarySwellDirection', 1], chop: ['windWaveHeight', FT], vis: ['visibility', NM], temp: ['temperature', null], rain: ['probabilityOfPrecipitation', 1],
};

/** Grid forecast as { updated, <field>: [[start, end, value], ...], hazards: [[start, end, ['SC.Y', ...]], ...] }. Knots, feet, nautical miles, °F. */
export function parseGrid(json) {
  const p = json && json.properties;
  if (!p) throw new Error('empty answer from the weather service');
  const span = (v) => { const [a, d] = v.validTime.split('/'); const t = Date.parse(a); return [t, t + durationMs(d)]; };
  const out = { updated: Date.parse(p.updateTime) };
  for (const [k, [name, f]] of Object.entries(FIELDS))
    out[k] = ((p[name] && p[name].values) || []).filter((v) => v.value != null).map((v) => [...span(v), +(f === null ? v.value * 1.8 + 32 : v.value * f).toFixed(1)]);
  out.hazards = ((p.hazards && p.hazards.values) || []).map((v) => [...span(v), v.value.map((h) => `${h.phenomenon}.${h.significance}`)]).filter((v) => v[2].length);
  return out;
}

/** Value of a grid field at time t, or null when there is no forecast for it. */
export function at(rows, t) {
  for (const [a, b, v] of rows || []) if (t >= a && t < b) return v;
  return null;
}

export const parseAlerts = (json) => {
  if (!json || !json.features) throw new Error('empty answer from the weather service');
  return json.features.map(({ properties: p }) => ({ event: p.event, headline: p.headline, start: Date.parse(p.onset || p.effective), end: Date.parse(p.ends || p.expires), severity: p.severity }));
};

/** Newest text product of a type from the San Francisco Bay Area office: { issued, text }. `get` fetches JSON. */
export async function latestProduct(type, get) {
  const list = (await get(`${API}/products/types/${type}/locations/MTR`))['@graph'] || [];
  if (!list.length) throw new Error(`no ${type} forecast found`);
  const p = await get(`${API}/products/${list[0].id}`);
  return { issued: Date.parse(p.issuanceTime), text: p.productText };
}

/** The part of a text product for one zone, unwrapped: { headlines, periods: [{ name, text }] }. */
function zoneSection(text, zone) {
  const part = text.split('$$').find((s) => new RegExp(`^${zone}[->]`, 'm').test(s));
  if (!part) return null;
  const body = part.slice(part.search(new RegExp(`^${zone}[->]`, 'm')));
  const first = body.search(/^\.[A-Z]/m);
  const head = first < 0 ? body : body.slice(0, first);
  const headlines = [...head.matchAll(/^\.\.\.([\s\S]*?)\.\.\.\s*$/gm)].map((m) => m[1].replace(/\s+/g, ' ').trim());
  const periods = first < 0 ? [] : body.slice(first).split(/^(?=\.[A-Z])/m).map((s) => { const m = /^\.([A-Z][A-Z ]*)\.\.\.([\s\S]*)$/.exec(s); return m && { name: m[1].trim(), text: m[2].trim() }; }).filter(Boolean);
  return { headlines, periods };
}

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

/** Surf zone forecast: { issued, headlines, days: [{ date, surf: [{ facing, lo, hi }] }] }, or null when the zone is missing. */
export function parseSurf(product, zone) {
  const s = zoneSection(product.text, zone);
  if (!s) return null;
  const today = localDateString(product.issued, TZ);
  const dow = zonedParts(product.issued, TZ).weekday;
  const days = s.periods.map(({ name, text }) => {
    const w = WEEKDAYS.indexOf(name.split(' ')[0]);
    const date = w >= 0 ? addDaysToDateString(today, (w - dow + 7) % 7) : /TOMORROW/.test(name) ? addDaysToDateString(today, 1) : today;
    const surf = [...text.matchAll(/([A-Z][A-Za-z]*(?: Facing)?(?: Beaches)?)\s+-\s+(?:up to\s+)?(\d+)(?:\s+to\s+(\d+))?\s+feet/g)].map((m) => ({ facing: m[1].replace(/ Facing Beaches/, ''), lo: +m[2], hi: +(m[3] || m[2]) }));
    if (!surf.length) { const m = /Surf Height\.*\s*(?:up to\s+)?(\d+)(?:\s+to\s+(\d+))?\s+feet/i.exec(text); if (m) surf.push({ facing: '', lo: +m[1], hi: +(m[2] || m[1]) }); }
    return { date, surf };
  }).filter((d) => d.surf.length);
  return { issued: product.issued, headlines: s.headlines, days };
}

/** Coastal waters forecast in the forecaster's words: { issued, headlines, periods }, or null when the zone is missing. */
export function parseMarine(product, zone) {
  const s = zoneSection(product.text, zone);
  return s && { issued: product.issued, headlines: s.headlines, periods: s.periods.map((p) => ({ name: p.name, text: p.text.replace(/\s+/g, ' ') })) };
}
