// Sample conditions for the mockups. 'real' is the saved copy of 18 December 2026 (a stormy week). 'calm' and
// 'mixed' are MADE UP from it by scaling wind and waves; the app labels them as made up. Tides and measured
// water levels stay real in all three.

const DAY = 864e5;

export const SAMPLES = {
  real: 'Saved real forecast, Dec 18, 2026 (stormy week)',
  mixed: 'Made-up forecast: storm, then clearing',
  calm: 'Made-up forecast: calm week',
};

const round = (v) => Math.round(v * 10) / 10;

export function makeSample(real, kind) {
  if (kind === 'real') return real;
  // per day from the sample date: what share of the real wind and waves to keep
  const share = kind === 'calm' ? () => 0.18 : (d) => [1, 0.8, 0.5, 0.3, 0.25, 0.3, 0.45, 0.6][Math.max(0, Math.min(7, d))];
  const day = (t) => Math.floor((t - real.fetched) / DAY);
  const cap = kind === 'calm' ? { wind: 8, gust: 12, seas: 3, swell: 3, chop: 1 } : {};
  const cutoff = kind === 'calm' ? -Infinity : real.fetched + 2 * DAY;
  const grid = {};
  for (const [cell, g] of Object.entries(real.grid)) {
    const n = { ...g };
    for (const k of ['wind', 'gust', 'seas', 'swell', 'chop']) n[k] = split(g[k]).map(([a, b, v]) => [a, b, round(Math.min(v * share(day(a)), cap[k] ?? Infinity))]);
    n.period = g.period.map(([a, b, v]) => [a, b, v ? 13 : 0]);
    n.vis = g.vis.map(([a, b, v]) => [a, b, Math.max(v, 8)]);
    n.hazards = g.hazards.filter((h) => h[1] <= cutoff);
    if (kind === 'calm') n.rain = g.rain.map(([a, b]) => [a, b, 5]);
    grid[cell] = n;
  }
  const alerts = Object.fromEntries(Object.entries(real.alerts).map(([z, l]) => [z, l.filter((a) => a.end <= cutoff)]));
  const surf = Object.fromEntries(Object.entries(real.surf).map(([z, s]) => [z, s && { ...s, headlines: kind === 'calm' ? [] : s.headlines, days: s.days.map((d, i) => ({ ...d, surf: d.surf.map((x) => { const f = kind === 'calm' ? 0.18 : share(i); return { ...x, lo: Math.round(x.lo * f) || 1, hi: Math.round(x.hi * f) || 2 }; }) })) }]));
  const marine = Object.fromEntries(Object.entries(real.marine).map(([z, m]) => [z, m && { ...m, headlines: [], periods: [{ name: 'SAMPLE', text: 'This is a made-up forecast, so there are no forecaster words to show.' }] }]));
  const near = (rows, f) => rows.map(([t, h, p, d]) => [t, +(h * f(t) * (kind === 'calm' ? 0.7 : 1)).toFixed(2), kind === 'calm' ? 13 : p, d]);
  const beach = Object.fromEntries(Object.entries(real.beach).map(([id, b]) => [id, { main: near(b.main, (t) => share(day(t))), other: near(b.other, (t) => share(day(t))), recent: near(b.recent, () => share(0)) }]));
  return { ...real, grid, alerts, surf, marine, beach };
}

/** Cut long forecast steps at each day so the daily share applies to the right hours. */
function split(rows) {
  const out = [];
  for (const [a, b, v] of rows) for (let t = a; t < b; t += 6 * 36e5) out.push([t, Math.min(b, t + 6 * 36e5), v]);
  return out;
}
