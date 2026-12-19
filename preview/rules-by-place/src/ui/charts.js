// Tide drawings as inline SVG: a small strip for lists and a full chart with a touch readout.

import { levelAt, yearMean } from '../tide.js';
import { dayBounds, TZ } from '../verdict.js';
import { SUNRISE, SUNSET } from './sky.js';

const HOUR = 36e5;
const F24 = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TZ });
/** 24-hour time, used everywhere: 07:27 */
export const t24 = (t) => F24.format(t);
const clock = t24;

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

/** A day at a glance for the home page: night and day, the tide with its highs and lows, and the usable hours. */
export function dayPicture({ date, hilo, offset, sun, win, sky = '' }) {
  const [t0, t1] = dayBounds(date), W = 340, H = 92, top = 20, base = 72, add = (t) => (offset ? offset.at(t) : 0);
  const day = hilo.filter((r) => r[0] >= t0 && r[0] < t1), vals = day.map((r) => r[1] + add(r[0])), lo = Math.min(0, ...vals) - 0.6, hi = Math.max(5, ...vals) + 0.4;
  const x = (t) => ((t - t0) / (t1 - t0)) * W, y = (v) => top + (1 - (v - lo) / (hi - lo)) * (base - top);
  const marks = day.map((r, i) => { const v = vals[i], X = Math.max(34, Math.min(W - 34, x(r[0]))); return `<circle class="dot" cx="${x(r[0]).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.5"/><text class="val" x="${X}" y="${r[2] === 'H' ? y(v) - 8 : y(v) - 7}" text-anchor="middle">${v.toFixed(1)} <tspan class="tm">${t24(r[0])}</tspan></text>`; }).join('');
  const use = win ? `<path class="use" d="${curve(hilo, Math.max(t0, win.start), Math.min(t1, win.end), add, x, y)}L${x(Math.min(t1, win.end)).toFixed(1)} ${base}L${x(Math.max(t0, win.start)).toFixed(1)} ${base}Z"/>` : '';
  return `<svg class="daypic" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tide, sunrise ${t24(sun.rise)} and sunset ${t24(sun.set)}">${nightBands(sun, t0, t1, x, base)}${use}${['zero-edge', 'zero'].map((c) => `<line class="${c}" x1="0" x2="${W}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}"/>`).join('')}<path class="tide" d="${curve(hilo, t0, t1, add, x, y)}"/>${marks}
    ${[[SUNRISE, sun.rise, 'Sunrise'], [SUNSET, sun.set, 'Sunset']].map(([icon, t, n]) => `<g class="tap" ${sky} role="button" aria-label="${n} ${t24(t)}" transform="translate(${(x(t) - 26).toFixed(1)} ${base + 3})"><rect x="-8" y="-8" width="70" height="28" fill="transparent"/>${icon.replace('width="1em" height="1em"', 'width="16" height="16"')}<text class="ax" x="19" y="13">${t24(t)}</text></g>`).join('')}</svg>`;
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
  for (let h = 0; h <= 24; h += 6) { const t = t0 + h * HOUR; if (t > t1) break; g += `<text class="ax" x="${x(t)}" y="${H - 6}" text-anchor="${h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}">${['00:00', '06:00', '12:00', '18:00', '24:00'][h / 6]}</text>`; }
  const use = win ? `<path class="use" d="${curve(hilo, win.start, win.end, add, x, y)}L${x(win.end)} ${y(lo)}L${x(win.start)} ${y(lo)}Z"/>` : '';
  const marks = day.map((r) => { const v = r[1] + add(r[0]), X = Math.max(L + 18, Math.min(W - 24, x(r[0]))); return `<circle class="dot" cx="${x(r[0])}" cy="${y(v)}" r="4"/><text class="val" x="${X}" y="${r[2] === 'H' ? y(v) - 8 : Math.min(y(v) + 16, H - B - 2)}" text-anchor="middle">${v.toFixed(1)}</text>`; }).join('');
  const lim = limit != null ? `<line class="limit" x1="${L}" x2="${W - R}" y1="${y(limit)}" y2="${y(limit)}"/><text class="lim" x="${W - R - 2}" y="${y(limit) - 4}" text-anchor="end">limit ${limit.toFixed(1)} ft</text>` : '';
  const nowLine = now > t0 && now < t1 ? `<line class="now" x1="${x(now)}" x2="${x(now)}" y1="${T}" y2="${H - B}"/><text class="lim" x="${Math.min(x(now) + 3, W - 26)}" y="${T + 9}">now</text>` : '';
  return `<div class="chart" data-t0="${t0}" data-t1="${t1}" data-l="${L}" data-r="${R}" data-w="${W}">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tide height through the day">${nightBands(sun, t0, t1, x, H - T - B, T)}${g}${use}${lim}<line class="avg" x1="${L}" x2="${W - R}" y1="${y(yearMean(hilo)).toFixed(1)}" y2="${y(yearMean(hilo)).toFixed(1)}"/>
    ${offset ? `<path class="table" d="${curve(hilo, t0, t1, () => 0, x, y)}"/>` : ''}<path class="tide" d="${curve(hilo, t0, t1, add, x, y)}"/>${marks}${nowLine}
    <line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/></svg>
    <p class="legend">${offset ? '<span><i class="k1"></i>likely real level</span><span><i class="k2"></i>tide table</span>' : '<span><i class="k1"></i>tide table</span>'}<span><i class="k5"></i>year’s average, ${yearMean(hilo).toFixed(1)} ft</span><span><i class="k3"></i>dark</span></p>
    <p class="read" aria-live="polite">Touch the chart to read a time.</p></div>`;
}

/**
 * Slide a finger over a chart. The whole chart block listens, not only the drawing, and once the finger moves sideways the
 * page stays still, so a thumb that drifts up or down does not lose the line.
 */
function slide(el, move) {
  let at = null, lock = false;
  el.addEventListener('pointerdown', (e) => { if (e.target.setPointerCapture) try { el.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ } move(e); });
  el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons || e.pointerType === '') move(e); });
  el.addEventListener('touchstart', (e) => { at = [e.touches[0].clientX, e.touches[0].clientY]; lock = false; }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    const dx = Math.abs(e.touches[0].clientX - at[0]), dy = Math.abs(e.touches[0].clientY - at[1]);
    if (!lock && dx > 4 && dx >= dy) lock = true;
    if (lock && e.cancelable) e.preventDefault();
  }, { passive: false });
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
  slide(el, move);
}

/**
 * A week of waves. near: [[t, ft]] at the beach, sea: [[t, ft]] offshore, official: [{ date, lo, hi }], sel: the day to mark.
 */
export function wavesChart({ dates, near, sea, official = [], sel, names }) {
  const t0 = dayBounds(dates[0])[0], t1 = dayBounds(dates.at(-1))[1], W = 360, H = 180, L = 26, R = 6, T = 12, B = 20;
  const inside = (l) => l.filter(([t, v]) => t >= t0 && t <= t1 && v != null), a = inside(near), b = inside(sea);
  const top = Math.max(8, ...a.map((r) => r[1]), ...b.map((r) => r[1]), ...official.map((o) => o.hi)), step = top > 16 ? 5 : 2, hi = Math.ceil(top / step) * step;
  const x = (t) => L + ((t - t0) / (t1 - t0)) * (W - L - R), y = (v) => T + (1 - v / hi) * (H - T - B);
  const line = (l) => l.map(([t, v], i) => `${i && t - l[i - 1][0] <= 7 * HOUR ? 'L' : 'M'}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  let g = '';
  for (const d of dates) { const [p, q] = dayBounds(d); g += `${d === sel ? `<rect class="sel" x="${x(p)}" y="${T}" width="${x(q) - x(p)}" height="${H - T - B}"/>` : ''}<text class="ax" x="${(x(p) + x(q)) / 2}" y="${H - 6}" text-anchor="middle" ${d === sel ? 'font-weight="700"' : ''}>${new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00Z`))}</text>`; }
  for (let v = 0; v <= hi; v += step) g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 5}" y="${y(v) + 3.5}" text-anchor="end">${v}</text>`;
  const bars = official.filter((o) => dates.includes(o.date)).map((o) => { const [p, q] = dayBounds(o.date), X = (x(p) + x(q)) / 2; return `<path class="range" d="M${X - 5} ${y(o.hi)}h10M${X - 5} ${y(o.lo)}h10M${X} ${y(o.lo)}V${y(o.hi)}"/>`; }).join('');
  return `<div class="chart waves" data-t0="${t0}" data-t1="${t1}" data-l="${L}" data-r="${R}" data-w="${W}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Wave heights over the week, in feet">${g}<path class="table" d="${line(b)}"/><path class="tide" d="${line(a)}"/>${bars}<line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/></svg>
    <p class="legend"><span><i class="k1"></i>${names[0]}</span><span><i class="k2"></i>${names[1]}</span>${bars ? '<span><i class="k4"></i>official surf</span>' : ''}</p><p class="read" aria-live="polite">Feet. Touch the chart to read a time.</p></div>`;
}

/** Touch or mouse readout for wavesChart. */
export function wireWaves(root, { near, sea, names }) {
  const el = root.querySelector('.waves');
  if (!el) return;
  const svg = el.querySelector('svg'), line = el.querySelector('.cross'), out = el.querySelector('.read');
  const { t0, t1, l, r, w } = Object.fromEntries(Object.entries(el.dataset).map(([k, v]) => [k, +v]));
  const pick = (rows, t) => { let b = null; for (const s of rows) if (s[1] != null && Math.abs(s[0] - t) <= 2 * HOUR && (!b || Math.abs(s[0] - t) < Math.abs(b[0] - t))) b = s; return b ? `${Math.round(b[1])} ft` : 'no forecast'; };
  const move = (e) => {
    const b = svg.getBoundingClientRect(), X = Math.max(l, Math.min(w - r, ((e.clientX - b.left) / b.width) * w)), t = Math.round((t0 + ((X - l) / (w - l - r)) * (t1 - t0)) / HOUR) * HOUR;
    line.setAttribute('x1', X); line.setAttribute('x2', X); line.setAttribute('visibility', 'visible');
    out.textContent = `${new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: TZ }).format(t)} ${clock(t)}: ${names[0]} ${pick(near, t)}, ${names[1]} ${pick(sea, t)}`;
  };
  slide(el, move);
}

export { clock };
