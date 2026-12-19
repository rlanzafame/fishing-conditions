import test from 'node:test';
import assert from 'node:assert/strict';
import { prepare } from '../src/rules.js';
import { readFileSync } from 'node:fs';
import { evaluate, warningsFor } from '../src/evaluate.js';
import { clean, describe, fields, fromOld, ignores, levelOf, setLevel, setSkip, skipsAll, tune, tuneBoat } from '../src/prefs.js';
import { makeOffset } from '../src/tide.js';
import { makeSample } from '../src/sample.js';
import { dayBounds } from '../src/verdict.js';

const json = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const { places } = json('data/places.json'), { activities, boat } = json('data/activities.json'), { rules } = prepare(json('data/rules.json'), places), real = json('data/sample/real.json');
const place = (id) => places.find((p) => p.id === id), act = (id) => activities.find((a) => a.id === id), H = 36e5, DAY = '2026-12-20';
const crab = act('crab-shore'), mussels = act('mussels');

/** A calm day with fixed waves (before breaking) and wind, and other alerts if given. */
const data = (hs, wind, alert, id = 'ocean-beach') => {
  const s = makeSample(real, 'calm'), p = place(id), [a, b] = dayBounds(DAY);
  return { hilo: s.hilo[p.tide], offset: makeOffset(s.level[p.gauge], s.fetched), errors: [], stale: false, fx: {
    grid: { ...s.grid[p.grid], wind: wind == null ? [] : [[a - 24 * H, b + 24 * H, wind]] }, seaGrid: null, surf: s.surf[p.surfZone] || null,
    alerts: alert ? [{ event: alert, headline: 'Text.', start: a - H, end: b + H }] : [],
    beach: hs == null ? null : { factor: 1, steps: Array.from({ length: 30 }, (_, i) => ({ t: a - 12 * H + i * 3 * H, hs, surf: hs * 1.4, period: 10 })) } } };
};
const ev = (a, mine, d, date = DAY, id = 'ocean-beach') => evaluate({ place: place(id), activity: tune(a, mine), date, data: d, boat, rules, now: 0 });

test('without preferences nothing changes', () => {
  assert.deepEqual(clean(null, activities, boat), {}); assert.equal(tune(crab, undefined), crab); assert.deepEqual(tuneBoat(boat, undefined), boat);
  assert.equal(levelOf({}, activities, boat), 'app');
  for (const [k] of [['waves'], ['wind'], ['dark']]) assert.equal(skipsAll({}, k, activities, boat), false);
});

test('your own limits decide', () => {
  assert.equal(ev(crab, undefined, data(4, 5)).grade, 'ok'); assert.equal(ev(crab, { waves: [4, 6] }, data(4, 5)).windows[0].factors[1].grade, 'good');
  assert.equal(ev(crab, { waves: [1, 2] }, data(2.5, 5)).grade, 'poor'); assert.equal(ev(crab, { wind: [2, 4] }, data(2, 5)).grade, 'poor');
  const w = ev(crab, { window: 60 }, data(2, 5)).windows[0]; assert.equal(w.end - w.start, 2 * H);
  assert.equal(tune(mussels, { tide: -0.5 }).tideMax, -0.5); assert.deepEqual(tune(mussels, { waves: [2, 3] }).surf, { green: 2, yellow: 3 });
  assert.equal(crab.waves.good, 3, 'the app limits are not touched');
});

test('ignoring the surf: big waves and surf warnings do not count, and the label says so', () => {
  const skip = { skip: ['waves'] };
  assert.equal(ev(crab, undefined, data(9, 5)).grade, 'poor');
  const r = ev(crab, skip, data(9, 5)), f = r.windows[0].factors.find((x) => x.key === 'waves');
  assert.match(r.label, /surf ignored/); assert.ok(['good', 'ok'].includes(r.grade)); assert.equal(f.grade, 'skip'); assert.equal(f.value, '9.0 ft', 'the value stays visible');
  const a = ev(crab, skip, data(9, 5, 'High Surf Warning'));
  assert.notEqual(a.grade, 'no'); const w = a.warnings.find((x) => x.name === 'High Surf Warning'); assert.ok(w && !w.serious && /Not counted/.test(w.text));
  assert.equal(ev(crab, skip, data(9, 20)).grade, 'poor', 'wind still counts'); assert.equal(ev(crab, skip, data(2, 5, 'Tsunami Warning')).grade, 'no');
  assert.equal(ev(crab, { skip: ['wind'] }, data(2, 5, 'High Surf Warning')).grade, 'no');
  assert.equal(ev(crab, skip, data(4, 5)).windows[0].factors.find((x) => x.key === 'wind').grade, 'good', 'ignored waves do not lower the wind');
});

test('ignoring never hides closures, missing data or how far away a day is', () => {
  const all = { skip: ['waves', 'wind', 'dark'] };
  assert.equal(ev(crab, all, data(2, 5), DAY, 'drakes').label, 'Not allowed');
  assert.equal(ev(crab, { skip: ['waves'] }, data(2, null)).grade === 'good', false, 'wind is missing');
  assert.match(ev(crab, { skip: ['waves'] }, data(null, 5)).label, /surf ignored/, 'missing waves are ignored too');
  const far = ev(crab, all, data(2, 5), '2027-02-10'); assert.equal(far.grade, 'tide');
  const d = data(2, 5); d.fx.alerts = null; assert.equal(ev(crab, all, d).grade, 'unknown', 'warnings could not be checked');
  assert.ok(['good', 'ok'].includes(ev(crab, all, data(9, 30)).grade)); assert.match(ev(crab, all, data(9, 30)).label, /surf and wind ignored/);
});

test('ignoring the dark: night trips count the same, and still say so', () => {
  const list = ev(crab, { skip: ['dark'] }, data(2, 5)), night = list.options.find((o) => o.windows[0].dark) || (list.windows[0].dark && list);
  assert.ok(night, 'a night tide that day'); assert.equal(night.windows[0].factors[0].grade, 'good'); assert.match(night.label, /in the dark/);
  assert.deepEqual(clean({ horseneck: { skip: ['dark'] }, mussels: { skip: ['dark'] } }, activities, boat), {}, 'not for clams and mussels');
});

test('a harbor has no waves to ignore', () => {
  const r = ev(crab, { skip: ['waves'] }, data(null, 5, null, 'pillar-point-pier'), DAY, 'pillar-point-pier'); assert.ok(!/surf/.test(r.label), r.label);
});

test('which official warnings may be ignored', () => {
  for (const e of ['High Surf Advisory', 'High Surf Warning', 'Beach Hazards Statement', 'Rip Current Statement']) { assert.ok(ignores(e, ['waves']), e); assert.ok(!ignores(e, ['wind']), e); assert.ok(!ignores(e, []), e); }
  for (const e of ['Wind Advisory', 'High Wind Warning', 'Gale Warning']) { assert.ok(ignores(e, ['wind']), e); assert.ok(!ignores(e, ['waves']), e); }
  for (const e of ['Tsunami Warning', 'Coastal Flood Warning', 'Storm Warning', 'Extreme Wind Warning', 'Hurricane Force Wind Warning']) assert.ok(!ignores(e, ['waves', 'wind', 'dark']), e);
  const [a, b] = dayBounds(DAY); assert.ok(warningsFor({ place: place('ocean-beach'), activity: null, date: DAY, a, b, data: data(2, 5, 'High Surf Warning') })[0].serious, 'general warnings stay serious');
});

test('profiles change all shore activities and never the boat', () => {
  const start = clean({ boat: { wind: [8, 12] }, horseneck: { tide: -0.5 } }, activities, boat), c = setLevel(start, 'careful', activities, boat);
  assert.deepEqual(c['crab-shore'].waves, [2, 3.5]); assert.deepEqual(c['crab-shore'].wind, [5, 8]); assert.deepEqual(c.mussels.waves, [2.5, 4]);
  assert.deepEqual(c.boat, start.boat); assert.equal(c.horseneck.tide, -0.5, 'your tide limit stays'); assert.equal(levelOf(c, activities, boat), 'careful');
  const l = setLevel(c, 'less', activities, boat); assert.deepEqual(l['crab-shore'].waves, [4, 6.5]); assert.equal(levelOf(l, activities, boat), 'less');
  assert.deepEqual(setLevel(l, 'app', activities, boat), start);
  const s = setSkip(c, 'waves', true, activities, activities, boat);
  assert.ok(skipsAll(s, 'waves', activities, boat)); assert.equal(s.boat.skip, undefined); assert.equal(levelOf(s, activities, boat), 'careful');
  assert.deepEqual(setSkip(s, 'waves', false, activities, activities, boat), c);
  assert.equal(levelOf({ 'crab-shore': { waves: [1, 2] } }, activities, boat), '');
});

test('saved limits: old ones are kept, broken ones are dropped', () => {
  const old = clean(fromOld({ horseneck: -0.3, mussels: 0.5 }, { wind: { green: 8, yellow: 12 }, gust: { green: 15, yellow: 20 } }), activities, boat);
  assert.deepEqual(old, { horseneck: { tide: -0.3 }, boat: { wind: [8, 12] } }, 'values equal to the app are not marked as changed');
  assert.deepEqual(tuneBoat(boat, old.boat).wind, { green: 8, yellow: 12 });
  assert.deepEqual(clean({ 'crab-shore': { waves: ['x', 2], wind: [9, 4], window: null, skip: 'waves' }, boat: { skip: ['wind'], vis: [2, 5] }, nope: { tide: 1 } }, activities, boat), { 'crab-shore': { wind: [9, 9] }, boat: { vis: [2, 2] } });
});

test('every limit has a name, a range that holds the app value, and words', () => {
  for (const a of activities) for (const f of fields(a, boat)) { assert.ok(f.name, f.key); if (f.kind !== 'switch') for (const v of [f.app].flat()) assert.ok(v >= f.min && v <= f.max, `${a.id} ${f.key}`); }
  const t = describe({ 'crab-shore': { waves: [2, 4], skip: ['wind'] } }, activities, boat);
  assert.match(t, /Crab from the beach\n- Waves: good up to 2, OK up to 4 ft \(default: good up to 3, OK up to 5 ft\)\n- Wind: ignored/);
});
