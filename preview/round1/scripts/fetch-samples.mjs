// Saves one real copy of every source the app reads, so mockups and tests can run without the network:
//   node scripts/fetch-samples.mjs
// Writes data/sample/real.json. The calm and mixed samples are made from it in src/sample.js and labelled as made up.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { hiloUrl, levelUrl, predHourlyUrl, currentUrl, parseHilo, parseSeries, parseCurrents } from '../src/noaa.js';
import { gridUrl, alertsUrl, parseGrid, parseAlerts, latestProduct, parseSurf, parseMarine } from '../src/nws.js';

const root = new URL('../', import.meta.url);
const { places } = JSON.parse(await readFile(new URL('data/places.json', root), 'utf8'));

async function get(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'fishing-conditions sample script' }, signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i === 3) throw new Error(`${url}: ${e.message}`);
      await new Promise((s) => setTimeout(s, 1500));
    }
  }
}

const DAY = 864e5;
const now = Date.now();
const out = { fetched: now, hilo: {}, level: {}, grid: {}, alerts: {}, surf: {}, marine: {}, current: {} };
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

await mkdir(new URL('data/sample/', root), { recursive: true });
await writeFile(new URL('data/sample/real.json', root), JSON.stringify(out));
console.log(new Date(now).toISOString(), Object.fromEntries(Object.entries(out).slice(1).map(([k, v]) => [k, Object.entries(v).map(([a, b]) => `${a}:${Array.isArray(b) ? b.length : b && typeof b === 'object' ? Object.keys(b).length : b}`).join(' ')])));
