// The Kraken's two tricks. Tap the poke pole: it catches a monkeyface eel. Tap the bottle: it drinks it.
// Each trick is a function of the seconds since the tap (s) and the sides of the screen. It answers with how far
// the arm reaches, the angle of what it carries, the face, and a function that draws the loose parts (fx).

export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;
/** 0 before a, 1 after b, smooth in between. */
const ease = (a, b, s) => { const t = clamp((s - a) / (b - a)); return t * t * (3 - 2 * t); };
/** A fixed "random" number from 0 to 1 for drop or splinter i. */
const rnd = (i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
const f = (v) => v.toFixed(1);
const dot = (cls, x, y, r, o = 1) => `<circle class="${cls}" cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(0, r))}" opacity="${o.toFixed(2)}"/>`;

/** A monkeyface eel with its mouth at [x, y], hanging down when angle = 0. It wriggles. */
function eel(x, y, angle, s) {
  const n = 16, long = 50, left = [], right = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = 5.6 * (1 - u ** 2.2) + 0.8, X = 9 * u ** 0.8 * Math.sin(s * 12 - u * 6.5), Y = 4 + long * u;
    left.push(`${f(X - w)} ${f(Y)}`); right.push(`${f(X + w)} ${f(Y)}`);
  }
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)})"><path class="k-fin" d="M${left.join('L')}"/><path class="k-eel" d="M${[...left, ...right.reverse()].join('L')}Z"/>
    <ellipse class="k-eel" cx="0" cy="7.500" rx="7.500" ry="8"/><path class="k-stripe" d="M-4 9.500l-3 4M-2.500 10.500l-1 4.500M4 9.500l3 4M2.500 10.500l1 4.500"/>
    <circle class="k-white" cx="-3.200" cy="7.500" r="2.500"/><circle class="k-white" cx="3.200" cy="7.500" r="2.500"/><circle class="k-ink" cx="-3" cy="7" r="1.200"/><circle class="k-ink" cx="3" cy="7" r="1.200"/>
    <ellipse class="k-lips" cx="0" cy="1.200" rx="4.600" ry="2.400"/></g>`;
}

const HOOKED = 1.1, OFF = 5.4, GONE = 6.4, THROW = 6.7, HIT = 7.2, DRY = 8.8;
let last = [107, 36];                                    // where the hook was when the eel let go

export function eelAct(s, side) {
  const out = ease(0, 0.7, s) - ease(1.5, 2.3, s), bite = s > 0.85 && s < 1.5 ? Math.sin(s * 34) : 0, jerk = Math.exp(-Math.max(0, s - OFF) * 5) * (s > OFF ? 1 : 0);
  const fx = (hook) => {
    if (s >= HOOKED && s < OFF) { last = hook; return eel(hook[0], hook[1], 5 * Math.sin(s * 5), s); }
    if (s >= OFF && s < GONE) { const p = (s - OFF) / (GONE - OFF); return eel(mix(last[0], side.left - 70, p), last[1] - 150 * p * (1 - p) + 70 * p * p, -620 * p, s); }
    if (s >= THROW && s < HIT) {
      const at = (q) => [mix(side.left - 25, 166, q), 125 - 170 * q * (1 - q)], p = (s - THROW) / (HIT - THROW);
      return Array.from({ length: 12 }, (_, i) => { const [x, y] = at(clamp(p - i * 0.028)); return dot('k-water', x + (rnd(i) - 0.5) * i * 1.6, y + (rnd(i + 30) - 0.5) * i * 2.4, 13 - i * 0.95); }).join('');
    }
    if (s >= HIT && s < DRY) {
      const t = s - HIT, fade = 1 - ease(1, 1.6, t), run = 12 * ease(0.1, 1.3, t);
      // water over the head, running down, and drops flying off
      return `<path class="k-water" opacity="${(0.85 * fade).toFixed(2)}" d="M143 ${f(134 + run * 0.4)}C140 112 156 106 171 106C188 106 201 114 199 ${f(134 + run * 0.5)}q-3 ${f(6 + run)} -7 0q-4 -8 -9 0q-4 ${f(8 + run)} -8 0q-5 -8 -10 0q-4 ${f(5 + run)} -8 0q-5 -7 -14 0z"/>`
        + Array.from({ length: 20 }, (_, i) => { const a = Math.PI * (1.05 + 0.9 * rnd(i)), v = 55 + 75 * rnd(i + 9); return dot('k-water', 170 + Math.cos(a) * (24 + v * t), 124 + Math.sin(a) * (14 + v * t) + 170 * t * t, 1.5 + 3 * rnd(i + 5), fade); }).join('');
    }
    return '';
  };
  return {
    item: 'pole', over: s >= DRY, fx,
    reach: [(side.left - 32) * out - 10 * jerk, 12 * out + 3 * bite], turn: -100 * out - 16 * jerk, swing: 14 * bite,
    look: (hook) => (s < OFF ? hook : s < GONE ? [side.left, 60] : s < HIT ? [side.left, 100] : null),
    face: s >= HIT ? 'wet' : s > THROW - 0.1 || (s > 2.1 && s < 3) ? 'open' : 'grin', bob: s >= HIT ? 5 * Math.exp(-(s - HIT) * 6) : 0,
  };
}

const SMASH = 2.75, REFILL = 5.75, DONE = 6.9;

export function bottleAct(s, side) {
  // time, how far the arm reaches (right, down), angle of the bottle
  const wall = side.right - 290 - 30;
  const keys = [[0, 0, 0, 14], [0.6, -75, 70, -112], [2.2, -75, 68, -126], [2.48, -30, 30, -70], [SMASH, wall, -4, 70], [2.95, wall - 16, 4, 20], [3.5, 0, 0, 14], [5, 0, 0, 14], [5.6, -110, -38, 0], [5.9, -110, -38, 0], [DONE - 0.1, 0, 0, 14], [99, 0, 0, 14]];
  const k = keys.findIndex((q) => q[0] > s), [a, b] = [keys[k - 1], keys[k]], raw = (s - a[0]) / (b[0] - a[0]), t = b[0] === SMASH ? raw * raw : raw * raw * (3 - 2 * raw), [, x, y, turn] = a.map((v, i) => mix(v, b[i], t));
  const gulp = s > 0.65 && s < 2.2, burp = s > 3.75 && s < 4.65;
  const fx = () => {
    let out = '';
    if (s >= SMASH && s < SMASH + 1.5) {
      const t2 = s - SMASH;
      if (t2 < 0.12) out += `<path class="k-flash" d="M${f(side.right)} 40l-12 20l-22 -6l14 18l-18 12l22 2l-6 22l22 -14z"/>`;
      out += Array.from({ length: 30 }, (_, i) => {
        const v = 50 + 270 * rnd(i), up = 20 + 160 * rnd(i + 40), z = 2.5 + 5 * rnd(i + 80);
        return `<path class="${i % 5 ? 'k-shard' : 'k-shard lab'}" opacity="${(1 - ease(1.1, 1.5, t2)).toFixed(2)}" transform="translate(${f(side.right - 4 - v * t2)} ${f(72 - up * t2 + 210 * t2 * t2)}) rotate(${f(900 * t2 * (rnd(i + 7) - 0.5) + 360 * rnd(i))})" d="M${f(-z)} ${f(z * 0.6)}L${f(z * 0.2)} ${f(-z)}L${f(z)} ${f(z * 0.5)}Z"/>`;
      }).join('');
    }
    if (s > 3.8 && s < DONE) out += Array.from({ length: 11 }, (_, i) => { const q = (s - 3.85 - i * 0.075) / (1.4 + 0.7 * rnd(i)); return q <= 0 || q >= 1 ? '' : dot('k-bubble', 171 + 16 * (rnd(i + 3) - 0.5) + 9 * Math.sin(q * 7 + i) * q + 22 * (rnd(i + 20) - 0.5) * q, 162 - 135 * q, (3 + 6 * rnd(i + 11)) * Math.min(1, 0.4 + q), 1 - ease(0.8, 1, q)); }).join('');
    return out;
  };
  return {
    item: 'bottle', over: s >= DONE, fx, reach: [x, y], turn,
    full: s >= REFILL ? 1 : 1 - ease(0.7, 2.15, s), uncorked: s > 0.35 && s < REFILL, gone: s >= SMASH && s < REFILL, front: s > 0.3 && s < 2.4,behind: s > 4.9 && s < DONE - 0.15,
    look: () => (s < SMASH + 0.4 && s > 2.2 ? [side.right, 70] : s > 4.9 ? [190, 34] : s < 2.2 ? [215, 150] : null),
    face: (s > 0.4 && s < 2.25) || burp ? 'open' : 'grin', bob: gulp ? 2.2 * Math.sin(s * 17) : burp ? -4 * Math.sin((s - 3.75) / 0.9 * Math.PI) : 0, shake: burp ? 1.4 : 0,
  };
}
