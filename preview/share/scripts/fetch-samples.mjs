// Saves one real copy of every source the app reads, so mockups and tests can run without the network:
//   node scripts/fetch-samples.mjs
// Writes data/sample/real.json. The calm and mixed samples are made from it in src/sample.js and labelled as made up.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { hiloUrl, levelUrl, predHourlyUrl, currentUrl, parseHilo, parseSeries, parseCurrents } from '../src/noaa.js';
import { gridUrl, alertsUrl, parseGrid, parseAlerts, latestProduct, parseSurf, parseMarine } from '../src/nws.js';

import { beachUrl, nowSizeUrl, nowSize, nowUrl, parseBeach } from '../src/waves.js';

const root = new URL('../', import.meta.url);
const { places } = JSON.parse(await readFile(new URL('data/places.json', root), 'utf8'));

async function get(url, as = 'json') {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'fishing-conditions sample script' }, signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r[as]();
    } catch (e) {
      if (i === 3) throw new Error(`${url}: ${e.message}`);
      await new Promise((s) => setTimeout(s, 1500));
    }
  }
}

const DAY = 864e5;
const now = Date.now();
const out = { fetched: now, hilo: {}, level: {}, grid: {}, alerts: {}, surf: {}, marine: {}, current: {}, beach: {} };
const uniq = (f) => [...new Set(places.map(f).filter(Boolean))];

for (const s of uniq((p) => p.tide)) out.hilo[s] = parseHilo(await get(hiloUrl(s, now - 3 * DAY, now + 400 * DAY)));
for (const g of uniq((p) => p.gauge)) {
  const obs = parseSeries(await get(levelUrl(g, now - 30 * DAY, now)));
  const pred = parseSeries(await get(predHourlyUrl(g, now - 30 * DAY, now)));
  const m = new Map(pred);
  // only what the app needs: hourly observed minus predicted
  out.level[g] = obs.filter(([t]) => m.has(t)).map(([t, v]) => [t, +(v - m.get(t)).toFixed(3)]);
}
for (const c of uniq((p) => p.current)) out.current[c] = parseCurrents(await get(currentUrl(c, now - DAY, now + 29 * DAY)));
for (const g of new Set([...uniq((p) => p.grid), ...uniq((p) => p.seaGrid)])) out.grid[g] = parseGrid(await get(gridUrl(g)));
for (const z of new Set(places.flatMap((p) => p.zones))) out.alerts[z] = parseAlerts(await get(alertsUrl(z)));
const srf = await latestProduct('SRF', get);
for (const z of uniq((p) => p.surfZone)) out.surf[z] = parseSurf(srf, z);
const cwf = await latestProduct('CWF', get);
for (const z of uniq((p) => p.marineZone)) out.marine[z] = parseMarine(cwf, z);
for (const b of uniq((p) => p.beach && p.beach.id)) {
  const read = async (url) => parseBeach(await get(url, 'text'));
  out.beach[b] = { main: await read(beachUrl(b, 'ecmwf_fc')), other: await read(beachUrl(b, 'forecast')), recent: await read(nowUrl(b, nowSize(await get(nowSizeUrl(b), 'text')))) };
}

await mkdir(new URL('data/sample/', root), { recursive: true });
await writeFile(new URL('data/sample/real.json', root), JSON.stringify(out));
console.log(new Date(now).toISOString(), Object.fromEntries(Object.entries(out).slice(1).map(([k, v]) => [k, Object.entries(v).map(([a, b]) => `${a}:${Array.isArray(b) ? b.length : b && typeof b === 'object' ? Object.keys(b).length : b}`).join(' ')])));
