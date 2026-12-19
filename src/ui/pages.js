// Small pages: preferences and help.

import { S, frame, link, trip, suggest } from './kit.js';
import { locationCard, wireLocation } from './home.js';

/** Preferences: what can be changed so far. Sliders for wind and waves come here next. */
export function prefs() {
  const t = trip.get(), draw = () => { const m = frame('Preferences', `${locationCard(t.where)}
    <section class="card"><h2>Limits</h2><p><a href="${link('lowtide')}">Low tide limit for clams and mussels</a></p><p><a href="${link('boat', { to: 'limits' })}">Limits for the boat</a></p><p class="small mute">Your own wind and wave limits for crab are planned for this page.</p></section>
    <p>${suggest('general', 'Preferences', 'Suggest a preference')}</p>`, { back: true, tab: 'home' }); wireLocation(m, draw); };
  draw();
}

/** Help: a placeholder for the documentation. */
export async function docs(p) {
  const v = await fetch(new URL('../../package.json', import.meta.url)).then((r) => r.json()).then((x) => x.version).catch(() => null);
  if (p.turn !== S.turn) return;
  frame('Help', `<section class="card"><h2>Coming soon</h2><p>A full guide is not written yet. Until then:</p>
    <ul class="notes"><li><a href="${link('sheet', { act: 'crab-shore' })}">What makes a good crab day</a>, with every limit and its source</li><li><a href="#/rules">Seasons and rules</a>, checked by hand</li><li><a href="${new URL('../../about.html', import.meta.url).href}">About this project</a></li></ul></section>
    <section class="card"><h2>Before you go</h2><ul class="notes"><li>For planning only, not for navigation or safety decisions.</li><li>Nobody has checked the places on site for this app. Read the signs.</li><li>Look at the water first. If it looks bad, stay out.</li></ul></section>
    <p>${suggest('general', 'Help page', 'Ask a question or suggest a change')}</p>
    <p class="small mute center">${v ? `Version ${v} · ` : ''}<a class="mute" href="https://github.com/rlanzafame/fishing-conditions/blob/main/CHANGELOG.md" target="_blank" rel="noopener">What changed</a></p>`, { back: true, tab: 'home' });
}
