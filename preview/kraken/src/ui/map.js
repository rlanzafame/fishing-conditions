// The line map: land, water and dots, drawn from data/coast.json. No map tiles, so it appears at once and works offline.

import { S } from './kit.js';

const K = 1000, COS = Math.cos((38 * Math.PI) / 180);
let coast = null;

/**
 * Draw the map into `el`. items: [{ lat, lon, cls, name, on }]. onPick(items) gets every dot near the tap.
 * onTap(lat, lon), when given, gets any tap instead (to set your location). you: { lat, lon } or null.
 */
export async function lineMap(el, { items, onPick, onTap, you }) {
  coast ||= await S.D.coast();
  const [x0, y0, x1, y1] = coast.box, X = (lon) => (lon - x0) * COS * K, Y = (lat) => (y1 - lat) * K, W = X(x1), H = Y(y0);
  const path = (r) => `M${r.map((p) => `${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('L')}Z`;
  const base = `<path class="m-land" d="${coast.land.map((l) => path(l.ring)).join('')}"/><path class="m-area" d="${coast.areas.map((a) => path(a.ring)).join('')}"/>`;
  let vb = [0, 0, W, H], zoom = 1;
  el.innerHTML = `<div class="linemap"><svg role="group" aria-label="Map of the coast"></svg><div class="m-btns"><button class="btn" data-z="1.8" aria-label="Zoom in">+</button><button class="btn" data-z="0.5556" aria-label="Zoom out">−</button></div></div>
    <p class="legend"><span><i class="k-area"></i>protected area</span>${you ? '<span><i class="k-you"></i>you</span>' : ''}<span>Not for navigation</span></p>`;
  const svg = el.querySelector('svg');
  const draw = () => {
    const px = vb[2] / (svg.clientWidth || 360), r = 7 * px;
    svg.setAttribute('viewBox', vb.map((v) => v.toFixed(1)).join(' '));
    svg.style.touchAction = zoom > 1.01 ? 'none' : 'pan-y';
    const name = (i) => i.on || zoom > 2.5;
    svg.innerHTML = `<rect class="m-sea" width="${W}" height="${H}"/>${base}${[['Bodega', 38.333, -123.02], ['San Francisco', 37.76, -122.44], ['Half Moon Bay', 37.464, -122.42], ['Point Reyes', 38.06, -122.86]].map(([n, a, b]) => `<text class="m-town" x="${X(b)}" y="${Y(a)}" font-size="${12 * px}">${n}</text>`).join('')}
      ${you ? `<circle class="m-you" cx="${X(you.lon)}" cy="${Y(you.lat)}" r="${r}"/>` : ''}
      ${items.map((i, n) => `<g class="m-dot ${i.cls || ''} ${i.on ? 'on' : ''}" tabindex="0" role="button" aria-label="${i.name.replace(/"/g, '')}" data-n="${n}"><circle cx="${X(i.lon)}" cy="${Y(i.lat)}" r="${i.on ? r * 1.35 : r}" stroke-width="${2 * px}"/>${name(i) ? `<text x="${X(i.lon) - r * 1.8}" y="${Y(i.lat) + 4 * px}" font-size="${12.5 * px}" text-anchor="end" stroke-width="${3 * px}">${i.name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>` : ''}</g>`).join('')}`;
  };
  const setZoom = (f, cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2) => {
    const z = Math.max(1, Math.min(8, zoom * f)), k = zoom / z; zoom = z;
    vb = [cx - (cx - vb[0]) * k, cy - (cy - vb[1]) * k, W / z, H / z]; fit(); draw();
  };
  const fit = () => { vb[0] = Math.max(0, Math.min(W - vb[2], vb[0])); vb[1] = Math.max(0, Math.min(H - vb[3], vb[1])); };
  el.querySelectorAll('[data-z]').forEach((b) => { b.onclick = () => setZoom(+b.dataset.z); });
  const at = (e) => { const b = svg.getBoundingClientRect(); return [vb[0] + ((e.clientX - b.left) / b.width) * vb[2], vb[1] + ((e.clientY - b.top) / b.height) * vb[3], vb[2] / b.width]; };
  let down = null;
  svg.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, vb: [...vb], moved: false }; });
  svg.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) > 8) down.moved = true;
    if (down.moved && zoom > 1.01) { const px = vb[2] / svg.clientWidth; vb[0] = down.vb[0] - dx * px; vb[1] = down.vb[1] - dy * px; fit(); draw(); }
  });
  svg.addEventListener('pointercancel', () => { down = null; });
  svg.addEventListener('pointerup', (e) => {
    const d = down; down = null;
    if (!d || d.moved) return;
    const [x, y, px] = at(e);
    if (onTap) { onTap(+(y1 - y / K).toFixed(4), +(x / COS / K + x0).toFixed(4)); return; }
    const near = items.map((i) => [Math.hypot(X(i.lon) - x, Y(i.lat) - y) / px, i]).filter((r) => r[0] < 22).sort((a, b) => a[0] - b[0]).map((r) => r[1]);
    if (near.length) onPick(near);
  });
  svg.addEventListener('keydown', (e) => { const g = e.target.closest('[data-n]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick([items[+g.dataset.n]]); } });
  draw();
  return { redraw: (next) => { if (next.items) items = next.items; if ('you' in next) you = next.you; draw(); } };
}
