// How good are the beach wave forecasts some days ahead?
//   node scripts/wave-log.mjs save <folder>    keeps today's forecast for every beach (the job in .github/workflows/wave-log.yml runs this daily)
//   node scripts/wave-log.mjs check <folder>   compares all kept forecasts with the model that is fed by wave buoys
// To get the kept forecasts: gh run download --repo rlanzafame/fishing-conditions --pattern "wave-log-*" --dir <folder>
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beachUrl, nowSizeUrl, nowSize, nowUrl, parseBeach } from '../src/waves.js';
import { latestProduct, parseSurf } from '../src/nws.js';

const DAY = 864e5, FT = 1 / 0.3048;

async function get(url, as = 'json') {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'fishing-conditions wave log' }, signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r[as]();
    } catch (e) { if (i === 3) throw new Error(`${url}: ${e.message}`); await new Promise((s) => setTimeout(s, 3000 * (i + 1))); }
  }
}

const grade = (ft) => (ft <= 3 ? 'good' : ft <= 5 ? 'ok' : 'poor'); // the app's limits for crab, before breaking

/**
 * Forecasts [{ saved, beach: { id: { main, other } } }] against what happened { id: [[t, m, ...]] }. Per model and number of
 * days ahead: hours compared, typical error (median, share of the real height), lean (+ = forecast too high),
 * same grade, and the bad misses: forecast good, really over 5 ft.
 */
export function score(logs, seen) {
  const rows = new Map(), real = Object.fromEntries(Object.entries(seen).map(([k, l]) => [k, new Map(l.map((r) => [r[0], r[1]]))]));
  for (const log of logs) for (const [id, b] of Object.entries(log.beach)) for (const model of ['main', 'other']) for (const [t, hs] of b[model] || []) {
    const was = real[id] && real[id].get(t), ahead = Math.floor((t - log.saved) / DAY);
    if (!was || ahead < 0) continue;
    const k = `${model} ${ahead}`; if (!rows.has(k)) rows.set(k, { model, ahead, n: 0, off: [], same: 0, miss: 0 });
    const r = rows.get(k), f = grade(hs * FT), w = grade(was * FT);
    r.n++; r.off.push((hs - was) / was); r.same += f === w; r.miss += f === 'good' && w === 'poor';
  }
  const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
  return [...rows.values()].sort((a, b) => (a.model < b.model ? -1 : a.model > b.model ? 1 : a.ahead - b.ahead)).map((r) => ({ model: r.model, ahead: r.ahead, n: r.n, error: mid(r.off.map(Math.abs)), lean: mid(r.off), same: r.same / r.n, miss: r.miss / r.n }));
}

async function save(dir) {
  const { places } = JSON.parse(await readFile(new URL('../data/places.json', import.meta.url), 'utf8')), now = Date.now(), beach = {}, failed = [];
  for (const id of new Set(places.map((p) => p.beach && p.beach.id).filter(Boolean))) {
    const read = async (set) => { try { return parseBeach(await get(beachUrl(id, set), 'text')).filter((r) => r[0] >= now); } catch (e) { failed.push(e.message); return null; } };
    beach[id] = { main: await read('ecmwf_fc'), other: await read('forecast') };
  }
  let surf = null;
  try { const p = await latestProduct('SRF', get); surf = Object.fromEntries(['CAZ505', 'CAZ509'].map((z) => [z, parseSurf(p, z)])); } catch (e) { failed.push(e.message); }
  const n = Object.values(beach).filter((b) => b.main && b.main.length).length;
  if (!n) throw new Error(`nothing could be saved: ${failed[0]}`);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, `waves-${new Date(now).toISOString().slice(0, 10)}.json`), JSON.stringify({ saved: now, beach, surf }));
  console.log(`${n} of ${Object.keys(beach).length} beaches saved${failed.length ? `; failed:\n${failed.join('\n')}` : ''}`);
}

async function check(dir) {
  const files = (await readdir(dir, { recursive: true })).filter((f) => /waves-[\d-]+\.json$/.test(f)), logs = [];
  for (const f of files) logs.push(JSON.parse(await readFile(join(dir, f), 'utf8')));
  if (!logs.length) throw new Error('no kept forecasts in that folder');
  const first = Math.min(...logs.map((l) => l.saved)), hours = Math.ceil((Date.now() - first) / 36e5) + 24, seen = {};
  for (const id of new Set(logs.flatMap((l) => Object.keys(l.beach)))) seen[id] = parseBeach(await get(nowUrl(id, nowSize(await get(nowSizeUrl(id), 'text')), hours), 'text'));
  const pc = (v) => `${Math.round(v * 100)}%`.padStart(6);
  console.log(`${logs.length} forecasts since ${new Date(first).toISOString().slice(0, 10)}\nmodel  days ahead   hours  error   lean  same grade  good but really over 5 ft`);
  for (const r of score(logs, seen)) console.log(`${r.model.padEnd(6)} ${String(r.ahead).padStart(10)} ${String(r.n).padStart(7)} ${pc(r.error)} ${pc(r.lean)} ${pc(r.same).padStart(11)} ${pc(r.miss).padStart(26)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, dir] = process.argv.slice(2);
  if (!dir || !['save', 'check'].includes(what)) { console.error('Use: wave-log.mjs save|check <folder>'); process.exit(1); }
  await (what === 'save' ? save : check)(dir);
}
