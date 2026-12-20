// Sunrise, sunset and twilight for a calendar day, from the standard sunrise equation (good to about a minute
// or two at this latitude). Times are epoch ms; null when the sun does not reach that height.

const RAD = Math.PI / 180;
const sin = (d) => Math.sin(d * RAD);
const cos = (d) => Math.cos(d * RAD);

/** Both crossings of `altitude` (degrees) on the local solar day whose calendar date is y-m-d. */
export function sunCrossings(y, m, d, lat, lon, altitude) {
  const n = Math.round(Date.UTC(y, m - 1, d, 12) / 864e5 + 2440587.5 - 2451545);
  const J = n + 0.0008 - lon / 360;
  const M = (357.5291 + 0.98560028 * J) % 360;
  const C = 1.9148 * sin(M) + 0.02 * sin(2 * M) + 0.0003 * sin(3 * M);
  const L = (M + C + 180 + 102.9372) % 360;
  const transit = 2451545 + J + 0.0053 * sin(M) - 0.0069 * sin(2 * L);
  const dec = Math.asin(sin(L) * sin(23.4397)) / RAD;
  const c = (sin(altitude) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec));
  if (c < -1 || c > 1) return [null, null];
  const w = Math.acos(c) / RAD / 360;
  const ms = (jd) => Math.round((jd - 2440587.5) * 864e5);
  return [ms(transit - w), ms(transit + w)];
}

/** All the light times for a day: { rise, set, civil: [a, b], nautical: [a, b], astro: [a, b] }. */
export function sunTimes(dateString, lat, lon) {
  const [y, m, d] = dateString.split('-').map(Number);
  const at = (alt) => sunCrossings(y, m, d, lat, lon, alt);
  const [rise, set] = at(-0.833);
  return { rise, set, civil: at(-6), nautical: at(-12), astro: at(-18) };
}

/** The usable part of the day: 'sun' = sunrise to sunset; 'legal' = half an hour wider at each end; null = whole day. */
export function lightWindow(sun, kind) {
  const pad = kind === 'legal' ? 30 * 60e3 : 0;
  return [sun.rise - pad, sun.set + pad];
}
