import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getJson } from '../src/data.js';
import { packHilo, unpackHilo } from '../src/noaa.js';
import { score } from '../scripts/wave-log.mjs';

const json = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const H = 36e5;

/** Replace fetch by answers in order: a function of the abort signal. Returns the number of requests and the result. */
async function ask(answers, opt) {
  const real = globalThis.fetch; let n = 0;
  globalThis.fetch = (u, { signal }) => answers[Math.min(n++, answers.length - 1)](signal);
  try { const value = await getJson('https://example.test/', 'json', { slow: 40, stop: 300, pause: 10, ...opt }).catch((e) => e); return { n, value }; } finally { globalThis.fetch = real; }
}
const yes = (v) => async () => new Response(JSON.stringify(v)), no = (status) => async () => new Response('', { status });
const hang = (signal) => new Promise((_, bad) => signal.addEventListener('abort', () => bad(new Error('aborted'))));

test('reading: a hanging request is overtaken, server errors are tried again, and it always ends', async () => {
  assert.deepEqual(await ask([yes(1)]), { n: 1, value: 1 });
  assert.deepEqual(await ask([hang, yes(2)]), { n: 2, value: 2 });
  assert.deepEqual(await ask([no(503), no(503), yes(3)]), { n: 3, value: 3 });
  const gone = await ask([no(404)]); assert.equal(gone.n, 1); assert.equal(gone.value.status, 404);
  const broken = await ask([no(500)]); assert.equal(broken.n, 3); assert.equal(broken.value.status, 500);
  const t = Date.now(), never = await ask([hang]); assert.match(never.value.message, /in time/); assert.ok(Date.now() - t < 1500);
});

test('wave forecast score: error, lean, grade and bad misses by days ahead', () => {
  const D = 864e5, ft = 0.3048, log = { saved: 0, beach: { A: { main: [[H, 2 * ft], [2 * H, 4 * ft], [3 * D + H, 2 * ft], [4 * D, 9 * ft]], other: null } } };
  const r = score([log], { A: [[H, 2 * ft], [2 * H, 8 * ft], [3 * D + H, 6 * ft]] });
  assert.deepEqual(r.map((x) => [x.ahead, x.n, x.same, x.miss]), [[0, 2, 0.5, 0], [3, 1, 0, 1]]);
  assert.ok(Math.abs(r[1].lean + 2 / 3) < 1e-9 && Math.abs(r[1].error - 2 / 3) < 1e-9);
});

test('saved tide predictions equal NOAA’s own answer in the sample, for every station in use', () => {
  const { stations } = json('data/tides.json'), { hilo } = json('data/sample/real.json'), { places } = json('data/places.json');
  for (const s of new Set(places.map((p) => p.tide))) {
    const rows = unpackHilo(stations[s]), by = new Map(rows.map((r) => [r[0], r])); let same = 0;
    for (const r of hilo[s]) if (r[0] >= rows[0][0]) { assert.deepEqual(by.get(r[0]), r); same++; }
    assert.ok(same > 1000, `${s}: ${same}`);
    for (let i = 1; i < rows.length; i++) assert.ok(rows[i][0] - rows[i - 1][0] < 12 * H && rows[i][2] !== rows[i - 1][2]);
    assert.deepEqual(packHilo(rows), stations[s]);
  }
  assert.throws(() => packHilo([[0, 1, 'H'], [6e4, 1, 'H']]));
});
