// Draws the app icon from the Kraken in src/ui/kraken.js: icons/icon.svg and the PNG files for phones.
// node scripts/make-icons.mjs <empty folder for the browser's temporary files>
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { HEAD, armShape } from '../src/ui/kraken.js';

const EDGE = process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', tmp = resolve(process.argv[2] || '.');
const arms = [
  [[150, 164], [132, 168], [122, 152], [126, 132], [120, 122], [113, 128], [117, 135]], [[190, 164], [208, 168], [218, 152], [214, 132], [220, 122], [227, 128], [223, 135]],
  [[155, 170], [142, 190], [124, 192], [117, 181], [125, 176]], [[185, 170], [198, 190], [216, 192], [223, 181], [215, 176]],
  [[163, 172], [160, 192], [150, 202], [143, 195], [149, 190]], [[177, 172], [180, 192], [190, 202], [197, 195], [191, 190]],
].map((pts, i) => armShape({ pts, wide: 7, sway: 0 }, i, 0));
const CSS = '.k-arm{fill:#7a5fc0;stroke:#2a1d52;stroke-width:2;stroke-linejoin:round}.k-dot{fill:none;stroke:#e0d4fa;stroke-width:2.6;stroke-linecap:round}.k-shine{fill:none;stroke:#e0d4fa;stroke-width:3;stroke-linecap:round;opacity:.6}.k-white{fill:#fff;stroke:#1d1633;stroke-width:1.4}.k-pupils{fill:#1d1633}.k-brow,.k-mouth{fill:none;stroke:#1d1633;stroke-width:3.4;stroke-linecap:round}.k-tooth{fill:#fff}.k-open{display:none}';
const svg = (round, size = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="103 88 134 134" ${size}><style>${CSS}</style><rect x="103" y="88" width="134" height="134" rx="${round}" fill="#bfe3ee"/>${arms.map((a) => `<path class="k-arm" d="${a.d}"/><path class="k-dot" d="${a.dots}"/>`).join('')}${HEAD}</svg>`;
mkdirSync('icons', { recursive: true });
writeFileSync('icons/icon.svg', svg(28) + '\n');
// phones round the corners themselves, so the PNG files are full squares
const sizes = [180, 192, 512], page = join(tmp, 'icons.html');
writeFileSync(page, `<body><script>for (const n of ${JSON.stringify(sizes)}) { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(i, 0, 0, n, n); document.body.insertAdjacentHTML('beforeend', '<p>' + n + '=' + c.toDataURL('image/png') + '</p>'); }; i.src = 'data:image/svg+xml,' + encodeURIComponent(${JSON.stringify(svg(0, 'width="512" height="512"'))}); }</script>`);
const out = execFileSync(EDGE, ['--headless=new', '--disable-gpu', `--user-data-dir=${join(tmp, 'icon-profile')}`, '--virtual-time-budget=4000', '--dump-dom', pathToFileURL(page).href], { encoding: 'utf8', maxBuffer: 5e7 });
for (const n of sizes) { const m = out.match(new RegExp(`<p>${n}=data:image/png;base64,([^<]+)`)); if (!m) throw Error(`no ${n} px picture`); writeFileSync(`icons/icon-${n}.png`, Buffer.from(m[1], 'base64')); }
console.log('icons written');
