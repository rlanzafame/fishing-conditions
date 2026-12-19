import test from 'node:test';
import { yearMean } from '../src/tide.js';
import { moonAt } from '../src/moon.js';
import { eelAct, bottleAct } from '../src/ui/kraken-acts.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levelAt, lowWindows, tideDirection, makeOffset, chance } from '../src/tide.js';
import { sunTimes, lightWindow } from '../src/sun.js';
import { parseHilo, parseSeries } from '../src/noaa.js';
import { durationMs, parseGrid, parseSurf, at } from '../src/nws.js';
import { surfEstimate, under, over, worst, bestLow, assessShore, assessBoat, mouthAt, dayBounds } from '../src/verdict.js';
import { makeSample } from '../src/sample.js';
import { breakerHeight, surfHeight, parseBeach, makeBeach, beachSurf, officialSurf, waveInsights } from '../src/waves.js';

const json = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const { places } = json('data/places.json');
const { activities, boat } = json('data/activities.json');
const place = (id) => places.find((p) => p.id === id);
const act = (id) => { const a = activities.find((x) => x.id === id); return id === 'crab-shore' ? { ...a, surf: { green: 4, yellow: 7 }, wind: { green: 15, yellow: 25 } } : a; };
const H = 36e5, T0 = Date.UTC(2027, 0, 10, 8); // midnight in California
const min = (a, b) => Math.abs(a - b) / 60e3;

test('tide level runs between high and low and crosses the middle halfway', () => {
  const r = [[0, 6, 'H'], [6 * H, 0, 'L'], [12 * H, 4, 'H']];
  assert.equal(levelAt(r, 0), 6);
  assert.ok(Math.abs(levelAt(r, 3 * H) - 3) < 1e-9);
  assert.ok(Number.isNaN(levelAt(r, -1)));
  assert.equal(tideDirection(r, H), 'falling');
  assert.equal(tideDirection(r, 7 * H), 'rising');
});

test('a low window starts and ends at the limit', () => {
  const r = [[0, 6, 'H'], [6 * H, -1, 'L'], [12 * H, 4, 'H']];
  const [w] = lowWindows(r, 0, 0, 12 * H);
  assert.ok(Math.abs(levelAt(r, w.start)) < 1e-6 && Math.abs(levelAt(r, w.end)) < 1e-6);
  assert.ok(w.start < 6 * H && w.end > 6 * H);
  assert.equal(lowWindows(r, -1.5, 0, 12 * H).length, 0);
});

test('sunrise and sunset match published San Francisco times', () => {
  // timeanddate/USNO: 21 Dec 2026 sunrise 7:21 am, sunset 4:54 pm PST; 21 Jun 2027 5:48 am, 8:35 pm PDT
  const w = sunTimes('2026-12-21', 37.77, -122.42), s = sunTimes('2027-06-21', 37.77, -122.42);
  assert.ok(min(w.rise, Date.UTC(2026, 11, 21, 15, 21)) < 3 && min(w.set, Date.UTC(2026, 11, 22, 0, 54)) < 3);
  assert.ok(min(s.rise, Date.UTC(2027, 5, 21, 12, 48)) < 3 && min(s.set, Date.UTC(2027, 5, 22, 3, 35)) < 3);
  assert.ok(w.astro[0] < w.nautical[0] && w.nautical[0] < w.civil[0] && w.civil[0] < w.rise);
  assert.equal(lightWindow(w, 'legal')[0], w.rise - 30 * 60e3);
});

const steady = (v, now) => Array.from({ length: 720 }, (_, i) => [now - (719 - i) * H, v]);

test('the water level difference: steady stays, a spike fades to the monthly average', () => {
  const o = makeOffset(steady(0.6, T0), T0);
  assert.ok(Math.abs(o.at(T0) - 0.6) < 1e-9 && Math.abs(o.at(T0 + 90 * 24 * H) - 0.6) < 1e-9);
  const spike = steady(0.5, T0).map(([t, v]) => [t, t > T0 - 30 * H ? 1.5 : v]);
  const s = makeOffset(spike, T0);
  assert.ok(s.at(T0) > 1.49 && s.at(T0 + 30 * 24 * H) < 0.6);
  assert.ok(s.typical(T0 + 60 * 24 * H) > s.typical(T0 + 24 * H));
  assert.equal(makeOffset(steady(0.6, T0 - 5 * 24 * H), T0), null, 'old readings are not used');
});

test('high water turns a tide-table yes into maybe or no', () => {
  const o = makeOffset(steady(0.6, T0), T0);
  assert.equal(chance(-1.5, 0, o, T0), 'likely');
  assert.equal(chance(-0.6, 0, o, T0), 'maybe');
  assert.equal(chance(-0.1, 0, o, T0), 'no');
  assert.equal(chance(-1.5, 0, null, T0), 'maybe', 'never "likely" without measured levels');
});

test('grades: worst wins, missing is never good, danger beats missing', () => {
  assert.equal(under(10, { green: 10, yellow: 15 }), 'good');
  assert.equal(under(15.1, { green: 10, yellow: 15 }), 'no');
  assert.equal(under(null, { green: 10, yellow: 15 }), 'unknown');
  assert.equal(over(2, { green: 2.5, yellow: 1.5 }), 'caution');
  assert.equal(worst(['good', 'caution', 'unknown']), 'unknown');
  assert.equal(worst(['unknown', 'no']), 'no');
});

test('NOAA and NWS parsing', () => {
  assert.deepEqual(parseHilo({ predictions: [{ t: '2026-12-22 23:49', v: '-1.334', type: 'L' }] }), [[Date.UTC(2026, 11, 22, 23, 49), -1.334, 'L']]);
  assert.deepEqual(parseSeries({ data: [{ t: '2026-12-22 23:00', v: '' }] }), []);
  assert.throws(() => parseHilo({ error: { message: 'No data' } }), /No data/);
  assert.equal(durationMs('P1DT6H'), 30 * H);
  assert.equal(durationMs('PT1H30M'), 1.5 * H);
  const g = parseGrid({ properties: { updateTime: '2026-12-18T16:00:00+00:00', windSpeed: { values: [{ validTime: '2026-12-18T16:00:00+00:00/PT2H', value: 18.52 }] }, waveHeight: { values: [{ validTime: '2026-12-18T16:00:00+00:00/PT2H', value: 3.048 }] } } });
  const t = Date.UTC(2026, 11, 18, 17);
  assert.equal(at(g.wind, t), 10);
  assert.equal(at(g.seas, t), 10);
  assert.equal(at(g.wind, t + 2 * H), null);
});

test('surf forecast text: days, directions, headlines, and only the asked zone', () => {
  const text = `\nCAZ505-191300-\nSONOMA\n302 PM PST Fri Dec 18 2026\n\n...HIGH SURF ADVISORY THROUGH 12 AM\nSUNDAY...\n\n.REST OF TODAY...\nSurf Height...................Northwest Facing Beaches - 15 to 20 feet.\n                              South Facing Beaches - 5 to 8 feet.\n\n.SATURDAY...\nSurf Height...................Northwest Facing Beaches - 16 to 21 feet.\n\n$$\n\nCAZ509-191300-\n.SATURDAY...\nSurf Height...................1 to 3 feet.\n$$`;
  const p = { issued: Date.UTC(2026, 11, 18, 23, 2), text };
  const s = parseSurf(p, 'CAZ505');
  assert.deepEqual(s.headlines, ['HIGH SURF ADVISORY THROUGH 12 AM SUNDAY']);
  assert.deepEqual(s.days.map((d) => d.date), ['2026-12-18', '2026-12-19']);
  assert.deepEqual(s.days[0].surf, [{ facing: 'Northwest', lo: 15, hi: 20 }, { facing: 'South', lo: 5, hi: 8 }]);
  assert.deepEqual(parseSurf(p, 'CAZ509').days[0].surf, [{ facing: '', lo: 1, hi: 3 }]);
  assert.equal(parseSurf(p, 'CAZ999'), null);
});

const real = json('data/sample/real.json');
const ctx = (kind, id) => { const s = makeSample(real, kind), p = place(id); return { place: p, hilo: s.hilo[p.tide], offset: makeOffset(s.level[p.gauge], s.fetched), fx: { grid: s.grid[p.grid], seaGrid: s.grid[p.seaGrid], alerts: p.zones.flatMap((z) => s.alerts[z]), surf: s.surf[p.surfZone], beach: p.beach ? makeBeach(s.beach[p.beach.id], p.beach.depth, s.fetched) : null } }; };

test('estimated surf agrees with the official forecast of the saved storm, and is never Good', () => {
  assert.ok(Math.abs(breakerHeight(11, 17) - 16.5) < 0.5);
  for (const date of ['2026-12-19', '2026-12-20']) {
    const [a, b] = dayBounds(date), est = surfEstimate(real.grid['MTR/76,106'], a, b);
    const top = Math.max(...real.surf.CAZ509.days.find((d) => d.date === date).surf.map((s) => s.hi));
    assert.ok(est > top * 0.65 && est < top * 1.5, `${date}: estimated ${est.toFixed(1)}, official up to ${top}`);
  }
  const r = assessShore({ ...ctx('calm', 'ocean-beach'), activity: act('crab-shore'), date: '2026-12-22' });
  assert.equal(r.factors.find((f) => f.key === 'surf').verdict, 'caution');
});

test('CDIP text, breaking height and the correction from recent hours', () => {
  const text = 'waveTime[3]\n100, 200, 300\n\nwaveHs[3]\n1.5, -99.99, 2\n\nwaveTp[3]\n12, 12, 14\n\nwaveDp[3]\n270, 270, 280\n';
  assert.deepEqual(parseBeach(text), [[100000, 1.5, 12, 270], [300000, 2, 14, 280]]);
  assert.throws(() => parseBeach('Error'), /CDIP/);
  assert.ok(Math.abs(surfHeight(3, 12, 500) - breakerHeight(3 / 0.3048, 12)) < 0.01, 'in deep water nothing to undo');
  const main = Array.from({ length: 60 }, (_, i) => [T0 - 72 * H + i * 3 * H, 2, 14, 270]), seen = (f) => main.filter((r) => r[0] <= T0).map(([t, h, p, d]) => [t, h * f, p, d]);
  assert.equal(makeBeach({ main, recent: seen(0.6) }, 10, T0).factor, 1, 'never lowers the forecast');
  const b = makeBeach({ main, recent: seen(1.25) }, 10, T0);
  assert.ok(Math.abs(b.factor - 1.25) < 1e-9 && b.steps.find((s) => s.t === T0).surf > b.steps.at(-1).surf);
  assert.equal(makeBeach({ main }, 10, T0 + 4 * 24 * H), null, 'an old run is not used');
  assert.equal(beachSurf(b, main.at(-1)[0], main.at(-1)[0] + 12 * H), null, 'must cover the whole trip');
});

test('saved storm: beach model and official surf forecast agree; the worse one decides', () => {
  for (const id of ['ocean-beach', 'muir', 'stinson']) {
    const c = ctx('real', id), [a] = dayBounds('2026-12-19'), m = beachSurf(c.fx.beach, a + 7 * H, a + 17 * H), o = officialSurf(c.fx.surf, '2026-12-19', c.place.beach.facing);
    assert.ok(m.mid > o.lo * 0.7 && m.mid < o.hi * 1.4, `${id}: ${m.mid.toFixed(1)} against ${o.lo}-${o.hi}`);
    assert.ok(waveInsights({ beach: c.fx.beach, seaGrid: c.fx.seaGrid, official: o, a: a + 7 * H, b: a + 17 * H }).length > 1);
  }
  const c = ctx('calm', 'ocean-beach'), rough = ctx('real', 'ocean-beach').fx.beach;
  assert.equal(assessShore({ ...c, fx: { ...c.fx, beach: rough }, activity: act('crab-shore'), date: '2026-12-19' }).factors[0].verdict, 'no');
});

test('hours already past do not count', () => {
  const c = ctx('calm', 'sea-bodega'), [a] = dayBounds('2026-12-19');
  assert.equal(assessBoat({ ...c, boat, date: '2026-12-19', now: a + 15.5 * H }).verdict, 'no');
  assert.equal(bestLow({ ...ctx('calm', 'bodega-inner'), date: '2026-12-22', limit: 0, daylight: 'legal', now: dayBounds('2026-12-22')[1] - H }), null);
});

test('stormy sample: no crabbing at Ocean Beach and no boat off Bodega', () => {
  assert.equal(assessShore({ ...ctx('real', 'ocean-beach'), activity: act('crab-shore'), date: '2026-12-19' }).verdict, 'no');
  assert.equal(assessBoat({ ...ctx('real', 'sea-bodega'), boat, date: '2026-12-19' }).verdict, 'no');
});

test('calm sample: the same trips are good', () => {
  assert.equal(assessShore({ ...ctx('calm', 'ocean-beach'), activity: act('crab-shore'), date: '2026-12-19' }).verdict, 'good');
  assert.equal(assessBoat({ ...ctx('calm', 'sea-bodega'), boat, date: '2026-12-19' }).verdict, 'good');
});

test('beyond the forecast, or with no weather, a good tide is "not known yet", never good', () => {
  const c = ctx('calm', 'bodega-inner'), a = act('horseneck');
  for (let d = 20; d < 120; d++) {
    const date = new Date(Date.UTC(2026, 11, 18 + d)).toISOString().slice(0, 10);
    assert.notEqual(assessShore({ ...c, activity: a, date }).verdict, 'good', date);
  }
  assert.notEqual(assessShore({ ...c, fx: null, activity: a, date: '2026-12-22' }).verdict, 'good');
  assert.notEqual(assessBoat({ ...ctx('calm', 'sea-bodega'), fx: null, boat, date: '2026-12-19' }).verdict, 'good');
});

test('clam windows stay inside legal daylight and on their own date', () => {
  const c = ctx('real', 'bodega-inner'); let n = 0;
  for (let d = 0; d < 365; d++) {
    const date = new Date(Date.UTC(2026, 11, 19 + d)).toISOString().slice(0, 10);
    const w = bestLow({ ...c, date, limit: 0, daylight: 'legal' });
    if (!w) continue;
    const [a, b] = dayBounds(date); n++;
    assert.ok(w.start >= w.light[0] && w.end <= w.light[1] && w.start >= a && w.end <= b && w.end > w.start, date);
  }
  assert.ok(n > 40 && n < 150, `${n} days`);
});

test('the Tomales mouth is never green, and worse on the outgoing tide', () => {
  const hilo = [[0, 5, 'H'], [6 * H, 0, 'L'], [12 * H, 5, 'H']], sea = (v) => ({ seas: [[0, 12 * H, v]] });
  assert.equal(mouthAt({ boat, t: 3 * H, hilo, seaGrid: sea(1) }).verdict, 'caution');
  assert.equal(mouthAt({ boat, t: 3 * H, hilo, seaGrid: sea(3) }).verdict, 'no');
  assert.equal(mouthAt({ boat, t: 9 * H, hilo, seaGrid: sea(3) }).verdict, 'caution');
  assert.equal(mouthAt({ boat, t: 9 * H, hilo, seaGrid: null }).verdict, 'unknown');
});

test('places and activities are complete', () => {
  for (const p of places) {
    assert.ok(real.hilo[p.tide] && real.level[p.gauge] && real.grid[p.grid], p.id);
    for (const a of p.activities) assert.ok(act(a), `${p.id}: ${a}`);
  }
});

test('the Kraken\'s tricks can be drawn at every moment, also just before the tap, and end', () => {
  for (const act of [eelAct, bottleAct]) {
    for (let s = -0.1; s < 10; s += 0.01) {
      const a = act(s, { left: -27, right: 367 }), drawn = a.fx([100, 40]);
      assert.ok([...a.reach, a.turn].every(Number.isFinite) && !/NaN|undefined/.test(drawn), `${act.name} at ${s.toFixed(2)}`);
    }
    assert.ok(act(9, { left: -27, right: 367 }).over);
  }
});

test('year average tide and the shape of the moon', () => {
  const H = 36e5, rows = Array.from({ length: 1500 }, (_, i) => [i * 6.2 * H, i % 2 ? 5 : 1, i % 2 ? 'H' : 'L']);
  assert.ok(Math.abs(yearMean(rows) - 3) < 1e-9);
  const full = Date.parse('2026-12-24T01:28:00Z'); // full moon
  assert.equal(moonAt(full).shape, 4); assert.ok(Math.abs(moonAt(full).cycle - 0.5) < 0.01);
  assert.equal(moonAt(full - 10 * 864e5).shape, 1); assert.equal(moonAt(full + 11 * 864e5).shape, 7);
});
