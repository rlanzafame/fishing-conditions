// Draws the app icon from the Kraken in src/ui/kraken.js: icons/icon.svg and the PNG files for phones.
// node scripts/make-icons.mjs <empty folder for the browser's temporary files>
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BOTTLE, HEAD, POLE, TIP, armShape } from '../src/ui/kraken.js';

const EDGE = process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', tmp = resolve(process.argv[2] || '.');
const arms = [
  [[150, 164], [132, 168], [124, 152], [128, 132], [120, 119], [108, 121], [106, 131], [114, 137], [122, 134]], [[190, 164], [205, 170], [214, 160], [221, 147], [233, 139], [242, 131], [238, 122], [228, 123]],
  [[155, 170], [142, 190], [124, 192], [117, 181], [125, 176]], [[185, 170], [198, 190], [216, 192], [223, 181], [215, 176]],
  [[163, 172], [160, 192], [150, 202], [143, 195], [149, 190]], [[177, 172], [180, 192], [190, 202], [197, 195], [191, 190]],
].map((pts, i) => armShape({ pts, wide: 7, sway: 0 }, i, 0));
const draw = (a) => `<path class="k-arm" d="${a.d}"/><path class="k-dot" d="${a.dots}"/>`;
/** The end of an arm from point k on, left open at the cut: drawn again over what the arm holds, so that it wraps around it. */
const end = (a, k) => { const p = a.d.slice(1, -1).split('L'); return { d: `M${p.slice(k, p.length - k).join('L')}`, dots: a.dots.split('M').slice(1).filter((_, j) => 7 + 2 * j > k).map((x) => `M${x}`).join('') }; };
const CSS ='.k-arm{fill:#7a5fc0;stroke:#2a1d52;stroke-width:2;stroke-linejoin:round}.k-dot{fill:none;stroke:#e0d4fa;stroke-width:2.6;stroke-linecap:round}.k-shine{fill:none;stroke:#e0d4fa;stroke-width:3;stroke-linecap:round;opacity:.6}.k-white{fill:#fff;stroke:#1d1633;stroke-width:1.4}.k-pupils{fill:#1d1633}.k-brow,.k-mouth{fill:none;stroke:#1d1633;stroke-width:3.4;stroke-linecap:round}.k-tooth{fill:#fff}.k-tap{display:none}'
  // what it holds: thicker lines than on the home page, to stay visible when small
  + '.k-cane,.k-wire,.k-string,.k-hook,.k-x{fill:none;stroke-linecap:round;stroke-linejoin:round}.k-cane{stroke:#a06a22;stroke-width:6}.k-wire{stroke:#1d1633;stroke-width:3}.k-string{stroke:#1d1633;stroke-width:2}.k-hook{stroke:#1d1633;stroke-width:2.6}.k-glass{fill:#8fc7a4;stroke:#1a4a2d;stroke-width:2}.k-drink{fill:#2f7a4d}.k-label{fill:#f3e7c8}.k-x{stroke:#4a3312;stroke-width:2}.k-cork{fill:#c79a5b;stroke:#7d5a27;stroke-width:1.2}';
// the pole is in the left arm, with the line hanging straight down from its tip, clear of the pole; the bottle is in the right arm
const TURN = -20, pole = `<g transform="translate(115 133) rotate(${TURN}) scale(.92)">${POLE.replace('<g data-line>', `<g transform="translate(${TIP}) rotate(${-TURN}) scale(-1.3 1.3)">`)}</g>`;
// an SVG file may not have attributes without a value
const bottle = `<g transform="translate(225 130) rotate(10) scale(1.25)">${BOTTLE.replace(/ data-(drink|cork)/g, '')}</g>`;
const svg = (round, size = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="90 65 160 160" ${size}><style>${CSS}</style><rect x="90" y="65" width="160" height="160" rx="${round}" fill="#bfe3ee"/>${arms.slice(0, 2).map(draw).join('')}${pole}${bottle}${draw(end(arms[0], 23))}${draw(end(arms[1], 25))}${arms.slice(2).map(draw).join('')}${HEAD}</svg>`;
mkdirSync('icons', { recursive: true });
writeFileSync('icons/icon.svg', svg(33) +'\n');
// phones round the corners themselves, so the PNG files are full squares
const sizes = [180, 192, 512], page = join(tmp, 'icons.html');
writeFileSync(page, `<body><script>for (const n of ${JSON.stringify(sizes)}) { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(i, 0, 0, n, n); document.body.insertAdjacentHTML('beforeend', '<p>' + n + '=' + c.toDataURL('image/png') + '</p>'); }; i.src = 'data:image/svg+xml,' + encodeURIComponent(${JSON.stringify(svg(0, 'width="512" height="512"'))}); }</script>`);
const out = execFileSync(EDGE, ['--headless=new', '--disable-gpu', `--user-data-dir=${join(tmp, 'icon-profile')}`, '--virtual-time-budget=4000', '--dump-dom', pathToFileURL(page).href], { encoding: 'utf8', maxBuffer: 5e7 });
for (const n of sizes) { const m = out.match(new RegExp(`<p>${n}=data:image/png;base64,([^<]+)`)); if (!m) throw Error(`no ${n} px picture`); writeFileSync(`icons/icon-${n}.png`, Buffer.from(m[1], 'base64')); }
console.log('icons written');
