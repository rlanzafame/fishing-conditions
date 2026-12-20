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
/** A drop of water, longer in the direction it flies (degrees). */
const blob = (x, y, r, long, dir, o = 1) => `<ellipse class="k-water" transform="translate(${f(x)} ${f(y)}) rotate(${f(dir)})" rx="${f(r * long)}" ry="${f(r)}" opacity="${o.toFixed(2)}"/>`;

/** One piece of the bottle, different for every i: splinters, uneven chunks, curved pieces, bits of label, crumbs. */
function shard(i) {
  const kind = i % 7, r = (k) => rnd(i * 11 + k), z = 3 + 4 * r(1);
  if (kind === 0) return `M${f(-z * 1.9)} ${f(-0.8 * r(2))}L${f(z * 0.4)} ${f(-1.2 - r(3))}L${f(z * 2)} ${f(0.6 * r(4))}L${f(z * 0.1)} ${f(0.9 + r(5))}Z`;                                  // splinter
  if (kind === 1 || kind === 5) return `M${f(-z)} ${f(z * 0.5)}Q0 ${f(-z * (0.5 + 0.6 * r(2)))} ${f(z * 1.1)} ${f(z * 0.3)}L${f(z * 0.7)} ${f(z * 1.1)}L${f(z * 0.2)} ${f(z * 0.6)}L${f(-z * 0.5)} ${f(z * 1.2)}Z`; // curved side
  if (kind === 6) return `M0 0m-1 0l1 -1.200l1.300 .8l-.4 1.400z`;                                                                                                       // crumb
  const n = 4 + Math.floor(4 * r(6));                                                                                                                                     // chunk with 4 to 7 uneven corners
  return `M${Array.from({ length: n }, (_, k) => { const a = (k + 0.7 * r(k + 10)) / n * 2 * Math.PI, d = z * (0.45 + 0.85 * r(k + 20)); return `${f(Math.cos(a) * d * 1.25)} ${f(Math.sin(a) * d)}`; }).join('L')}Z`;
}
const SHARDS = Array.from({ length: 42 }, (_, i) => [shard(i), i % 7 === 3 ? 'lab' : ['', 'pale', 'deep'][i % 3]]);
// the neck and the bottom stay recognizable
SHARDS.push(['M-3 -7h6v7l2 3l-3.500 -1l-2 3l-1.500 -4l-2 1z', ''], ['M-9 3c0 3 18 3 18 0l-1 -5l-4 3l-3 -5l-4 4l-3 -2z', 'deep']);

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

// The first frame after a tap can carry a time just before it, so s can start below 0.
export function eelAct(since, side) {
  const s = Math.max(0, since);
  const out = ease(0, 0.7, s) - ease(1.5, 2.3, s), bite = s > 0.85 && s < 1.5 ? Math.sin(s * 34) : 0, jerk = Math.exp(-Math.max(0, s - OFF) * 5) * (s > OFF ? 1 : 0);
  const fx = (hook) => {
    if (s >= HOOKED && s < OFF) { last = hook; return eel(hook[0], hook[1], 5 * Math.sin(s * 5), s); }
    if (s >= OFF && s < GONE) { const p = (s - OFF) / (GONE - OFF); return eel(mix(last[0], side.left - 70, p), last[1] - 150 * p * (1 - p) + 70 * p * p, -620 * p, s); }
    if (s >= THROW && s < HIT) {
      // many drops, each on its own path: some ahead, some behind, landing across the head and the arms beside it
      const p = (s - THROW) / (HIT - THROW);
      return Array.from({ length: 34 }, (_, i) => {
        const q = p * 1.25 - 0.25 * rnd(i + 60), x = mix(side.left - 25, 170 + 100 * (rnd(i) - 0.5), q), y = mix(95 + 60 * rnd(i + 15), 122 + 40 * rnd(i + 30), q) - (110 + 90 * rnd(i + 45)) * q * (1 - q);
        return q <= 0 ? '' : blob(x, y, 1.6 + 6 * rnd(i + 75) ** 2, 1.5, Math.atan2(40 * (2 * q - 1), 60) * 57);
      }).join('');
    }
    if (s >= HIT && s < DRY) {
      const t = s - HIT, fade = 1 - ease(1, 1.6, t), run = ease(0.1, 1.3, t);
      // separate trickles over the head and the arms beside it: [x, y, width, how far it runs]
      const wet = [[149, 122, 6, 16], [160, 112, 8, 26], [172, 109, 5, 12], [182, 113, 8, 22], [193, 124, 5, 18], [134, 152, 5, 14], [206, 150, 5, 15], [121, 138, 4, 10], [222, 136, 4, 11]];
      return wet.map(([x, y, w, long]) => { const l = 4 + long * run; return `<path class="k-water" opacity="${(0.9 * fade).toFixed(2)}" d="M${x - w} ${y}q${f(w * 0.3)} ${f(-w * 0.9)} ${w} ${f(-w * 0.8)}q${f(w * 0.9)} 0 ${w} ${f(w * 0.8)}q${f(-w * 0.2)} ${f(w * 0.6)} ${f(-w * 0.5)} ${f(w * 0.6)}V${f(y + l)}a${f(w * 0.45)} ${f(w * 0.45)} 0 0 1 ${f(-w * 0.9)} 0V${f(y + w * 0.6)}q${f(-w * 0.5)} 0 ${f(-w * 0.6)} ${f(-w * 0.6)}z"/>`; }).join('')
        // and drops thrown up and out, wide to both sides
        + Array.from({ length: 44 }, (_, i) => {
          const a = Math.PI * (1.04 + 0.92 * rnd(i)), v = 50 + 130 * rnd(i + 9), vx = Math.cos(a) * v * 1.35, vy = Math.sin(a) * v;
          return blob(170 + 76 * (rnd(i + 21) - 0.5) + vx * t, 128 + 14 * rnd(i + 33) + vy * t + 190 * t * t, 1 + 4 * rnd(i + 5) ** 2, 1.5, Math.atan2(vy + 380 * t, vx) * 57, fade);
        }).join('');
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

export function bottleAct(since, side) {
  const s = Math.max(0, since);
  // time, how far the arm reaches (right, down), angle of the bottle
  const wall = side.right - 290 - 30;
  const keys = [[0, 0, 0, 14], [0.6, -50, 46, -112], [2.2, -50, 42, -126], [2.48, -30, 30, -70], [SMASH, wall, -4, 70], [2.95, wall - 16, 4, 20], [3.5, 0, 0, 14], [5, 0, 0, 14], [5.6, -110, -38, 0], [5.9, -110, -38, 0], [DONE - 0.1, 0, 0, 14], [99, 0, 0, 14]];
  const k = keys.findIndex((q) => q[0] > s), [a, b] = [keys[k - 1], keys[k]], raw = (s - a[0]) / (b[0] - a[0]), t = b[0] === SMASH ? raw * raw : raw * raw * (3 - 2 * raw), [, x, y, turn] = a.map((v, i) => mix(v, b[i], t));
  const gulp = s > 0.65 && s < 2.2, burp = s > 3.75 && s < 4.65;
  const fx = (neck) => {
    let out = '';
    if (s > 0.62 && s < 2.3) {
      // the pour: from the neck in a bend into the mouth; it starts at the top and ends at the top
      const a = ease(2.15, 2.3, s), b = ease(0.62, 0.78, s), to = [172, 163], mid = [mix(neck[0], to[0], 0.75), neck[1] + 1 + Math.sin(s * 23)];
      const at = (q) => [0, 1].map((c) => (1 - q) ** 2 * neck[c] + 2 * q * (1 - q) * mid[c] + q * q * to[c]), n = 9, left = [], right = [];
      for (let i = 0; i <= n; i++) { const q = mix(a, b, i / n), [X, Y] = at(q), w = 2.3 + 0.9 * q + 0.6 * Math.sin(s * 30 - i * 1.7); left.push(`${f(X - w * 0.5)} ${f(Y - w)}`); right.push(`${f(X + w * 0.5)} ${f(Y + w)}`); }
      out += `<path class="k-booze" d="M${[...left, ...right.reverse()].join('L')}Z"/>`;
      // a messy drinker
      if (b === 1) out += Array.from({ length: 7 }, (_, i) => { const q = (s * 2.2 + rnd(i)) % 1; return dot('k-booze', 172 + 34 * (rnd(i + 50) - 0.5) * (0.4 + q), 166 - 16 * q * rnd(i + 70) + 34 * q * q, 1 + 1.3 * rnd(i + 90), 1 - q * q); }).join('');
    }
    if (s >= SMASH && s < SMASH + 1.5) {
      const t2 = s - SMASH;
      if (t2 < 0.12) out += `<path class="k-flash" d="M${f(side.right)} 40l-12 20l-22 -6l14 18l-18 12l22 2l-6 22l22 -14z"/>`;
      out += SHARDS.map(([d, look], i) => {
        const v = 50 + 270 * rnd(i), up = 20 + 160 * rnd(i + 40);
        return `<path class="k-shard ${look}" opacity="${(1 - ease(1.1, 1.5, t2)).toFixed(2)}" transform="translate(${f(side.right - 4 - v * t2)} ${f(72 - up * t2 + 210 * t2 * t2)}) rotate(${f(900 * t2 * (rnd(i + 7) - 0.5) + 360 * rnd(i))})" d="${d}"/>`;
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
