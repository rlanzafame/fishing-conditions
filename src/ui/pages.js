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

/** Help: what the app is for, feedback and where to read more. */
export async function docs(p) {
  const v = await fetch(new URL('../../package.json', import.meta.url)).then((r) => r.json()).then((x) => x.version).catch(() => null);
  if (p.turn !== S.turn) return;
  const m = frame('Help', `<section class="card"><h2>What this app is for</h2>
      <p>This app makes it as easy as possible to work out <b>what</b>, <b>where</b> and <b>when</b> to fish on the California coast near San Francisco.</p>
      <p>The <a href="#/home">front page</a> is built around a fun-loving Kraken. Set each of the three there, or drag one to the Kraken to find its best options, based on the other two.</p>
      <p>For example, you want to fish for crab at Baker Beach. When should you go? <a href="${link('eval-when', { act: 'crab-shore', place: 'baker' })}">See the best days</a></p>
      <p>There is much more on the other pages, such as <a href="#/tides">tides</a>, <a href="#/sea">NOAA offshore weather, waves and surf</a>, and <a href="#/rules">fishing regulations</a>.</p></section>
    <section class="card"><h2>Feedback</h2><p>I hope you find the app useful. If you have feedback, don’t hesitate to get in touch.</p>
      <p>The easiest way is through the “Suggest a change” links in the app, or this one: ${suggest('general', 'Help page', 'Ask a question or suggest a change')}. They open a form on GitHub, called an issue. You need a GitHub account, and everyone can read what you write.</p>
      <p>No idea what that is? Get in touch with me directly, if you know how.</p></section>
    <section class="card"><h2>Good to know</h2>
    <ul class="notes"><li><a href="${link('sheet', { act: 'crab-shore' })}">What makes a good crab day</a>, with every limit and its source</li><li><a href="#/prefs">Your own limits</a>: change or ignore them</li><li><a href="#/rules">Seasons and rules</a>, checked by Claude</li><li><a href="${new URL('../../about.html', import.meta.url).href}">About this project</a></li></ul></section>
    <section class="card"><h2>Before you go</h2><ul class="notes"><li>For planning only, not for navigation or safety decisions.</li><li>Nobody has checked the places on site for this app. Read the signs.</li><li>Look at the water first. If it looks bad, stay out.</li></ul></section>
    <p class="small mute center">${v ? `Version ${v} · ` : ''}<a class="mute" href="https://github.com/rlanzafame/fishing-conditions/blob/main/CHANGELOG.md" target="_blank" rel="noopener">What changed</a></p><p class="toast plain" id="msg" role="status" hidden></p>`, { back: true, tab: 'home', actions: `<button class="hbtn" id="share" aria-label="Share the app">${IC.share}</button>` });
  document.getElementById('share').onclick = () => share(m.querySelector('#msg'));
}
