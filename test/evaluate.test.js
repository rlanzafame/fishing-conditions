import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, compare, seasonOn, warningsFor, reach, miles } from '../src/evaluate.js';
import { makeOffset } from '../src/tide.js';
import { makeBeach } from '../src/waves.js';
import { makeSample } from '../src/sample.js';
import { dayBounds } from '../src/verdict.js';
import { prepare } from '../src/rules.js';

const json = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const { places } = json('data/places.json'), { activities, boat } = json('data/activities.json'), { rules } = prepare(json('data/rules.json'), places), real = json('data/sample/real.json');
const place = (id) => places.find((p) => p.id === id), act = (id) => activities.find((a) => a.id === id), H = 36e5;
const crab = act('crab-shore');
const load = (kind, id) => { const s = makeSample(real, kind), p = place(id); return { hilo: s.hilo[p.tide], offset: makeOffset(s.level[p.gauge], s.fetched), errors: [], stale: false, fx: { grid: s.grid[p.grid], seaGrid: s.grid[p.seaGrid] || null, alerts: p.zones.flatMap((z) => s.alerts[z]), surf: s.surf[p.surfZone] || null, beach: p.beach ? makeBeach(s.beach[p.beach.id], p.beach.depth, s.fetched) : null } }; };
const ev = (kind, id, date, a = crab, extra = {}) => evaluate({ place: place(id), activity: a, date, data: { ...load(kind, id), ...extra }, boat, rules, now: real.fetched });

/** Data with fixed waves (ft, near the beach) and wind (kt). */
const fixed = (hs, wind, id = 'ocean-beach') => {
  const d = load('calm', id), [a, b] = dayBounds('2026-12-20');
  d.fx.beach = { factor: 1, steps: Array.from({ length: 30 }, (_, i) => ({ t: a - 12 * H + i * 3 * H, hs, surf: hs * 1.4, period: 10 })) };
  d.fx.grid = { ...d.fx.grid, wind: [[a - 24 * H, b + 24 * H, wind]] };
  return evaluate({ place: place(id), activity: crab, date: '2026-12-20', data: d, boat, rules, now: 0 });
};
const g = (r, k) => r.windows[0].factors.find((f) => f.key === k).grade;

test('crab limits: waves 3 and 5 ft, wind 8, 12 and 15 kt', () => {
  for (const [hs, want] of [[2.9, 'good'], [3, 'good'], [3.1, 'ok'], [5, 'ok'], [5.1, 'poor']]) assert.equal(g(fixed(hs, 14), 'waves'), want, `${hs} ft`);
  for (const [kt, want] of [[8, 'good'], [9, 'ok'], [12, 'ok'], [13, 'poor'], [20, 'poor']]) assert.equal(g(fixed(2, kt), 'wind'), want, `${kt} kt`);
  assert.equal(g(fixed(4, 5), 'wind'), 'ok', 'waves of 3 to 5 ft lower a light wind to OK');
  assert.match(fixed(2, 20).windows[0].factors.find((f) => f.key === 'wind').why, /not worth it/);
  assert.equal(fixed(6, 5).grade, 'poor');
});

test('crab windows: 1.5 hours either side of a high tide, daylight first', () => {
  const r = fixed(2, 5);
  for (const w of r.windows) { assert.equal(w.end - w.start, 3 * H); assert.equal(w.at - w.start, 1.5 * H); }
  let light = 0;
  for (let i = 1; i < 6; i++) {
    const { windows } = ev('calm', 'stinson', `2026-12-${18 + i}`);
    if (windows.some((w) => !w.dark)) { light++; assert.ok(!windows[0].dark, 'daylight comes first'); }
    for (const w of windows) { const lit = Math.min(w.end, w.sun.set) - Math.max(w.start, w.sun.rise); assert.equal(w.dark, lit < H); if (w.dark) assert.equal(w.factors[0].grade, 'ok'); }
  }
  assert.ok(light >= 3, `${light} days with daylight`);
});

test('a day with two high tides has a full answer for each; the day itself keeps the best', () => {
  let two = 0;
  for (const kind of ['calm', 'mixed', 'real']) for (let i = 1; i < 12; i++) {
    const r = ev(kind, 'stinson', `2026-12-${18 + i}`);
    if (r.windows.length < 2) { assert.deepEqual(r.options, []); continue; }
    two++;
    assert.equal(r.options.length, r.windows.length);
    assert.ok(r.options[0].windows[0].at < r.options[1].windows[0].at, 'in order of time');
    const best = r.options.filter((o) => !o.alt); assert.equal(best.length, 1);
    assert.equal(best[0].windows[0].at, r.windows[0].at); assert.equal(best[0].grade, r.grade);
    for (const o of r.options) if (o.windows[0].factors.some((f) => f.grade === 'poor')) assert.ok(['poor', 'no'].includes(o.grade));
  }
  assert.ok(two > 10, `${two} days`);
  // a warning counts for the tide it covers
  const d = load('calm', 'ocean-beach'), first = ev('calm', 'ocean-beach', '2026-12-21').options[0].windows[0];
  d.fx.alerts = [{ event: 'High Surf Warning', headline: 'x', start: first.start, end: first.end }];
  const o = evaluate({ place: place('ocean-beach'), activity: crab, date: '2026-12-21', data: d, boat, rules, now: real.fetched }).options;
  assert.equal(o[0].grade, 'no'); assert.notEqual(o[1].grade, 'no');
});

test('a serious warning or a closure beats good conditions', () => {
  const d = load('calm', 'ocean-beach'), [a, b] = dayBounds('2026-12-20');
  d.fx.alerts = [{ event: 'High Surf Advisory', headline: 'x', start: a, end: b }];
  const r = evaluate({ place: place('ocean-beach'), activity: crab, date: '2026-12-20', data: d, boat, rules, now: real.fetched });
  assert.equal(r.grade, 'no'); assert.equal(r.label, 'Danger');
  for (const date of ['2026-12-20', '2027-02-10']) assert.equal(ev('calm', 'drakes', date).label, 'Not allowed');
  assert.equal(ev('calm', 'ocean-beach', '2027-08-10').label, 'Not allowed', 'season closed');
  assert.equal(seasonOn(act('mussels'), '2027-06-01', rules).open, false);
  assert.equal(seasonOn(crab, '2026-12-20', rules).open, true);
});

test('certainty: official, early, then tide only, and never plain Good without the forecasts', () => {
  const near = ev('calm', 'stinson', '2026-12-20'), mid = ev('calm', 'stinson', '2026-12-23'), far = ev('calm', 'stinson', '2027-02-10');
  assert.equal(near.stage, 'official'); assert.equal(mid.stage, 'early'); assert.equal(far.stage, 'tide');
  assert.match(mid.label, /so far$/); assert.match(far.label, /tide/i);
  for (const p of places) for (const id of p.activities) for (let i = 9; i < 60; i += 3) {
    const date = new Date(Date.UTC(2026, 11, 18 + i)).toISOString().slice(0, 10), r = ev('calm', p.id, date, act(id));
    assert.ok(!['good', 'ok'].includes(r.grade), `${p.id} ${id} ${date}: ${r.grade}`);
  }
});

test('missing or old information is never Good', () => {
  const none = { hilo: null, offset: null, errors: [['Tides', 'x']], stale: false, fx: { grid: null, seaGrid: null, alerts: null, surf: null, beach: null } };
  for (const a of activities) { const p = places.find((x) => x.activities.includes(a.id)); assert.equal(evaluate({ place: p, activity: a, date: '2026-12-20', data: none, boat, rules, now: real.fetched }).grade, 'unknown', a.id); }
  const d = load('calm', 'stinson');
  assert.equal(evaluate({ place: place('stinson'), activity: crab, date: '2026-12-20', data: { ...d, fx: { ...d.fx, alerts: null } }, boat, rules, now: real.fetched }).grade, 'unknown', 'warnings could not be checked');
  const old = { ...d, stale: true, fx: { grid: null, seaGrid: null, alerts: d.fx.alerts, surf: null, beach: null } };
  assert.equal(evaluate({ place: place('stinson'), activity: crab, date: '2026-12-20', data: old, boat, rules, now: real.fetched }).grade, 'unknown');
});

test('the saved storm: no good crab day anywhere on the open coast on Saturday', () => {
  for (const p of places.filter((x) => x.activities.includes('crab-shore') && x.kind === 'beach')) assert.ok(['no', 'poor'].includes(ev('real', p.id, '2026-12-19').grade), p.id);
  assert.equal(ev('real', 'sea-bodega', '2026-12-19', act('boat')).grade, 'no');
});

test('sorting: most good things first; poor, then not allowed, at the bottom', () => {
  const list = ['drakes', 'ocean-beach', 'stinson', 'pillar-point-pier', 'salmon-creek'].map((id) => ev('mixed', id, '2026-12-22')).sort(compare);
  assert.equal(list.at(-1).place.id, 'drakes');
  for (let i = 1; i < list.length; i++) if (list[i - 1].grade === list[i].grade && list[i].grade !== 'no' && list[i - 1].windows[0].dark === list[i].windows[0].dark) assert.ok(list[i - 1].goods >= list[i].goods);
  const trip = (dark, goods) => ({ grade: 'ok', goods, oks: 0, date: '2026-12-22', windows: [{ dark, start: 0, end: 3 * H }] });
  assert.ok(compare(trip(false, 1), trip(true, 2)) < 0, 'daylight before dark');
});

test('warnings share one form and always have a source link', () => {
  const [a, b] = dayBounds('2026-12-19');
  for (const p of places) for (const w of warningsFor({ place: p, activity: act(p.activities[0]), date: '2026-12-19', a, b, data: load('real', p.id), rules })) assert.ok(w.name && w.text && /^https:/.test(w.url) && w.source, p.id);
});

test('forecast reach and distance', () => {
  const r = reach(load('real', 'ocean-beach'), place('ocean-beach'));
  assert.ok(r.official < r.weather && r.weather >= '2026-12-23' && r.waves >= '2026-12-23', JSON.stringify(r));
  assert.ok(Math.abs(miles({ lat: 37.7749, lon: -122.4194 }, { lat: 38.333, lon: -123.05 }) - 51.7) < 1);
});

test('every place and data sheet is complete', () => {
  for (const p of places) { assert.ok(p.county && p.notes && real.grid[p.grid] && real.hilo[p.tide], p.id); if (p.beach) assert.ok(real.beach[p.beach.id], p.id); }
  for (const a of activities) { assert.match(a.season, /^[01]{12}$/); assert.ok(a.sheet.summary && a.sheet.best.length && a.sheet.sources.length, a.id); }
});
