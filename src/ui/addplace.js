// Add a place: tap the map, check the suggested tide station, name it, choose trips.

import { inside, covered } from '../rules.js';

const LAW = 'https://www.law.cornell.edu/regulations/california/14-CCR-632';
const km = (a, b, c, d) => { const r = Math.PI / 180; return 6371 * Math.hypot((d - b) * r * Math.cos(((a + c) / 2) * r), (c - a) * r); };
const miles = (k) => `${(k / 1.609).toFixed(k < 16 ? 1 : 0)} mi`;

function leaflet() {
  if (window.L) return Promise.resolve();
  return new Promise((ok, no) => {
    const base = new URL('../../vendor/leaflet-1.9.4/', import.meta.url);
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${base}leaflet.css` }));
    document.head.append(Object.assign(document.createElement('script'), { src: `${base}leaflet.js`, onload: ok, onerror: () => no(new Error('map could not be loaded')) }));
  });
}

export async function addPlace(m, { D, esc, ICON, save }) {
  m.innerHTML = `<p>Tap the map where you want to go.</p><div id="map"></div><button class="btn" id="here">Use my location</button><p class="small mute" id="msg" role="status"></p><div id="more"></div>`;
  const msg = m.querySelector('#msg'), more = m.querySelector('#more');
  const [st, points, coast] = await Promise.all([D.stations(), D.beachPoints(), D.coast(), leaflet()]);
  if (!m.isConnected) return;
  const L = window.L, map = L.map(m.querySelector('#map')).setView([38.02, -122.8], 9);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenStreetMap' }).addTo(map);
  for (const p of D.builtIn) L.circleMarker([p.lat, p.lon], { radius: 5, color: '#1b64be', weight: 2, fillOpacity: 0.3 }).bindTooltip(p.name).addTo(map);
  let pin = null;

  async function choose(lat, lon) {
    if (pin) pin.setLatLng([lat, lon]); else pin = L.circleMarker([lat, lon], { radius: 9, color: '#dc3c3d', weight: 3 }).addTo(map);
    const near = (list, n) => list.map((s) => ({ id: s[0], name: s[1], km: km(lat, lon, s[2], s[3]) })).sort((a, b) => a.km - b.km).slice(0, n);
    const wave = points.map((b) => ({ id: b[0], depth: b[3], facing: b[4] < 235 ? 'SW' : 'W', km: km(lat, lon, b[1], b[2]) })).sort((a, b) => a.km - b.km)[0];
    const tide = near(st.tide, 4), gauge = near(st.gauge, 1)[0];
    const area = coast.areas.find((a) => inside(a.ring, lat, lon)), reserve = area && / SMR$/.test(area.name), far = !covered(D.rules, { lat, lon });
    const full = area && area.name.replace(/ SMR$/, ' State Marine Reserve').replace(/ SMCA$/, ' State Marine Conservation Area').replace(/ SMRMA$/, ' State Marine Recreational Management Area');
    const law = area && (reserve ? `Inside ${full}, where nothing may be taken.` : `Inside ${full}, which has its own rules on what may be taken.`);
    if (tide[0].km > 80) { msg.textContent = 'That is too far from any California tide station.'; more.innerHTML = ''; return; }
    msg.textContent = 'Looking up the forecast area…';
    let pt = null;
    try { pt = (await D.point(lat, lon)).properties; } catch { /* handled below */ }
    if (!m.isConnected || pin.getLatLng().lat !== lat) return;
    msg.textContent = pt && pt.gridId ? '' : 'The forecast area could not be found, so this place would show tides only. Try a point nearer the shore.';
    more.innerHTML = `${law ? `<p class="card warn" id="law"><b>${esc(law)}</b></p>` : ''}${far ? `<p class="card warn">The app’s rules were checked only for the coast ${esc(D.rules.coversText)}. Look up the rules for this place yourself.</p>` : ''}<label class="field"><span>Name</span><input type="text" id="name" maxlength="40" placeholder="Name this place"></label>
      <label class="field"><span>Kind</span><select id="kind"><option value="beach">Open beach or rocks (surf matters)</option><option value="harbor">Sheltered shore or harbor</option><option value="boat">On the water, by boat</option></select></label>
      <label class="field"><span>Tide station</span><select id="tide">${tide.map((t, i) => `<option value="${i}">${esc(t.name)}, ${miles(t.km)}</option>`).join('')}</select></label>
      <p class="small mute">Suggested by distance. Pick one on the same kind of water: a station inside a lagoon or bay is wrong for an open beach.${tide[0].km > 15 ? ' <b>The nearest one is far away, so times may be off.</b>' : ''} Measured water level from ${esc(gauge.name)}, ${miles(gauge.km)}.</p>
      <fieldset class="card" id="acts"><legend class="small mute">Trips here</legend></fieldset><button class="btn main" id="save" disabled>Save this place</button><p class="small mute">Saved only in this browser.</p>`;
    const kind = more.querySelector('#kind'), acts = more.querySelector('#acts'), name = more.querySelector('#name'), btn = more.querySelector('#save');
    const check = () => { btn.disabled = !name.value.trim() || !acts.querySelector(':checked'); };
    const fill = () => { const l = D.activities.filter((a) => !!a.boat === (kind.value === 'boat')); acts.innerHTML = `<legend class="small mute">Trips here</legend>${l.map((a) => `<label class="choice"><input type="checkbox" value="${a.id}" ${l.length === 1 ? 'checked' : ''}>${ICON[a.id]} ${esc(a.name)}</label>`).join('')}`; check(); };
    kind.onchange = fill; name.oninput = check; acts.onchange = check; fill();
    btn.onclick = () => {
      const t = tide[+more.querySelector('#tide').value], zone = pt && pt.forecastZone ? pt.forecastZone.split('/').pop() : null;
      const marin = lat > 37.82, picked = [...acts.querySelectorAll(':checked')].map((c) => c.value);
      save({
        ...(reserve ? { closed: Object.fromEntries(picked.filter((x) => x !== 'boat').map((x) => [x, { text: law, url: LAW, source: 'State regulations, section 632' }])) } : {}),
        id: `own-${Date.now().toString(36)}`, name: name.value.trim(), area: '', kind: kind.value, lat, lon, tide: t.id, tideName: t.name, gauge: gauge.id, gaugeName: gauge.name,
        grid: pt && pt.gridId ? `${pt.gridId}/${pt.gridX},${pt.gridY}` : 'none', zones: zone ? [zone] : [],
        seaGrid: kind.value === 'beach' ? (lat > 37.1 && lat <= 38.1 ? 'MTR/76,106' : lat > 38.1 && lat < 38.8 ? 'MTR/65,131' : undefined) : undefined,
        // not inside bays or the Golden Gate, where the points are missing
        beach: kind.value === 'beach' && wave.km < 1.5 ? { id: wave.id, depth: wave.depth, facing: wave.facing } : undefined,
        surfZone: kind.value === 'beach' && lat > 37.1 && lat < 38.8 ? (marin ? 'CAZ505' : 'CAZ509') : null, marineZone: zone && zone.startsWith('PZZ') ? zone : null,
        activities: picked, notes: [...(law ? [law] : []), 'A place you added. Check that the trip is allowed here: some areas are protected.'],
      });
    };
  }
  map.on('click', (e) => choose(+e.latlng.lat.toFixed(4), +e.latlng.lng.toFixed(4)));
  m.querySelector('#here').onclick = () => {
    if (!navigator.geolocation) { msg.textContent = 'This browser cannot give a location.'; return; }
    navigator.geolocation.getCurrentPosition((p) => { map.setView([p.coords.latitude, p.coords.longitude], 12); choose(+p.coords.latitude.toFixed(4), +p.coords.longitude.toFixed(4)); }, () => { msg.textContent = 'Location is not available. Tap the map instead.'; });
  };
  window.__pick = choose; // for the browser checks
}
