// NOAA CO-OPS requests and parsing. All times are asked for in GMT and kept as epoch ms.

const API = 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter';
const ymd = (t) => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
const url = (p) => `${API}?${new URLSearchParams({ application: 'fishing_conditions', format: 'json', units: 'english', time_zone: 'gmt', ...p })}`;

export const hiloUrl = (station, a, b) => url({ product: 'predictions', datum: 'MLLW', interval: 'hilo', station, begin_date: ymd(a), end_date: ymd(b) });
/** Measured levels every 6 minutes, up to now (at most 31 days). 'hourly_height' looks lighter but stops at the last verified month. */
export const levelUrl = (station, a, b) => url({ product: 'water_level', datum: 'MLLW', station, begin_date: ymd(a), end_date: ymd(b) });
export const predHourlyUrl = (station, a, b) => url({ product: 'predictions', datum: 'MLLW', interval: 'h', station, begin_date: ymd(a), end_date: ymd(b) });
export const currentUrl = (station, a, b) => url({ product: 'currents_predictions', interval: 'MAX_SLACK', station, begin_date: ymd(a), end_date: ymd(b) });

/** "2026-12-08 00:06" (GMT) -> epoch ms */
export const noaaTime = (s) => Date.parse(`${s.replace(' ', 'T')}Z`);

function check(json) {
  if (!json || json.error) throw new Error((json && json.error && json.error.message) || 'empty answer from NOAA');
  return json;
}

/** Highs and lows as [t, ft, 'H' | 'L']. */
export const parseHilo = (json) => check(json).predictions.map((p) => [noaaTime(p.t), Number(p.v), p.type[0]]).filter((r) => Number.isFinite(r[1]));

/** Hourly observations or predictions as [t, ft], without gaps filled. */
export const parseSeries = (json) => (check(json).data || json.predictions).filter((p) => p.v !== '' && p.v != null).map((p) => [noaaTime(p.t), Number(p.v)]);

/** Current events as { t, type: 'slack' | 'flood' | 'ebb', kt }. */
export const parseCurrents = (json) => check(json).current_predictions.cp.map((c) => ({ t: noaaTime(c.Time), type: c.Type, kt: Math.abs(c.Velocity_Major) }));
