// Help.

import { S, frame, link, suggest } from './kit.js';

/** Help: a placeholder for the documentation. */
export async function docs(p) {
  const v = await fetch(new URL('../../package.json', import.meta.url)).then((r) => r.json()).then((x) => x.version).catch(() => null);
  if (p.turn !== S.turn) return;
  frame('Help', `<section class="card"><h2>Coming soon</h2><p>A full guide is not written yet. Until then:</p>
    <ul class="notes"><li><a href="${link('sheet', { act: 'crab-shore' })}">What makes a good crab day</a>, with every limit and its source</li><li><a href="#/prefs">Your own limits</a>: change or ignore them</li><li><a href="#/rules">Seasons and rules</a>, checked by Claude</li><li><a href="${new URL('../../about.html', import.meta.url).href}">About this project</a></li></ul></section>
    <section class="card"><h2>Before you go</h2><ul class="notes"><li>For planning only, not for navigation or safety decisions.</li><li>Nobody has checked the places on site for this app. Read the signs.</li><li>Look at the water first. If it looks bad, stay out.</li></ul></section>
    <p>${suggest('general', 'Help page', 'Ask a question or suggest a change')}</p>
    <p class="small mute center">${v ? `Version ${v} · ` : ''}<a class="mute" href="https://github.com/rlanzafame/fishing-conditions/blob/main/CHANGELOG.md" target="_blank" rel="noopener">What changed</a></p>`, { back: true, tab: 'home' });
}
