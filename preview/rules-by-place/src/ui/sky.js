// Sun and moon: small round icons, and the pop-up behind them.

import { sunTimes } from '../sun.js';
import { moonAt, moonPhases } from '../moon.js';
import { dayBounds } from '../verdict.js';
import { fmtShortDate } from '../time.js';
import { TZ } from '../verdict.js';
import { t24 } from './charts.js';

const svg = (d, cls = '') => `<svg class="sk ${cls}" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">${d}</svg>`;
/** A round sun with an arrow: up for sunrise, down for sunset. */
const sunArrow = (up) => `<circle class="sk-sun ${up ? '' : 'low'}" cx="12" cy="12" r="9.500"/><path class="sk-line" d="${up ? 'M12 17V7.500M8 11.200l4-4 4 4' : 'M12 7v9.500M8 12.800l4 4 4-4'}"/>`;
export const SUNRISE = svg(sunArrow(true)), SUNSET = svg(sunArrow(false));
export const SUN = svg('<circle class="sk-sun" cx="12" cy="12" r="9"/>');

/** The moon as it looks: cycle 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
export function moonIcon(cycle) {
  const wax = cycle < 0.5, crescent = cycle < 0.25 || cycle > 0.75, rx = (9 * Math.abs(Math.cos(2 * Math.PI * cycle))).toFixed(2);
  const lit = `M12 3A9 9 0 0 ${wax ? 1 : 0} 12 21A${rx} 9 0 0 ${wax === crescent ? 0 : 1} 12 3z`;
  return svg(`<circle class="sk-dark" cx="12" cy="12" r="9"/><path class="sk-lit" d="${lit}"/><circle class="sk-rim" cx="12" cy="12" r="9"/>`);
}
/** "In the dark": a crescent, whatever the real phase. */
export const DARK = moonIcon(0.13);

export const noon = (d) => dayBounds(d)[0] + 12 * 36e5;
const lower = (n) => n.replace(/ moon$/, '').toLowerCase();
/** The moon's shape on a date and its next phase. */
export const moonLine = (d) => { const m = moonAt(noon(d)); return `${moonIcon(m.cycle)} ${lower(m.next.name)} ${fmtShortDate(m.next.t, TZ)}`; };
/** Attributes that make an element open the sun and moon pop-up. */
export const skyData = (place, d) => `data-sky="${place.lat},${place.lon},${d}"`;
/** Sunrise, sunset and moon in one line; a tap opens the pop-up. */
export const skyLine = (place, d) => { const s = sunTimes(d, place.lat, place.lon); return `<button class="small num mute sky" ${skyData(place, d)} aria-label="Sunrise ${t24(s.rise)}, sunset ${t24(s.set)}, moon. More about sun and moon."><span>${SUNRISE} ${t24(s.rise)}</span><span>${SUNSET} ${t24(s.set)}</span><span>${moonLine(d)}</span></button>`; };

/** Everything about the sun and moon on a day. */
export function skyDetail(lat, lon, d) {
  const s = sunTimes(d, lat, lon), [t0] = dayBounds(d), m = moonAt(noon(d)), min = Math.round((s.set - s.rise) / 6e4);
  const row = (n, why, [a, b]) => `<tr><th>${n}<br><span class="small mute">${why}</span></th><td>${a == null ? '–' : t24(a)}</td><td>${b == null ? '–' : t24(b)}</td></tr>`;
  const name = ['New moon', 'Growing crescent', 'First quarter', 'Growing, more than half', 'Full moon', 'Shrinking, more than half', 'Last quarter', 'Shrinking crescent'][m.shape];
  return `<div class="skyhead"><span class="skybig">${moonIcon(m.cycle)}</span><div><b>${name}</b><br><span class="small mute">About ${Math.round(((1 - Math.cos(2 * Math.PI * m.cycle)) / 2) * 100)}% lit at noon</span></div></div>
    <table class="plain"><thead><tr><th></th><th>${SUNRISE} Morning</th><th>${SUNSET} Evening</th></tr></thead>${row('Sun', 'rises and sets', [s.rise, s.set])}${row('Civil twilight', 'light enough to walk without a lamp', s.civil)}${row('Nautical twilight', 'horizon still visible at sea', s.nautical)}${row('Astronomical twilight', 'fully dark outside these times', s.astro)}</table>
    <p class="small">${Math.floor(min / 60)} h ${min % 60} min of daylight.</p>
    <h3>Next moon phases</h3><div class="phases">${moonPhases(t0, t0 + 31 * 864e5).slice(0, 4).map((x) => `<span>${moonIcon(x.phase / 4)}<b>${fmtShortDate(x.t, TZ)}</b><small>${lower(x.name)}</small></span>`).join('')}</div>
    <p class="small mute">Around a new or full moon, high tides are higher and low tides lower. Around the quarters, they differ less.</p>`;
}
