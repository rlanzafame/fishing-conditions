import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepare, applies, rulesFor, byArea, openTime, shutAt, covered, whereText, inside } from '../src/rules.js';
import { evaluate, seasonOn, warningsFor } from '../src/evaluate.js';
import { tune } from '../src/prefs.js';
import { makeOffset } from '../src/tide.js';
import { makeBeach } from '../src/waves.js';
import { makeSample } from '../src/sample.js';
import { dayBounds } from '../src/verdict.js';

const json = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const { places } = json('data/places.json'), { activities, boat } = json('data/activities.json'), R = prepare(json('data/rules.json'), places), real = json('data/sample/real.json');
const place = (id) => places.find((p) => p.id === id), crab = activities.find((a) => a.id === 'crab-shore'), H = 36e5;
const at = (lat, lon, more = {}) => ({ id: 'own-1', name: 'Mine', kind: 'beach', lat, lon, zones: [], notes: [], activities: ['crab-shore'], ...more });
const texts = (p, topic, date) => rulesFor(R.rules, { topics: [topic], place: p, date }).map((r) => r.text).join(' ');

test('every rule is complete, and every area used is known', () => {
  const ids = new Set(places.map((p) => p.id)), counties = new Set(places.map((p) => p.county));
  for (const r of R.rules) { assert.ok(r.topic && r.text && r.source && /^https:/.test(r.url) && ['ok', 'note', 'closed'].includes(r.level), r.text); if (r.from && r.to) assert.ok(r.from <= r.to, r.text); }
  for (const w of Object.values(R.areas)) { assert.ok(w.name); assert.ok(w.lat || w.bay || w.places || w.county, w.name); for (const id of w.places || []) assert.ok(ids.has(id), id); if (w.county) assert.ok(counties.has(w.county), w.county); }
  for (const c of counties) assert.ok(R.rules.some((r) => r.topic === 'shellfish' && r.where && r.where.county === c), `health status for ${c}`);
  assert.throws(() => applies({ area: 'zone3' }, places[0]), /prepare/);
});

test('the trap date is for fishing zones 1 to 5, and all places in the app are in zone 3', () => {
  for (const p of places) {
    assert.ok(applies({ where: R.areas.zone3 }, p) && covered(R, p), p.id);
    assert.match(texts(p, 'crab', '2026-12-20'), /No crab traps until January 2/); assert.doesNotMatch(texts(p, 'crab', '2026-12-20'), /traps allowed/);
    assert.match(texts(p, 'crab', '2027-01-02'), /traps allowed from January 2/); assert.doesNotMatch(texts(p, 'crab', '2027-01-02'), /No crab traps/);
  }
  const sanDiego = at(32.85, -117.27);
  assert.doesNotMatch(texts(sanDiego, 'crab', '2026-12-20'), /January 2/); assert.equal(covered(R, sanDiego), false);
  assert.match(whereText(R.areas.zones1to5), /Point Conception/);
});

test('county and single-place rules reach only their places; a place you added gets every county', () => {
  assert.match(texts(place('lawsons'), 'shellfish'), /May 21/); assert.doesNotMatch(texts(place('lawsons'), 'shellfish'), /June 11/);
  assert.match(texts(at(38.2, -122.97), 'shellfish'), /May 21.*/); assert.match(texts(at(38.2, -122.97), 'shellfish'), /June 11/);
  assert.match(texts(place('stinson'), 'place'), /Duxbury/); assert.equal(texts(place('ocean-beach'), 'place'), '');
  assert.doesNotMatch(texts(place('lawsons'), 'clams'), /Other limit/); assert.match(texts(at(36.81, -121.78), 'clams'), /12 gaper/);
});

test('Dungeness crab is never allowed in San Francisco Bay, and always outside it in season', () => {
  for (const [name, lat, lon] of [['Fort Point', 37.8105, -122.4765], ['Crissy Field', 37.806, -122.45], ['Berkeley', 37.86, -122.32], ['San Mateo bridge', 37.58, -122.25], ['San Pablo Bay', 38.06, -122.4]]) {
    const s = seasonOn(crab, '2026-12-20', R.rules, at(lat, lon)); assert.equal(s.open, false, name); assert.equal(s.rule.name, 'Not allowed here');
  }
  for (const p of places) assert.equal(seasonOn(crab, '2026-12-20', R.rules, p).open, true, p.id);
  assert.equal(seasonOn(crab, '2026-12-20', R.rules).open, true, 'without a place'); assert.equal(seasonOn(crab, '2027-08-01', R.rules).open, false);
});

test('protected areas: Drakes Beach is inside a reserve, the beaches open for crab are not', () => {
  const { areas } = json('data/coast.json'), at2 = (p) => areas.filter((a) => inside(a.ring, p.lat, p.lon)).map((a) => a.name);
  assert.deepEqual(at2(place('drakes')), ['Point Reyes SMR']);
  for (const p of places.filter((x) => !x.closed)) assert.deepEqual(at2(p), [], p.id);
});

test('groups: the parts of the coast that hold the app’s places first, far areas last', () => {
  const g = byArea(rulesFor(R.rules, { topics: ['crab'], since: '2026-12-19' }));
  assert.deepEqual(g.map((x) => x.where && x.where.id), ['south', 'zones1to5', 'zone3', null, 'bay']);
  assert.equal(byArea(rulesFor(R.rules, { topics: ['clams'] })).at(-1).where.away, true);
  assert.equal(g.reduce((n, x) => n + x.list.length, 0), rulesFor(R.rules, { topics: ['crab'], since: '2026-12-19' }).length);
});

test('posted hours: from the morning to an hour after sunset', () => {
  const p = place('stinson'), [a] = dayBounds('2026-12-20');
  assert.equal(openTime(place('salmon-creek'), '2026-12-20', a, a + H), null);
  assert.equal(shutAt(p, '2026-12-20', a + 2 * H, a + 5 * H), true, '02:00 to 05:00');
  assert.equal(shutAt(p, '2026-12-20', a + 4 * H, a + 7 * H), false, 'one open hour is enough');
  assert.equal(shutAt(p, '2026-12-20', a + 10 * H, a + 13 * H), false); assert.equal(shutAt(p, '2026-12-20', a + 20 * H, a + 23 * H), true);
  const o = openTime(p, '2026-12-20', a + 17 * H, a + 20 * H); assert.ok(Math.abs(o.closes - (a + 17.9 * H)) < 0.1 * H, 'sunset 16:54 plus 1 hour');
  assert.equal(shutAt(place('montara'), '2026-12-20', a + 2 * H, a + 5 * H), false, 'only a warning where the beach itself may stay open');
});

test('a beach that is closed at night is never good in the night, also when the dark is ignored; an open tide comes first', () => {
  const s = makeSample(real, 'calm'), load = (p) => ({ hilo: s.hilo[p.tide], offset: makeOffset(s.level[p.gauge], s.fetched), errors: [], stale: false, fx: { grid: s.grid[p.grid], seaGrid: s.grid[p.seaGrid] || null, alerts: [], surf: s.surf[p.surfZone] || null, beach: makeBeach(s.beach[p.beach.id], p.beach.depth, s.fetched) } });
  const dark = tune(crab, { skip: ['dark'] });
  let closed = 0, warned = 0;
  for (const id of ['stinson', 'muir', 'china', 'funston', 'montara', 'baker']) for (let i = 19; i < 31; i++) {
    const p = place(id), date = `2026-12-${i}`, r = evaluate({ place: p, activity: dark, date, data: load(p), boat, rules: R.rules, now: real.fetched });
    for (const o of r.options.length ? r.options : [r]) {
      const w = o.windows[0]; if (!w) continue;
      if (w.shut) { closed++; assert.equal(o.label, 'Not allowed'); assert.ok(p.hours.firm); assert.ok(o.warnings.some((x) => x.name === 'Closed at night' && x.serious)); }
      if (o.warnings.some((x) => x.name === 'Posted hours')) { warned++; assert.ok(!w.shut); }
    }
    if (r.windows.some((w) => !w.shut)) assert.ok(r.windows.length === 0 || !r.windows[0].shut, `${id} ${date}`);
  }
  assert.ok(closed > 5 && warned > 5, `${closed} closed, ${warned} warned`);
});

test('a danger beside a place is shown with its warnings', () => {
  const w = warningsFor({ place: place('sharp-park'), activity: crab, date: '2026-12-20', ...Object.fromEntries(['a', 'b'].map((k, i) => [k, dayBounds('2026-12-20')[i]])), data: {}, rules: R.rules });
  assert.ok(w.some((x) => x.name === 'Collapsed pier' && !x.serious));
});
