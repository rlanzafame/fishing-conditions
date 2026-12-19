// Tide arithmetic on highs and lows: rows [t, ft, 'H' | 'L'] sorted by time. Levels are feet above MLLW,
// the zero of US tide tables. Between a high and a low the level follows half a cosine (within about 0.05 ft
// of NOAA's own curve at San Francisco; worst case 0.17 ft).

const HOUR = 36e5;
const DAY = 24 * HOUR;

/** Index i of the last row at or before t, or -1. */
function before(rows, t) {
  let lo = 0, hi = rows.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (rows[mid][0] <= t) lo = mid + 1; else hi = mid; }
  return lo - 1;
}

/** Predicted level at t, or NaN outside the rows. */
export function levelAt(rows, t) {
  const i = before(rows, t);
  if (i < 0) return NaN;
  if (i === rows.length - 1) return rows[i][0] === t ? rows[i][1] : NaN;
  const [ta, a] = rows[i], [tb, b] = rows[i + 1];
  return (a + b) / 2 + ((a - b) / 2) * Math.cos((Math.PI * (t - ta)) / (tb - ta));
}

/** 'falling' (ebb, going out), 'rising' (flood, coming in), or null. */
export function tideDirection(rows, t) {
  const i = before(rows, t);
  return i < 0 || i >= rows.length - 1 ? null : rows[i + 1][1] < rows[i][1] ? 'falling' : 'rising';
}

/** When the level passes `limit` between rows i and i + 1 (which must straddle it). */
function crossing([ta, a], [tb, b], limit) {
  return ta + ((tb - ta) * Math.acos(Math.max(-1, Math.min(1, (2 * limit - a - b) / (a - b))))) / Math.PI;
}

/**
 * Every stretch below `limit` that touches [t0, t1]: { start, end, low: [t, ft] }.
 * `limit` is in predicted feet; subtract the water level difference first to work with the likely real level.
 */
export function lowWindows(rows, limit, t0, t1) {
  const out = [];
  for (let i = 1; i < rows.length - 1; i++) {
    const r = rows[i];
    if (r[2] !== 'L' || r[1] >= limit) continue;
    const start = rows[i - 1][1] > limit ? crossing(rows[i - 1], r, limit) : rows[i - 1][0];
    const end = rows[i + 1][1] > limit ? crossing(r, rows[i + 1], limit) : rows[i + 1][0];
    if (end > t0 && start < t1) out.push({ start, end, low: [r[0], r[1]] });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Observed minus predicted: how far the real sea sits above (+) or below (−) the tide table.
// ---------------------------------------------------------------------------

/** Errors measured at San Francisco and Point Reyes, Sep 2025 to Nov 2026 (research/RESEARCH.md): [days ahead, typical, 90%]. */
export const ERROR_TABLE = [[0, 0.15, 0.25], [1, 0.21, 0.32], [3, 0.26, 0.42], [7, 0.28, 0.46], [14, 0.31, 0.5], [30, 0.33, 0.55], [60, 0.4, 0.71], [120, 0.4, 0.72], [180, 0.44, 0.76], [240, 0.52, 0.92]];

function lookup(days, col) {
  const T = ERROR_TABLE;
  if (days <= 0) return T[0][col];
  for (let i = 1; i < T.length; i++) if (days <= T[i][0]) { const f = (days - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[i - 1][col] + f * (T[i][col] - T[i - 1][col]); }
  return T[T.length - 1][col];
}

/**
 * Forecast of the difference from hourly rows [t, observed − predicted].
 * Method: the 30-day average, plus the last day's departure from it, fading over about 4 days.
 * Returns null when there is too little recent data (under 12 h in the last 30 h).
 */
const means = new WeakMap();
/** Average predicted level over the coming year, or over what is loaded. */
export function yearMean(hilo) {
  if (!means.has(hilo)) {
    let sum = 0, time = 0;
    const end = hilo[0][0] + 365.25 * 864e5;
    for (let i = 1; i < hilo.length && hilo[i][0] <= end; i++) { const dt = hilo[i][0] - hilo[i - 1][0]; sum += dt * (hilo[i][1] + hilo[i - 1][1]) / 2; time += dt; }
    means.set(hilo, time ? sum / time : null);
  }
  return means.get(hilo);
}

export function makeOffset(diff, now) {
  const mean = (a, b) => { const v = diff.filter(([t]) => t > a && t <= b).map((r) => r[1]); return { n: v.length, v: v.reduce((s, x) => s + x, 0) / v.length }; };
  const last = mean(now - 30 * HOUR, now);
  const month = mean(now - 30 * DAY, now);
  if (last.n < 12) return null;
  return {
    last: last.v,
    month: month.v,
    newest: diff[diff.length - 1][0],
    at(t) { const d = Math.max(0, (t - now) / DAY); return month.v + Math.exp(-d / 4) * (last.v - month.v); },
    typical: (t) => lookup((t - now) / DAY, 1),
    p90: (t) => lookup((t - now) / DAY, 2),
  };
}

/**
 * Will this low get below the limit? 'likely' | 'maybe' | 'no', from the likely real level and its typical error.
 * Without an offset the tide table is all there is, so the best possible answer is 'maybe'.
 */
export function chance(predictedLow, limit, offset, t) {
  if (!offset) return predictedLow < limit ? 'maybe' : 'no';
  const real = predictedLow + offset.at(t);
  const e = offset.typical(t);
  return real <= limit - e ? 'likely' : real <= limit + e ? 'maybe' : 'no';
}
