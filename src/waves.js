// Waves at the beach. CDIP (UC San Diego) runs a model that carries ocean swell in to points 10 to 15 m deep along the
// California coast. This file reads it, turns it into breaking wave heights, and compares it with the Weather Service.

import { at } from './nws.js';

const HOUR = 36e5, DAY = 864e5, M = 0.3048, G = 9.81;
const ROOT = 'https://thredds.cdip.ucsd.edu/thredds/dodsC/cdip/model/MOP_alongshore';
const VARS = ['waveTime', 'waveHs', 'waveTp', 'waveDp'];

/** set: 'ecmwf_fc' (driven by the European model), 'forecast' (driven by the NOAA model) */
export const beachUrl = (id, set) => `${ROOT}/${id}_${set}.nc.ascii?${VARS.join(',')}`;
export const nowSizeUrl = (id) => `${ROOT}/${id}_nowcast.nc.dds`;
export const nowSize = (text) => +(/waveTime = (\d+)/.exec(text) || [])[1] || 0;
/** The last hours of the "nowcast": the same model, but fed by wave buoys. n = the number of hours it holds. */
export const nowUrl = (id, n, hours = 30) => `${ROOT}/${id}_nowcast.nc.ascii?${VARS.map((v) => `${v}%5B${Math.max(0, n - hours)}:1:${n - 1}%5D`).join(',')}`;

/** OPeNDAP text -> [[time ms, height m, period s, direction from], ...]; missing values (negative) are left out. */
export function parseBeach(text) {
  const col = VARS.map((v) => { const m = new RegExp(`^${v}\\[\\d+\\]\\r?\\n(.+)$`, 'm').exec(text); return m ? m[1].split(',').map(Number) : null; });
  if (col.some((c) => !c)) throw new Error('unexpected answer from CDIP');
  return col[0].map((t, i) => [t * 1000, +col[1][i].toFixed(2), +col[2][i].toFixed(1), Math.round(col[3][i])]).filter((r) => r[1] > 0 && r[2] > 0);
}

/**
 * Breaking wave height (ft) from deep-water height (ft) and period (s): Komar and Gaughan (1973), Hb = 0.39 g^0.2 (T H²)^0.4.
 * Long swell grows a lot as it breaks: 11 ft at 17 s becomes about 16 ft.
 */
export const breakerHeight = (ft, s) => (0.39 * G ** 0.2 * (s * (ft * M) ** 2) ** 0.4) / M;

/** Breaking wave height (ft) from a height (m) measured at a depth (m): undo the growth up to that depth, then break it. */
export function surfHeight(hs, period, depth) {
  const w = (2 * Math.PI) / period;
  let k = w / Math.sqrt(G * depth);
  for (let i = 0; i < 30; i++) k -= (G * k * Math.tanh(k * depth) - w * w) / (G * Math.tanh(k * depth) + (G * k * depth) / Math.cosh(k * depth) ** 2);
  const group = (w / k) * 0.5 * (1 + (2 * k * depth) / Math.sinh(2 * k * depth));
  return breakerHeight((hs * Math.sqrt(group / ((G * period) / (4 * Math.PI)))) / M, period);
}

/**
 * Put the three CDIP answers together: { steps: [{ t, hs (ft), surf (ft), other (ft, second model), period, dir }], now, factor }.
 * `factor`: how much higher the buoy-fed model has been than the forecast over the last day. It only ever raises the
 * forecast, and fades over about two days. Returns null when the forecast is more than 2 days old.
 */
export function makeBeach({ main, other, recent }, depth, now) {
  if (!main || !main.length || now - main[0][0] > 5 * DAY || main.at(-1)[0] < now) return null; // each run starts about 3 days back
  const second = new Map((other || []).map((r) => [r[0], r])), seen = new Map((recent || []).map((r) => [r[0], r]));
  const pairs = main.filter((r) => r[0] <= now && r[0] > now - 1.25 * DAY && seen.has(r[0])).map((r) => seen.get(r[0])[1] / r[1]).sort((a, b) => a - b);
  const factor = pairs.length >= 3 ? Math.min(1.5, Math.max(1, pairs[pairs.length >> 1])) : 1;
  const last = (recent || []).at(-1);
  return {
    factor,
    now: last && now - last[0] < 6 * HOUR ? { t: last[0], hs: last[1] / M, surf: surfHeight(last[1], last[2], depth), period: last[2] } : null,
    steps: main.map(([t, h, p, dir]) => {
      const up = 1 + (factor - 1) * Math.exp(-Math.max(0, t - now) / (2 * DAY)), o = second.get(t);
      return { t, hs: (h * up) / M, surf: surfHeight(h * up, p, depth), other: o ? surfHeight(o[1], o[2], depth) : null, period: p, dir };
    }),
  };
}

/** The step nearest t, or null when none is within 2 hours. */
export function stepAt(beach, t) {
  let best = null;
  for (const s of (beach && beach.steps) || []) if (Math.abs(s.t - t) <= 2 * HOUR && (!best || Math.abs(s.t - t) < Math.abs(best.t - t))) best = s;
  return best;
}

/** Expected surf between a and b: { lo, hi, mid, other, period, hs }, the highest step, written as a range like the official one. */
export function beachSurf(beach, a, b) {
  const l = ((beach && beach.steps) || []).filter((s) => s.t >= a - 1.5 * HOUR && s.t <= b + 1.5 * HOUR);
  if (!l.length || l.at(-1).t < b - 3 * HOUR) return null; // must cover the whole stretch
  const s = l.reduce((x, y) => (y.surf > x.surf ? y : x));
  const others = l.map((x) => x.other).filter((x) => x != null);
  return { mid: s.surf, lo: Math.max(0, Math.round(s.surf * 0.85)), hi: Math.max(1, Math.round(s.surf * 1.2)), other: others.length ? Math.max(...others) : null, period: Math.max(...l.map((x) => x.period)), hs: s.hs, first: l[0].surf, last: l.at(-1).surf };
}

/** The official number that fits the way the beach faces. Open west beaches, and unknown ones, get the highest. */
export function officialSurf(surf, date, facing) {
  const day = surf && surf.days.find((d) => d.date === date);
  if (!day) return null;
  const south = facing === 'SW' ? day.surf.filter((x) => /^South/.test(x.facing)) : [];
  return (south.length ? south : day.surf).reduce((a, b) => (b.hi > a.hi ? b : a));
}

/** What the sources say together, in plain sentences. Each is { key, text }. */
export function waveInsights({ beach, seaGrid, official, a, b, near = 'this beach', breaking = true }) {
  const out = [], s = beachSurf(beach, a, b), add = (key, text) => out.push({ key, text }), ft = (v) => `${Math.round(v)} ft`;
  if (!s) return out;
  if (official && breaking) {
    const gap = s.mid / ((official.lo + official.hi) / 2);
    add('agree', gap > 1.25 ? `The beach model (${s.lo}–${s.hi} ft) is higher than the official forecast (${official.lo}–${official.hi} ft). Plan for the higher one.`
      : gap < 0.8 ? `The official forecast (${official.lo}–${official.hi} ft) is higher than the beach model (${s.lo}–${s.hi} ft). Plan for the higher one.`
        : 'The official surf forecast and the beach model agree.');
  }
  const pairs = beach.steps.filter((x) => x.t >= a - 1.5 * HOUR && x.t <= b + 1.5 * HOUR).map((x) => [x.hs, at(seaGrid && seaGrid.seas, x.t)]).filter((x) => x[1] > 1);
  if (pairs.length) {
    const share = pairs.reduce((n, [x, y]) => n + x / y, 0) / pairs.length;
    add('share', share < 0.8 ? `Partly sheltered: before they break, waves near ${near} are about ${Math.round(share * 10) * 10}% of the height offshore.` : `Little shelter: ${near} gets nearly the full height of the offshore waves, or more.`);
  }
  if (s.period >= 15) add('long', `Long swell, up to ${Math.round(s.period)} seconds between waves. ${breaking ? 'It carries more water up the beach, and long calm gaps can end in a sudden big set.' : 'Gentle in deep water, but it can rise and break suddenly over bars and shallow spots.'}`);
  if (s.last > s.first * 1.3 && s.last - s.first > 1) add('trend', `Building during this time, from about ${ft(s.first)} to ${ft(s.last)}.`);
  else if (s.first > s.last * 1.3 && s.first - s.last > 1) add('trend', `Dropping during this time, from about ${ft(s.first)} to ${ft(s.last)}.`);
  if (s.other != null && Math.max(s.other / s.mid, s.mid / s.other) > 1.3) add('models', `Less certain: two forecast models differ, ${ft(Math.min(s.mid, s.other))} and ${ft(Math.max(s.mid, s.other))}.`);
  if (beach.factor > 1.1) add('low', `In the last day, waves were about ${Math.round((beach.factor - 1) * 100)}% higher than this model forecast, going by wave buoys. The app has raised the next few days to match.`);
  return out;
}
