// Your own limits: what can be changed, how a change is kept, and how it is put into an activity. No page code.
// Kept as { [activity id]: { [field key]: value, skip: ['waves', 'wind', 'dark'] } }, only what differs from the app:
//   'two' fields are [good up to, OK up to] (or 'from' when large is better), 'one' fields a single number.
// Boat limits can be changed but not ignored. Closures, seasons and other warnings are never up to preferences.

const two = (key, name, unit, app, max, step, o = {}) => ({ key, kind: 'two', name, unit, app, min: 0, max, step, ...o });

/** What can be changed for an activity. skip = may be ignored. wild = moved by the Careful and Less careful profiles. */
export function fields(a, boat) {
  if (a.boat) {
    const l = (k) => [boat[k].green, boat[k].yellow];
    return [two('wind', 'Wind', 'knots', l('wind'), 30, 1), two('gust', 'Gusts', 'knots', l('gust'), 35, 1), two('chop', 'Chop', 'ft', l('chop'), 5, 0.5, { hint: 'Waves made by local wind.' }), two('seas', 'Seas', 'ft', l('seas'), 12, 0.5, { hint: 'Height of the waves offshore.' }), two('vis', 'Visibility', 'nautical miles', l('vis'), 10, 0.5, { least: true })];
  }
  const own = { skip: true, wild: true }, out = [];
  if (a.tideMax != null) out.push({ key: 'tide', kind: 'one', name: 'Low tide', app: a.tideMax, min: -2, max: 2, step: 0.1 });
  if (a.windows) out.push({ key: 'window', kind: 'one', name: 'Time around high tide', app: a.windows.before, min: 30, max: 180, step: 15 });
  if (a.waves) out.push(two('waves', 'Waves', 'ft', [a.waves.good, a.waves.ok], 12, 0.5, { ...own, hint: 'Near the beach, before they break. Breaking surf is higher.' }));
  if (a.surf) out.push(two('waves', 'Surf', 'ft', [a.surf.green, a.surf.yellow], 15, 0.5, { ...own, hint: 'Height of breaking waves.' }));
  out.push(two('wind', 'Wind', 'knots', a.windKt ? [a.windKt.good, a.windKt.ok] : [a.wind.green, a.wind.yellow], 40, 1, own));
  if (a.windows) out.push({ key: 'dark', kind: 'switch', name: 'Trips in the dark', hint: 'Counted as OK at best, and listed after daylight.', skip: true });
  return out;
}

const num = (v) => typeof v === 'number' && Number.isFinite(v);
export const same = (f, v) => (f.kind === 'two' ? v[0] === f.app[0] && v[1] === f.app[1] : v === f.app);

/** Only known fields with usable numbers that differ from the app. */
export function clean(raw, activities, boat) {
  const out = {};
  for (const a of activities) {
    const mine = raw && raw[a.id]; if (!mine || typeof mine !== 'object') continue;
    const o = {}, skip = [];
    for (const f of fields(a, boat)) {
      let v = mine[f.key];
      if (f.kind === 'two' && Array.isArray(v) && num(v[0]) && num(v[1])) { v = [v[0], f.least ? Math.min(...v) : Math.max(...v)]; if (!same(f, v)) o[f.key] = v; }
      if (f.kind === 'one' && num(v) && !same(f, v)) o[f.key] = v;
      if (f.skip && Array.isArray(mine.skip) && mine.skip.includes(f.key)) skip.push(f.key);
    }
    if (skip.length) o.skip = skip;
    if (Object.keys(o).length) out[a.id] = o;
  }
  return out;
}

/** Limits saved by versions before 1.4: a low tide limit per activity, and the boat's. */
export function fromOld(limits, boatLimits) {
  const out = {};
  for (const [id, v] of Object.entries(limits || {})) out[id] = { tide: v };
  for (const [k, v] of Object.entries(boatLimits || {})) if (v) (out.boat ||= {})[k] = [v.green, v.yellow];
  return out;
}

/** The activity with your limits in it. `skip` lists what to ignore. */
export function tune(a, mine) {
  if (!mine || a.boat) return a;
  const o = { ...a, skip: mine.skip || [] };
  if (mine.tide != null) o.tideMax = mine.tide;
  if (mine.window != null) o.windows = { ...a.windows, before: mine.window, after: mine.window };
  if (mine.waves && a.waves) o.waves = { good: mine.waves[0], ok: mine.waves[1] };
  if (mine.waves && a.surf) o.surf = { green: mine.waves[0], yellow: mine.waves[1] };
  if (mine.wind && a.windKt) o.windKt = { good: mine.wind[0], ok: mine.wind[1], stop: mine.wind[1] + a.windKt.stop - a.windKt.ok };
  if (mine.wind && a.wind) o.wind = { green: mine.wind[0], yellow: mine.wind[1] };
  return o;
}
export function tuneBoat(boat, mine) {
  const o = structuredClone(boat);
  for (const [k, v] of Object.entries(mine || {})) if (Array.isArray(v) && o[k]) o[k] = { green: v[0], yellow: v[1] };
  return o;
}

// ---- profiles: they change every shore activity, never the boat ----

export const LEVELS = [['careful', 'Careful', 2 / 3], ['app', 'App limits', 1], ['less', 'Less careful', 4 / 3]];
export const SKIPS = [['waves', 'Don’t mind the surf'], ['dark', 'Don’t mind the dark'], ['wind', 'Don’t mind the wind']];
const shore = (activities) => activities.filter((a) => !a.boat);
const scaled = (f, k) => f.app.map((v) => Math.round((v * k) / f.step) * f.step);

/** Wave and wind limits of every shore activity at a level. Your tide limits and what you ignore stay. */
export function setLevel(p, level, activities, boat) {
  const k = LEVELS.find((l) => l[0] === level)[2], out = { ...p };
  for (const a of shore(activities)) { out[a.id] = { ...p[a.id] }; for (const f of fields(a, boat)) if (f.wild) out[a.id][f.key] = scaled(f, k); }
  return clean(out, activities, boat);
}
/** The level that the limits match now, or '' when they are your own. */
export function levelOf(p, activities, boat) {
  const fits = (k) => shore(activities).every((a) => fields(a, boat).filter((f) => f.wild).every((f) => { const v = (p[a.id] || {})[f.key] || f.app, s = scaled(f, k); return v[0] === s[0] && v[1] === s[1]; }));
  return (LEVELS.find((l) => fits(l[2])) || [''])[0];
}

const can = (a, key, boat) => fields(a, boat).some((f) => f.skip && f.key === key);
/** Ignore one thing, or not, for some activities (those where it means something). */
export function setSkip(p, key, on, list, activities, boat) {
  const out = { ...p };
  for (const a of list) { const s = ((p[a.id] || {}).skip || []).filter((k) => k !== key); out[a.id] = { ...p[a.id], skip: on && can(a, key, boat) ? [...s, key] : s }; }
  return clean(out, activities, boat);
}
/** Is it ignored in every shore activity? */
export const skipsAll = (p, key, activities, boat) => shore(activities).filter((a) => can(a, key, boat)).every((a) => ((p[a.id] || {}).skip || []).includes(key));

// ---- words ----

export const WORD = { waves: 'surf', wind: 'wind', dark: 'dark' };
const ft = (v) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)} ft`;
const hours = (m) => [m >= 60 && `${Math.floor(m / 60)} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ');
/** A value in words. */
export function say(f, v) {
  if (f.key === 'tide') return `water below ${ft(v)}`;
  if (f.key === 'window') return `${hours(v)} before and after`;
  return f.least ? `good from ${v[0]}, OK from ${v[1]} ${f.unit}` : `good up to ${v[0]}, OK up to ${v[1]} ${f.unit}`;
}
/** Everything that differs from the app, as plain lines, for sharing. */
export function describe(p, activities, boat) {
  return activities.flatMap((a) => {
    const mine = p[a.id]; if (!mine) return [];
    const l = fields(a, boat).flatMap((f) => [mine[f.key] != null && `- ${f.name}: ${say(f, mine[f.key])} (app: ${say(f, f.app)})`, (mine.skip || []).includes(f.key) && `- ${f.name}: ignored`].filter(Boolean));
    return [`${a.name}`, ...l, ''];
  }).join('\n').trim();
}

/** Is this official warning about something you ignore? It is then shown but does not count. Storms, floods and tsunamis always count. */
export const ignores = (event, skip = []) => !/extreme|storm|hurricane|tsunami|flood/i.test(event) && ((skip.includes('waves') && /surf|beach hazard|\brip\b/i.test(event)) || (skip.includes('wind') && /wind|gale/i.test(event)));
