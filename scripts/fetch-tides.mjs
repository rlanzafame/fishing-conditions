// Saves the tide predictions of every place until the end of the year after next, so the app does not have to ask for them:
//   node scripts/fetch-tides.mjs
// Writes data/tides.json. Predictions do not change once NOAA has published them. The app asks NOAA again for dates the
// file does not reach, so run this once a year.
import { readFile, writeFile } from 'node:fs/promises';
import { hiloUrl, parseHilo, packHilo, unpackHilo } from '../src/noaa.js';

const root = new URL('../', import.meta.url), DAY = 864e5;
const { places } = JSON.parse(await readFile(new URL('data/places.json', root), 'utf8'));
const year = new Date().getUTCFullYear(), from = Date.now() - 7 * DAY, to = Date.UTC(year + 2, 11, 31);
const out = { _about: 'Tide predictions by NOAA CO-OPS, saved by scripts/fetch-tides.mjs. Per station: t0 = first high or low (epoch minutes), h = 1 when it is a high, then [minutes since the one before, thousandths of a foot above MLLW] in turn.', saved: new Date().toISOString().slice(0, 10), stations: {} };
for (const s of new Set(places.map((p) => p.tide))) {
  const r = await fetch(hiloUrl(s, from, to), { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${s}: HTTP ${r.status}`);
  const rows = parseHilo(await r.json());
  out.stations[s] = packHilo(rows);
  if (JSON.stringify(unpackHilo(out.stations[s])) !== JSON.stringify(rows)) throw new Error(`${s}: the packed copy differs`);
  console.log(s, rows.length, new Date(rows[0][0]).toISOString(), new Date(rows.at(-1)[0]).toISOString());
}
await writeFile(new URL('data/tides.json', root), JSON.stringify(out));
