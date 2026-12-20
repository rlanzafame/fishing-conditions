// The Kraken in the middle of the home page: an original drawing whose arms are calculated, so they can
// move, hold What, Where and When, and follow the one being dragged. Positions are in a 340 x 248 box
// that is stretched over the wheel (see .wheel in app.css). Its two tricks are in kraken-acts.js.

import { eelAct, bottleAct, clamp } from './kraken-acts.js';

const W = 340, H = 248, R = 37, N = 34;

/** Points on a circle around [cx, cy], from angle a to angle b in degrees (0 = right, 90 = down). */
const arc = (cx, cy, r, a, b, n = 7) => Array.from({ length: n }, (_, i) => { const t = (a + (b - a) * i / (n - 1)) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });

// pts: the middle line of an arm. hold: the variable it holds; item: what it carries near the tip, at part `at`.
// The last `tail` points move along with what it holds. wide: thickness at the body. sway: how far it moves.
const ARMS = [
  { pts: [[150, 160], [124, 140], [100, 112], [84, 88], [72, 72], [61, 72], [60, 82], [68, 85]], tail: 5, wide: 5, sway: 3.5, item: 'pole', at: 0.62 },
  { pts: [[190, 160], [224, 138], [254, 112], [272, 88], [286, 74], [298, 75], [299, 86], [290, 88]], tail: 5, wide: 5, sway: 3.5, item: 'bottle', at: 0.62 },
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

/** The outline, suckers and grip point of one arm at time s (seconds). move: how far its end was pulled; strain: 0 to 1. */
export function armShape(arm, i, s, move = [0, 0], strain = 0) {
  const free = arm.pts.length - (arm.tail || 0);
  const pts = arm.pts.map(([x, y], k) => { const w = arm.tail ? Math.min(1, k / free) ** 1.5 : 0; return [x + move[0] * w, y + move[1] * w]; });
  const line = smooth(pts), left = [], right = [];
  let dots = '';
  const at = line.map((p, k) => {
    const u = k / N, a = line[Math.max(0, k - 1)], b = line[Math.min(N, k + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    // a wave runs along the arm: nothing at the body, little where it holds something; under strain it trembles
    const grip = arm.hold ? Math.max(0.18, 1 - Math.max(0, u - 0.3) * 3) : 1;
    const wave = Math.sin(Math.PI * Math.min(1, u * 1.1)) * grip * (arm.sway * Math.sin(s * 1.5 - u * 5 + i * 1.9) + strain * 1.6 * Math.sin(s * 45 + u * 20));
    return { p: [p[0] + n[0] * wave, p[1] + n[1] * wave], n, u };
  });
  at.forEach(({ p, n, u }, k) => {
    const w = (arm.wide * (1 - u) ** 0.75 + 1.3) * (1 - 0.35 * strain);
    left.push([p[0] + n[0] * w, p[1] + n[1] * w]); right.push([p[0] - n[0] * w, p[1] - n[1] * w]);
    if (k > 5 && k < N - 2 && k % 2) dots += `M${(p[0] + n[0] * w * 0.35).toFixed(1)} ${(p[1] + n[1] * w * 0.35).toFixed(1)}h.01`;
  });
  const grip = arm.item ? at[Math.round(arm.at * N)].p : null;
  return { d: `M${[...left, ...right.reverse()].map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`, dots, grip };
}

// The poke pole, for fishing between the rocks: a long cane, a short stiff wire, and as much fishing line with a hook.
// The line always hangs down, so it has its own angle. The wide see-through shapes are for fingers.
// The pole, its tip and the bottle are also used for the icon.
export const TIP = [39, -52.5];
const LINE = 11;
export const POLE = `<path class="k-tap" d="M-16 17L${TIP}"/><path class="k-cane" d="M-34 40L32 -44"/><path class="k-wire" d="M32 -44L${TIP}"/><g data-line><path class="k-string" d="M0 0V${LINE}"/><path class="k-hook" d="M0 ${LINE}v3.500a2.800 2.800 0 0 1 -5.600 0v-1.500l1.500 1.200"/></g>`;
export const BOTTLE ='<rect class="k-tap" x="-14" y="-32" width="28" height="56"/><path class="k-glass" d="M-3 -26h6v9c0 4 6 5 6 11v22q0 3 -3 3h-12q-3 0 -3 -3v-22c0 -6 6 -7 6 -11z"/><rect class="k-drink" data-drink x="-7.500" y="-11" width="15" height="28" rx="2"/><path class="k-label" d="M-9 -1h18v12h-18z"/><path class="k-x" d="M-5.500 2l3.500 6m0 -6l-3.500 6M2 2l3.500 6m0 -6l-3.500 6"/><path class="k-cork" data-cork d="M-2.600 -30h5.200v5h-5.200z"/>';

/** The head alone, around [170, 146]. Also used for the icon (scripts/make-icons.mjs). */
export const HEAD = `<path class="k-arm" d="M149 172C150 162 139 154 139 138C139 121 152 109 171 108C190 109 202 121 202 138C202 154 190 162 191 172Q181 179 170 176Q159 179 149 172Z"/>
  <path class="k-shine" d="M148 131c2-8 8-13 15-15"/>
  <g class="k-eyes"><circle class="k-white" cx="159" cy="145" r="9"/><circle class="k-white" cx="182" cy="146" r="7"/><g class="k-pupils"><circle cx="159" cy="145" r="3.800"/><circle cx="182" cy="146" r="2.800"/></g></g>
  <path class="k-brow" d="M148 133l17 4M192 133l-14 5"/>
  <g class="k-grin"><path class="k-mouth" d="M158 162q12 6 25 -2"/><path class="k-tooth" d="M164 163.800l2.500 5l3 -4.200z"/></g>`;
// other faces; which one shows is set with data-face (see app.css)
const FACES = `<g class="k-open"><ellipse cx="170" cy="164" rx="12" ry="9"/><path d="M161 158.500l3 5l3 -7zM172 156l3 7l3.500 -5z"/></g>
  <path class="k-squint" d="M152 140l12 5.500l-12 5M189 141l-11 5l11 4.500"/>
  <g class="k-grit"><path d="M155 159q15 -5 30 0v8q-15 4 -30 0z"/><path class="k-gaps" d="M155 163h30M162 157.500v11M170 156.500v12.500M178 157.500v11"/></g>
  <path class="k-sad k-mouth" d="M159 167q11 -8 23 0"/>
  <path class="k-sweat" d="M136 122q-5 7 0 9q5 -2 0 -9zM206 118q-5 7 0 9q5 -2 0 -9zM212 134q-4 6 0 7.500q4 -1.500 0 -7.500z"/>`;

export function kraken() {
  const part = (arm, i) => { const a = armShape(arm, i, 0); return `<g data-arm="${i}"><path class="k-arm" d="${a.d}"/><path class="k-dot" d="${a.dots}"/></g>`; };
  // the clip shape is everything except the What circle: for reaching behind it
  return `<svg class="kraken" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="k-behind"><path clip-rule="evenodd" d="M-900 -400H1300V700H-900ZM135 34a35 35 0 1 0 70 0a35 35 0 1 0 -70 0Z"/></clipPath></defs>
    <g data-item="pole">${POLE}</g><g data-clip><g data-item="bottle"><g transform="translate(0 -9) scale(1.15)">${BOTTLE}</g></g></g>${ARMS.map(part).join('')}
    <g class="k-head"><g transform="translate(170 178) scale(.92) translate(-170 -178)">${HEAD}${FACES}</g></g><g class="k-fx"></g></svg>`;
}

/** Brings the Kraken in `box` to life. The answer is a function: tell it what is dragged and how far (or null). */
export function wake(box) {
  const svg = box.querySelector('.kraken'), $ = (q) => svg.querySelector(q), still = matchMedia('(prefers-reduced-motion: reduce)');
  const arms = ARMS.map((_, i) => [...$(`[data-arm="${i}"]`).children]), pole = $('[data-item=pole]'), bottle = $('[data-item=bottle]');
  const line = $('[data-line]'), drink = $('[data-drink]'), cork = $('[data-cork]'), clips = [$('[data-clip]'), $('[data-arm="1"]')], fx = $('.k-fx');
  const head = $('.k-head'), eyes = $('.k-eyes'), pupils = $('.k-pupils');
  const FACE = { what: [170, 34], where: [56, 155], when: [284, 155] }, pull = { what: [0, 0], where: [0, 0], when: [0, 0] };
  let held = null, before = 0, queued = 0, act = null, front = false;

  function draw(s) {
    const size = box.getBoundingClientRect(), page = (box.closest('.first') || box).getBoundingClientRect(), sx = (size.width || W) / W;
    for (const k of Object.keys(pull)) {
      const to = held?.key === k ? [held.dx / sx, held.dy * H / (size.height || H)] : [0, 0];
      pull[k] = pull[k].map((v, c) => held?.key === k || still.matches ? to[c] : Math.abs(v) < 0.3 ? 0 : v * 0.8);
    }
    // where the sides of the screen are, in the drawing's own units
    const now = act ? act.run(s - act.from, { left: (page.left - size.left) / sx, right: (page.right - size.left) / sx }) : {};
    if (now.over) act = null;
    // how hard it has to hold on to what is being dragged away
    const aimAt = held && [FACE[held.key][0] + pull[held.key][0] - 170, FACE[held.key][1] + pull[held.key][1] - 155];
    const strain = aimAt ? clamp((Math.hypot(...aimAt) - 140) / 70) : 0;

    ARMS.forEach((arm, i) => {
      const reach = arm.hold ? pull[arm.hold] : (arm.item === now.item && now.reach) || [0, 0];
      const a = armShape(arm, i, s, reach, held && arm.hold === held.key ? strain : 0);
      arms[i][0].setAttribute('d', a.d); arms[i][1].setAttribute('d', a.dots);
      if (!arm.item) return;
      const mine = arm.item === now.item, sway = 5 * Math.sin(s * 1.1 + i * 2), turn = mine ? now.turn + sway * 0.4 : sway + (arm.item === 'bottle' ? 14 : 0);
      const g = arm.item === 'pole' ? pole : bottle; g.setAttribute('transform', `translate(${a.grip[0].toFixed(1)} ${a.grip[1].toFixed(1)}) rotate(${turn.toFixed(1)})`);
      if (arm.item === 'bottle' && mine) { const t = turn * Math.PI / 180; now.hook = [a.grip[0] + 42 * Math.sin(t), a.grip[1] - 42 * Math.cos(t)]; } // the mouth of the bottle
      if (arm.item === 'pole') {
        const swing = 9 * Math.sin(s * 2.1) + (mine ? now.swing : 0), t = turn * Math.PI / 180, w = swing * Math.PI / 180;
        line.setAttribute('transform', `translate(${TIP}) rotate(${(swing - turn).toFixed(1)})`);
        // the bend of the hook, on the page: the pole turns around the grip and the line hangs from its tip
        if (mine) now.hook = [a.grip[0] + TIP[0] * Math.cos(t) - TIP[1] * Math.sin(t) - (LINE + 5) * Math.sin(w), a.grip[1] + TIP[0] * Math.sin(t) + TIP[1] * Math.cos(t) + (LINE + 5) * Math.cos(w)];
      }
    });
    const b = now.item === 'bottle' ? now : { full: 1 };
    bottle.style.display = b.gone ? 'none' : ''; cork.style.display = b.uncorked ? 'none' : ''; drink.setAttribute('height', (28 * b.full).toFixed(1));
    clips.forEach((g) => (b.behind ? g.setAttribute('clip-path', 'url(#k-behind)') : g.removeAttribute('clip-path')));
    if (!!b.front !== front) { front = !!b.front; const [arm, rest] = [$('[data-arm="1"]'), front ? fx : $('[data-arm="0"]')]; svg.insertBefore(clips[0], rest); svg.insertBefore(arm, front ? fx : $('[data-arm="2"]')); }
    fx.innerHTML = now.fx ? now.fx(now.hook) : '';

    svg.dataset.face = box.classList.contains('hot') ? 'open' : strain > 0.12 ? 'strain' : now.face || 'grin';
    // the eyes follow what is dragged, or the trick; otherwise they look from one thing to the next
    const key = held?.key || ['where', 'what', 'when'][Math.floor(s / 2.4) % 3], to = (!held && now.look && now.look(now.hook)) || [FACE[key][0] + pull[key][0], FACE[key][1] + pull[key][1]];
    const aim = [to[0] - 170, to[1] - 146], far = Math.max(8, Math.hypot(...aim));
    pupils.setAttribute('transform', `translate(${(aim[0] / far * 3.6).toFixed(1)} ${(aim[1] / far * 3.6).toFixed(1)})`);
    const lean = strain ? aimAt.map((v) => v / Math.hypot(...aimAt) * 8 * strain) : [0, 0], shake = (strain * 1.3 + (now.shake || 0)) * Math.sin(s * 48);
    head.setAttribute('transform', `translate(${(lean[0] + shake).toFixed(2)} ${(lean[1] + (now.bob || 0) + 1.3 * Math.sin(s * 1.5)).toFixed(2)})`);
    eyes.setAttribute('transform', !still.matches && s % 4.3 < 0.13 ? 'translate(0 131) scale(1 .1)' : '');
  }
  function tick(ms) {
    queued = 0;
    if (!svg.isConnected) return;                       // the page was drawn again: this one is gone
    if (ms - before > (act || held ? 15 : 30)) { before = ms; draw(still.matches ? 0 : ms / 1000); }
    if (!still.matches) next();
  }
  const next = () => { queued ||= requestAnimationFrame(tick); };
  const start = (run) => () => { if (!act && !still.matches) act = { run, from: performance.now() / 1000 }; };
  pole.addEventListener('click', start(eelAct)); bottle.addEventListener('click', start(bottleAct));
  draw(still.matches ? 0 : performance.now() / 1000); next();
  return (key, dx = 0, dy = 0) => { held = key ? { key, dx, dy } : null; if (still.matches) draw(0); };
}
