// Help.

import { S, IC, dialog, frame, link, suggest } from './kit.js';

/** The address of the app itself, without the page or trip that is open. */
const APP = new URL('../../', import.meta.url).href;
/** Phones and tablets open their own share menu; computers copy the link. */
async function share(msg) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: 'Fishing Conditions', url: APP }); return; } catch (e) { if (e.name === 'AbortError') return; } // closed without sharing
  }
  try { await navigator.clipboard.writeText(APP); msg.textContent = 'Link copied. Paste it into a message.'; msg.hidden = false; } catch { dialog('Copy this link', `<p><a href="${APP}">${APP}</a></p>`); }
}

/** Help: a placeholder for the documentation. */
export async function docs(p) {
  const v = await fetch(new URL('../../package.json', import.meta.url)).then((r) => r.json()).then((x) => x.version).catch(() => null);
  if (p.turn !== S.turn) return;
  const m = frame('Help', `<section class="card"><h2>Coming soon</h2><p>A full guide is not written yet. Until then:</p>
    <ul class="notes"><li><a href="${link('sheet', { act: 'crab-shore' })}">What makes a good crab day</a>, with every limit and its source</li><li><a href="#/prefs">Your own limits</a>: change or ignore them</li><li><a href="#/rules">Seasons and rules</a>, checked by Claude</li><li><a href="${new URL('../../about.html', import.meta.url).href}">About this project</a></li></ul></section>
    <section class="card"><h2>Before you go</h2><ul class="notes"><li>For planning only, not for navigation or safety decisions.</li><li>Nobody has checked the places on site for this app. Read the signs.</li><li>Look at the water first. If it looks bad, stay out.</li></ul></section>
    <p>${suggest('general', 'Help page', 'Ask a question or suggest a change')}</p>
    <p class="small mute center">${v ? `Version ${v} · ` : ''}<a class="mute" href="https://github.com/rlanzafame/fishing-conditions/blob/main/CHANGELOG.md" target="_blank" rel="noopener">What changed</a></p><p class="toast plain" id="msg" role="status" hidden></p>`, { back: true, tab: 'home', actions: `<button class="hbtn" id="share" aria-label="Share the app">${IC.share}</button>` });
  document.getElementById('share').onclick = () => share(m.querySelector('#msg'));
}
