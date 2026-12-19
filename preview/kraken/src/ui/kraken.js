// The Kraken in the middle of the home page: an original drawing whose arms are calculated, so they can
// move, hold What, Where and When, and follow the one being dragged. Positions are in a 340 x 248 box
// that is stretched over the wheel (see .wheel in app.css).

const W = 340, H = 248, R = 37, N = 34;

/** Points on a circle around [cx, cy], from angle a to angle b in degrees (0 = right, 90 = down). */
const arc = (cx, cy, r, a, b, n = 7) => Array.from({ length: n }, (_, i) => { const t = (a + (b - a) * i / (n - 1)) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });

// pts: the middle line of an arm. hold: the variable it holds; its last `tail` points move along with it.
// wide: thickness at the body. sway: how far it moves. item: what it carries near the tip.
const ARMS = [
  { pts: [[150, 160], [124, 140], [100, 112], [84, 88], [72, 72], [61, 72], [60, 82], [68, 85]], wide: 5, sway: 3.5, item: 'pole', at: 0.62 },
  { pts: [[190, 160], [224, 138], [254, 112], [272, 88], [286, 74], [298, 75], [299, 86], [290, 88]], wide: 5, sway: 3.5, item: 'bottle', at: 0.62 },
  { pts: [[186, 154], [212, 130], [233, 104], [232, 74], [218, 52], ...arc(170, 34, R, 5, -165)], hold: 'what', tail: 7, wide: 5, sway: 3 },
  { pts: [[152, 166], [134, 182], [114, 182], [100, 172], ...arc(56, 155, R, 8, -185)], hold: 'where', tail: 7, wide: 5.5, sway: 2.5 },
  { pts: [[188, 166], [206, 182], [226, 182], [240, 172], ...arc(284, 155, R, 172, 365)], hold: 'when', tail: 7, wide: 5.5, sway: 2.5 },
  { pts: [[157, 170], [150, 192], [136, 206], [122, 206], [118, 196], [126, 192]], wide: 5, sway: 3.5 },
  { pts: [[183, 170], [190, 192], [204, 206], [218, 206], [222, 196], [214, 192]], wide: 5, sway: 3.5 },
  { pts: [[170, 172], [168, 194], [174, 210], [186, 214], [190, 205], [183, 202]], wide: 5, sway: 4 },
];

/** A smooth line through pts (Catmull-Rom), as N + 1 points. */
function smooth(pts) {
  const out = [], last = pts.length - 1;
  for (let i = 0; i <= N; i++) {
    const u = i / N * last, k = Math.min(last - 1, Math.floor(u)), t = u - k;
    const p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(last, k + 2)];
    out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t)));
  }
  return out;
}

/** The outline, suckers and carried item of one arm at time s (seconds); move = how far its variable was dragged. */
export function armShape(arm, i, s, move = [0, 0]) {
  const free = arm.pts.length - (arm.tail || 0);
  const pts = arm.pts.map(([x, y], k) => { const w = arm.hold ? Math.min(1, k / free) ** 1.5 : 0; return [x + move[0] * w, y + move[1] * w]; });
  const line = smooth(pts), left = [], right = [];
  let dots = '', item = null;
  const at = line.map((p, k) => {
    const u = k / N, a = line[Math.max(0, k - 1)], b = line[Math.min(N, k + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    // a wave runs along the arm: nothing at the body, little where it holds something
    const grip = arm.hold ? Math.max(0.18, 1 - Math.max(0, u - 0.3) * 3) : 1;
    const wave = arm.sway * Math.sin(Math.PI * Math.min(1, u * 1.1)) * grip * Math.sin(s * 1.5 - u * 5 + i * 1.9);
    return { p: [p[0] + n[0] * wave, p[1] + n[1] * wave], n, u };
  });
  at.forEach(({ p, n, u }, k) => {
    const w = arm.wide * (1 - u) ** 0.75 + 1.3;
    left.push([p[0] + n[0] * w, p[1] + n[1] * w]); right.push([p[0] - n[0] * w, p[1] - n[1] * w]);
    if (k > 5 && k < N - 2 && k % 2) dots += `M${(p[0] + n[0] * w * 0.35).toFixed(1)} ${(p[1] + n[1] * w * 0.35).toFixed(1)}h.01`;
  });
  if (arm.item) { const { p } = at[Math.round(arm.at * N)]; item = { x: p[0], y: p[1], turn: 5 * Math.sin(s * 1.1 + i * 2) }; }
  return { d: `M${[...left, ...right.reverse()].map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`, dots, item };
}

const armPaths = (s, skip) => ARMS.map((arm, i) => { const a = armShape(arm, i, s); return `<path class="k-arm" d="${a.d}"/><path class="k-dot" d="${a.dots}"/>`; });
// the poke pole: a long cane with a short wire and a hook, for fishing between the rocks
const POLE = '<path class="k-cane" d="M-34 40L32 -44"/><path class="k-knot" d="M-21 23.500l3 2.400M-6 4.400l3 2.400M9 -14.700l3 2.400"/><path class="k-wire" d="M32 -44l7 -8.500c2 -3 5.500 -1 4 2c-1 2 -3.500 1.500 -4 0"/>';
const BOTTLE = '<path class="k-glass" d="M-3 -26h6v9c0 4 6 5 6 11v22q0 3 -3 3h-12q-3 0 -3 -3v-22c0 -6 6 -7 6 -11z"/><path class="k-label" d="M-9 -1h18v12h-18z"/><path class="k-x" d="M-5.500 2l3.500 6m0 -6l-3.500 6M2 2l3.500 6m0 -6l-3.500 6"/><path class="k-cork" d="M-2.600 -30h5.200v5h-5.200z"/>';

/** The head alone, around [170, 146]. Also used for the icon (scripts/make-icons.mjs). */
export const HEAD = `<path class="k-arm" d="M149 172C150 162 139 154 139 138C139 121 152 109 171 108C190 109 202 121 202 138C202 154 190 162 191 172Q181 179 170 176Q159 179 149 172Z"/>
  <path class="k-shine" d="M148 131c2-8 8-13 15-15"/>
  <g class="k-eyes"><circle class="k-white" cx="159" cy="145" r="9"/><circle class="k-white" cx="182" cy="146" r="7"/><g class="k-pupils"><circle cx="159" cy="145" r="3.800"/><circle cx="182" cy="146" r="2.800"/></g></g>
  <path class="k-brow" d="M148 133l17 4M192 133l-14 5"/>
  <path class="k-mouth" d="M158 162q12 6 25 -2"/><path class="k-tooth" d="M164 163.800l2.500 5l3 -4.200z"/>
  <g class="k-open"><ellipse cx="170" cy="164" rx="12" ry="9"/><path d="M161 158.500l3 5l3 -7zM172 156l3 7l3.500 -5z"/></g>`;

export function kraken() {
  const arms = armPaths(0), part = (i) => `<g data-arm="${i}">${arms[i]}</g>`;
  return `<svg class="kraken" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><g data-item="pole">${POLE}</g><g data-item="bottle"><g transform="translate(0 -9) scale(1.15)">${BOTTLE}</g></g>${ARMS.map((_, i) => part(i)).join('')}<g class="k-head"><g transform="translate(170 178) scale(.92) translate(-170 -178)">${HEAD}</g></g></svg>`;
}

/** Brings the Kraken in `box` to life. The answer is a function: tell it what is dragged and how far (or null). */
export function wake(box) {
  const svg = box.querySelector('.kraken'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const arms = [...svg.querySelectorAll('[data-arm]')].map((g) => [...g.children]), items = Object.fromEntries([...svg.querySelectorAll('[data-item]')].map((g) => [g.dataset.item, g]));
  const head = svg.querySelector('.k-head'), eyes = svg.querySelector('.k-eyes'), pupils = svg.querySelector('.k-pupils');
  const FACE = { what: [170, 34], where: [56, 155], when: [284, 155] }, pull = { what: [0, 0], where: [0, 0], when: [0, 0] };
  let held = null, before = 0, queued = 0;
  function draw(s) {
    const size = box.getBoundingClientRect();
    for (const k of Object.keys(pull)) {
      const to = held?.key === k ? [held.dx * W / (size.width || W), held.dy * H / (size.height || H)] : [0, 0];
      pull[k] = pull[k].map((v, c) => held?.key === k || still.matches ? to[c] : Math.abs(v) < 0.3 ? 0 : v * 0.8);
    }
    ARMS.forEach((arm, i) => {
      const a = armShape(arm, i, s, pull[arm.hold]); arms[i][0].setAttribute('d', a.d); arms[i][1].setAttribute('d', a.dots);
      if (a.item) items[arm.item].setAttribute('transform', `translate(${a.item.x.toFixed(1)} ${a.item.y.toFixed(1)}) rotate(${((arm.item === 'bottle' ? 14 : 0) + a.item.turn).toFixed(1)})`);
    });
    // the eyes follow what is dragged; otherwise they look from one thing to the next
    const key = held?.key || ['where', 'what', 'when'][Math.floor(s / 2.4) % 3], aim = [FACE[key][0] + pull[key][0] - 170, FACE[key][1] + pull[key][1] - 146], far = Math.max(8, Math.hypot(...aim));
    pupils.setAttribute('transform', `translate(${(aim[0] / far * 3.6).toFixed(1)} ${(aim[1] / far * 3.6).toFixed(1)})`);
    head.setAttribute('transform', `translate(0 ${(1.3 * Math.sin(s * 1.5)).toFixed(2)})`);
    eyes.setAttribute('transform', !still.matches && s % 4.3 < 0.13 ? 'translate(0 131) scale(1 .1)' : '');
  }
  function tick(ms) {
    queued = 0;
    if (!svg.isConnected) return;                       // the page was drawn again: this one is gone
    if (ms - before > 30) { before = ms; draw(still.matches ? 0 : ms / 1000); }
    if (!still.matches) next();
  }
  const next = () => { queued ||= requestAnimationFrame(tick); };
  draw(still.matches ? 0 : performance.now() / 1000); next();
  return (key, dx = 0, dy = 0) => { held = key ? { key, dx, dy } : null; if (still.matches) draw(0); };
}
