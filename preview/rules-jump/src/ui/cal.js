// Calendar parts: months that scroll without a break, and choosing a range by holding and swiping.

import { S, addDays, dLong, dMonth, dNum } from './kit.js';

const monthOf = (d) => d.slice(0, 7);

/**
 * Continuous months in a scrolling box. cell(date) -> { cls, html, label }. Months are added as you scroll.
 * Returns { mark(from, to) } to outline the chosen days.
 */
export function months(el, { cell, start = S.today, limit = 380 }) {
  const last = addDays(S.today, limit);
  let next = `${monthOf(S.today)}-01`, sel = [];
  el.innerHTML = `<div class="dowrow" aria-hidden="true">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => `<span>${x}</span>`).join('')}</div><div class="months" tabindex="0" aria-label="Calendar"></div>`;
  const box = el.querySelector('.months');
  const paint = () => box.querySelectorAll('[data-date]').forEach((b) => b.classList.toggle('insel', !!sel[0] && b.dataset.date >= sel[0] && b.dataset.date <= sel[1]));
  const add = () => {
    if (next > last) return false;
    const m = monthOf(next), lead = new Date(`${next}T12:00:00Z`).getUTCDay();
    let html = '', d = next;
    for (; monthOf(d) === m; d = addDays(d, 1)) {
      const off = d < S.today || d > last, c = off ? { cls: '', html: '' } : cell(d);
      html += `<button data-date="${d}" class="${c.cls || ''}" ${off ? 'disabled' : ''} aria-label="${dLong(d)}${c.label ? `, ${c.label}` : ''}" ${d === next ? `style="grid-column-start:${lead + 1}"` : ''}><span>${dNum(d)}</span>${c.html || ''}</button>`;
    }
    box.insertAdjacentHTML('beforeend', `<h3 class="month">${dMonth(next)}</h3><div class="cal" data-month="${m}">${html}</div>`);
    next = d;
    return true;
  };
  add(); add();
  while (monthOf(start) >= monthOf(next) && add());
  const to = box.querySelector(`[data-month="${monthOf(start)}"]`);
  if (to && monthOf(start) !== monthOf(S.today)) box.scrollTop = to.offsetTop - box.offsetTop - 34;
  else { const c = box.querySelector(`[data-date="${start}"]`); if (c) box.scrollTop = Math.max(0, c.offsetTop - 36); } // past weeks are out of sight, one swipe away
  box.onscroll = () => { if (box.scrollTop + box.clientHeight > box.scrollHeight - 300 && add()) paint(); };
  return { mark(from, to) { sel = from ? [from, to] : []; paint(); } };
}

/**
 * Days in `el` (elements with data-date): a tap calls onTap(date); holding a day and swiping over others calls
 * onRange(from, to) at the end, and onSwipe(from, to) on the way.
 */
export function wireRange(el, { onTap, onRange, onSwipe = () => {} }) {
  let s = null, skip = false;
  const dateAt = (e) => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-date]'); return b && el.contains(b) && !b.disabled ? b.dataset.date : null; };
  const order = (a, b) => (a < b ? [a, b] : [b, a]);
  const stop = () => { if (s) clearTimeout(s.timer); s = null; el.classList.remove('picking'); };
  el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-date]');
    if (!b || b.disabled) return;
    s = { x: e.clientX, y: e.clientY, from: b.dataset.date, to: b.dataset.date, on: false };
    s.timer = setTimeout(() => { if (!s) return; s.on = true; el.classList.add('picking'); if (navigator.vibrate) navigator.vibrate(15); onSwipe(s.from, s.from); }, 350);
  });
  el.addEventListener('pointermove', (e) => {
    if (!s) return;
    if (!s.on) { if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) stop(); return; }
    const d = dateAt(e);
    if (d && d !== s.to) { s.to = d; onSwipe(...order(s.from, d)); }
  });
  // once a day is held, the page must not scroll under the finger
  el.addEventListener('touchmove', (e) => { if (s && s.on) e.preventDefault(); }, { passive: false });
  el.addEventListener('pointerup', () => { const d = s; stop(); if (d && d.on) { skip = true; setTimeout(() => { skip = false; }, 60); onRange(...order(d.from, d.to)); } });
  el.addEventListener('pointercancel', stop);
  el.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-date]')) e.preventDefault(); });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-date]'); if (b && !b.disabled && !skip) onTap(b.dataset.date); });
}
