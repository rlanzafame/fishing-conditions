// Tide drawings as inline SVG: a small strip for lists and a full chart with a touch readout.

import { levelAt } from '../tide.js';
import { dayBounds, TZ } from '../verdict.js';
import { fmtTime } from '../time.js';

const HOUR = 36e5;
const clock = (t) => fmtTime(t, TZ).replace(':00', '').replace(' AM', ' am').replace(' PM', ' pm');

function curve(rows, t0, t1, add, x, y) {
  let d = '';
  for (let t = t0; t <= t1; t += 10 * 60e3) { const v = levelAt(rows, t); if (Number.isFinite(v)) d += `${d ? 'L' : 'M'}${x(t).toFixed(1)} ${y(v + add(t)).toFixed(1)}`; }
  return d;
}

/** Night and twilight as grey bands, darker the further the sun is down. */
function nightBands(sun, t0, t1, x, h, top = 0) {
  const levels = [[sun.rise, sun.set], sun.civil, sun.nautical, sun.astro];
  return levels.map(([a, b]) => (a == null ? '' : `<rect class="night" x="${x(t0)}" y="${top}" width="${Math.max(0, x(a) - x(t0)).toFixed(1)}" height="${h}"/><rect class="night" x="${x(b).toFixed(1)}" y="${top}" width="${Math.max(0, x(t1) - x(b)).toFixed(1)}" height="${h}"/>`)).join('');
}

/** One day as a strip: daylight, the likely real tide, the limit, and the usable stretch filled in. */
export function strip({ date, hilo, offset, sun, limit, win }) {
  const [t0, t1] = dayBounds(date), W = 300, H = 46, lo = -2.5, hi = 8;
  const x = (t) => ((t - t0) / (t1 - t0)) * W, y = (v) => H - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * H;
  const add = (t) => (offset ? offset.at(t) : 0);
  const fill = win ? `<path class="use" d="${curve(hilo, win.start, win.end, add, x, y)}L${x(win.end).toFixed(1)} ${H}L${x(win.start).toFixed(1)} ${H}Z"/><rect class="usebar" x="${x(win.start).toFixed(1)}" y="${H - 3}" width="${(x(win.end) - x(win.start)).toFixed(1)}" height="3"/>` : '';
  return `<svg class="strip" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${nightBands(sun, t0, t1, x, H)}${fill}
    <line class="limit" x1="0" x2="${W}" y1="${y(limit)}" y2="${y(limit)}"/><path class="tide" d="${curve(hilo, t0, t1, add, x, y)}"/></svg>`;
}

/** The day's tide chart. `limit` and `win` are optional. Call `wireChart` after it is on the page. */
export function tideChart({ date, hilo, offset, sun, limit, win, now }) {
  const [t0, t1] = dayBounds(date), W = 360, H = 190, L = 26, R = 6, T = 20, B = 20;
  const add = (t) => (offset ? offset.at(t) : 0);
  const day = hilo.filter((r) => r[0] >= t0 && r[0] < t1);
  const vals = day.flatMap((r) => [r[1], r[1] + add(r[0])]).concat(limit ?? 0);
  const lo = Math.floor(Math.min(-1, ...vals) - 0.5), hi = Math.ceil(Math.max(6, ...vals) + 0.6);
  const x = (t) => L + ((t - t0) / (t1 - t0)) * (W - L - R), y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  let g = '';
  for (let v = Math.ceil(lo / 2) * 2; v <= hi; v += 2) g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 5}" y="${y(v) + 3.5}" text-anchor="end">${v}</text>`;
  for (let h = 0; h <= 24; h += 6) { const t = t0 + h * HOUR; if (t > t1) break; g += `<text class="ax" x="${x(t)}" y="${H - 6}" text-anchor="${h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}">${['12 am', '6 am', 'noon', '6 pm', '12 am'][h / 6]}</text>`; }
  const use = win ? `<path class="use" d="${curve(hilo, win.start, win.end, add, x, y)}L${x(win.end)} ${y(lo)}L${x(win.start)} ${y(lo)}Z"/>` : '';
  const marks = day.map((r) => { const v = r[1] + add(r[0]), X = Math.max(L + 18, Math.min(W - 24, x(r[0]))); return `<circle class="dot" cx="${x(r[0])}" cy="${y(v)}" r="4"/><text class="val" x="${X}" y="${r[2] === 'H' ? y(v) - 8 : Math.min(y(v) + 16, H - B - 2)}" text-anchor="middle">${v.toFixed(1)}</text>`; }).join('');
  const lim = limit != null ? `<line class="limit" x1="${L}" x2="${W - R}" y1="${y(limit)}" y2="${y(limit)}"/><text class="lim" x="${W - R - 2}" y="${y(limit) - 4}" text-anchor="end">limit ${limit.toFixed(1)} ft</text>` : '';
  const nowLine = now > t0 && now < t1 ? `<line class="now" x1="${x(now)}" x2="${x(now)}" y1="${T}" y2="${H - B}"/><text class="lim" x="${Math.min(x(now) + 3, W - 26)}" y="${T + 9}">now</text>` : '';
  return `<div class="chart" data-t0="${t0}" data-t1="${t1}" data-l="${L}" data-r="${R}" data-w="${W}">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tide height through the day">${nightBands(sun, t0, t1, x, H - T - B, T)}${g}${use}${lim}
    ${offset ? `<path class="table" d="${curve(hilo, t0, t1, () => 0, x, y)}"/>` : ''}<path class="tide" d="${curve(hilo, t0, t1, add, x, y)}"/>${marks}${nowLine}
    <line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/></svg>
    <p class="legend">${offset ? '<span><i class="k1"></i>likely real level</span><span><i class="k2"></i>tide table</span>' : '<span><i class="k1"></i>tide table</span>'}<span><i class="k3"></i>dark</span></p>
    <p class="read" aria-live="polite">Touch the chart to read a time.</p></div>`;
}

/** Touch or mouse readout for a chart made by tideChart. */
export function wireChart(root, { hilo, offset }) {
  const el = root.querySelector('.chart');
  if (!el) return;
  const svg = el.querySelector('svg'), line = el.querySelector('.cross'), out = el.querySelector('.read');
  const { t0, t1, l, r, w } = Object.fromEntries(Object.entries(el.dataset).map(([k, v]) => [k, +v]));
  const move = (e) => {
    const b = svg.getBoundingClientRect();
    const X = Math.max(l, Math.min(w - r, ((e.clientX - b.left) / b.width) * w));
    const t = Math.round((t0 + ((X - l) / (w - l - r)) * (t1 - t0)) / 3e5) * 3e5;
    const v = levelAt(hilo, t);
    line.setAttribute('x1', X); line.setAttribute('x2', X); line.setAttribute('visibility', 'visible');
    out.textContent = `${clock(t)}: ${offset ? `about ${(v + offset.at(t)).toFixed(1)} ft (tide table ${v.toFixed(1)})` : `${v.toFixed(1)} ft by the tide table`}`;
  };
  svg.addEventListener('pointerdown', move);
  svg.addEventListener('pointermove', move);
}

export { clock };
