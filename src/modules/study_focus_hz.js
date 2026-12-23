// D-128 („Horyzont”, etap 3): tryb skupienia nauki — blok jest małym dniem. Każda minuta to wieża, światło idzie nad nimi od początku do końca bloku.
// Ten sam minutnik (`study|plan|nr`) i te same zapisy co w widoku dnia i w stylu „Poprzedni”; wybrany blok w adresie (`b=`), więc przeżywa odświeżenie.
import { h, add, clear } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { btn, link, more, nb, roundBtn, roundLink } from '../ui/hz.js';
import { focusKeys } from '../ui/focus.js';
import { swipeRow } from '../ui/gestures.js';
import { countdown, sfx, startCountdown, stopCountdown } from '../ui/signal.js';
import { dayShort, shortDate } from '../core/dates.js';
import { hhmmNow, toMin } from '../core/calc/now.js';
import { planDate } from './study_data.js';
import { model, sizeOf } from './dzis_hz_kit.js';
import { details, mainTask, modeText, reading } from './dzis_hz_read.js';
import { lengthOf } from './study_hz_kit.js';

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// Każda cyfra ma stałą szerokość, więc licznik nie drga
const digits = (el, t) => { if (el.childNodes.length !== t.length) { clear(el); add(el, [...t].map(c => h('i', { class: c === ':' ? 'is-sep' : null }, c))); } else [...t].forEach((c, i) => { if (el.childNodes[i].textContent !== c) el.childNodes[i].textContent = c; }); };
const paused = new Map();   // zatrzymany minutnik: klucz → pozostałe sekundy (pamięć okna, jak sam minutnik)

export function renderStudyFocusHz(root, ctx, P, { done, toggle }) {
  root.classList.add('is-hz'); document.documentElement.dataset.domain = P.id;
  const { today, params } = ctx, date = params.get('d') || planDate(P, params, today), l = (P.byDay[date] || []).slice().sort((a, b) => (a.godz < b.godz ? -1 : 1)), exit = `#/${P.id}?v=dzien${date === today ? '' : `&d=${date}`}`;
  const isDone = b => done().has(b.nr), hhmm = hhmmNow(), now = toMin(hhmm), own = date === today, runs = b => own && b.godz.slice(0, 5) <= hhmm && b.godz.slice(6, 11) > hhmm;
  const go = b => { const q = new URLSearchParams(params); if (b) q.set('b', b.id); else q.delete('b'); q.set('d', date); history.replaceState(history.state, '', `#/${P.id}?${q}`); ctx.rerender(); };
  const b = l.find(x => x.id === params.get('b')) || l.find(x => runs(x) && !isDone(x)) || l.find(x => !isDone(x));
  const head = (title, sub) => h('header', { class: 'hz-fx-g' }, roundLink('x', 'Zakończ tryb skupienia', exit), h('p', {}, h('b', {}, title), h('span', {}, sub)), h('span', { class: 'hz-fx-gr' }, roundLink('smartphone', 'Widok na stojak', `#/stojak?z=${P.id}`), roundLink('list-todo', `Dziennik błędów ${P.name}`, `#/${P.id}?v=log`)));
  const day = l.length > 0 && h('nav', { class: 'hz-fx-d', 'aria-label': 'Bloki dnia' }, l.map(x => h('button', { type: 'button', class: isDone(x) ? 'hz-fx-b is-on' : 'hz-fx-b', 'aria-current': x === b ? 'true' : null, 'aria-label': `Blok ${x.blok}, ${x.godz.slice(0, 5)}, ${x.temat}${isDone(x) ? ', wykonany' : ''}`, onclick: () => go(x) }, h('i', {}), h('b', {}, x.blok), h('small', {}, x.godz.slice(0, 5)))));
  const wrap = h('div', { class: 'hz-scene is-focus', 'data-domain': P.id }); add(root, wrap);
  if (!b) {
    const next = Object.keys(P.byDay).filter(d => d > date).sort()[0];
    add(wrap, head(`Nauka ${P.name}`, `${dayShort(date)} ${shortDate(date)}`), h('div', { class: 'hz-fx-e' }, h('h1', {}, l.length ? (own ? 'Dziś nie ma już bloków nauki' : 'Wszystkie bloki dnia wykonane') : own ? 'Dziś nie ma bloków nauki' : 'Dzień bez bloków nauki'),
      next && h('p', {}, `Następny dzień z blokami: ${dayShort(next)} ${shortDate(next)}.`), h('div', { class: 'hz-pa' }, link('Wróć do planu', exit, { cls: 'is-main' }))), day);
    focusKeys(wrap, { exit }); return;
  }
  const c = { ...model(ctx, date), P }, ok = isDone(b), live = runs(b), len = lengthOf(b), left = live ? toMin(b.godz.slice(6, 11)) - now : len, key = `study|${P.id}|${b.nr}`, i = l.indexOf(b), label = `Blok ${b.blok}: ${b.temat}`;
  const complete = async () => { sfx('check'); stopCountdown(key); paused.delete(key); await toggle(b.nr, true); const n = l.slice(i + 1).find(x => !isDone(x)) || l.find(x => !isDone(x)); if (!n) sfx('done'); ctx.flash(`Blok ${b.blok} wykonany.${n ? ` Następny: ${n.blok}.` : ''}`); go(n); };
  const undo = async () => { await toggle(b.nr, false); ctx.flash(`Blok ${b.blok} oznaczony jako niewykonany.`); go(b); };

  // Czas i wieże minut: przed startem widać miejsce w bloku według zegara, po starcie — minutnik
  const num = h('b', { 'aria-hidden': 'true' }), say = h('span', { class: 'sr-only' }), towers = h('div', { class: 'hz-mn', 'aria-hidden': 'true' }, Array.from({ length: len }, (_, k) => h('i', { style: { height: `${(16 + 84 * Math.sin(Math.PI * (k + .5) / len)).toFixed(1)}%` } }))), tb = btn('', () => press());
  let lit = -1, id = null;
  const paint = () => {
    const t = countdown(key), run = !!t && !t.done, hold = paused.get(key), sec = t?.done ? 0 : run ? t.left : hold ?? left * 60, k = ok ? len : Math.min(len, Math.floor(len - sec / 60));
    digits(num, mmss(sec)); const m = `Pozostało ${Math.ceil(sec / 60)} min`; if (say.textContent !== m) say.textContent = m;
    if (k !== lit) { lit = k; [...towers.children].forEach((e, j) => { e.className = j < k ? 'is-on' : j === k && (run || live || hold != null) ? 'is-now' : ''; }); wrap.style.setProperty('--f', ((Math.min(len - 1, Math.max(0, k)) + .5) / len).toFixed(4)); }
    const word = run ? 'Pauza' : hold != null ? 'Wznów' : t?.done ? 'Od nowa' : `Start ${left} min`; if (tb.textContent !== word) { clear(tb); add(tb, icon(run ? 'pause' : 'play', { size: 20 }), h('span', {}, word)); }
    if (!run && id) { clearInterval(id); id = null; }
  };
  const loop = () => { id ||= setInterval(() => { if (wrap.isConnected) paint(); else { clearInterval(id); id = null; } }, 1000); };
  function press() {
    const t = countdown(key);
    if (t && !t.done) { paused.set(key, t.left); stopCountdown(key); } else { startCountdown(key, paused.get(key) ?? left * 60, label, x => ctx.flash(`Minutnik: ${x} — czas minął.`, 'info')); paused.delete(key); loop(); }
    paint();
  }
  const task = mainTask(b), next = l.find(x => x.godz > b.godz && !isDone(x)), body = h('div', { class: 'hz-fx-u' },
    h('div', { class: 'hz-fx-l' }, h('h1', { id: 'hz-fx-h', class: b.temat.length > 56 ? 'is-long' : null }, nb(b.temat)), h('div', { class: 'hz-pa' }, ok ? btn('Wykonany, cofnij', undo, { ic: 'undo-2', cls: 'is-main' }) : btn('Blok wykonany', complete, { ic: 'check', cls: 'is-main' }), !ok && tb),
      h('p', { class: 'hz-fx-n' }, roundBtn('chevron-left', 'Poprzedni blok', () => go(l[i - 1]), '', { disabled: i === 0 || null }), h('span', {}, `Blok ${i + 1} z ${l.length}`), roundBtn('chevron-right', 'Następny blok', () => go(l[i + 1]), '', { disabled: i === l.length - 1 || null }))),
    h('div', { class: 'hz-fx-r' }, h('p', { class: 'hz-fx-i' }, h('span', {}, modeText(b)), sizeOf(b) && h('b', {}, sizeOf(b))), reading(c, b, true), task && h('div', { class: 'hz-task' }, h('h2', {}, 'Zadania'), h('p', {}, nb(task))), more('hz-fx-det', 'Wskazówka, kryterium, materiały', true, details(b, { task: false }))));
  swipeRow(body, ok ? { left: { label: 'Cofnij', ic: 'undo-2', tone: 'neutral', run: undo } } : { right: { label: 'Blok wykonany', ic: 'check', run: complete } });
  add(wrap, head(`${P.name}, blok ${b.blok}`, ok ? 'wykonany' : live ? 'w toku' : own && b.godz.slice(0, 5) > hhmm ? 'dziś, później' : own ? 'do zrobienia' : `${dayShort(date)} ${shortDate(date)}`), h('p', { class: 'hz-fx-t', role: 'timer' }, num, say), h('div', { class: 'hz-sc' }, towers),
    h('p', { class: 'hz-fx-o', 'aria-hidden': 'true' }, h('span', {}, b.godz.slice(0, 5)), h('span', {}, b.godz.slice(6, 11))), body, h('footer', { class: 'hz-fx-f' }, day, next && h('p', {}, 'Potem ', h('b', {}, nb(`${next.blok}: ${next.temat}`)))));
  paint(); if (countdown(key) && !countdown(key).done) loop();
  ctx.tick?.(() => { if (own && hhmmNow() !== hhmm && !(countdown(key) && !countdown(key).done)) ctx.soft(); });
  focusKeys(wrap, { exit, primary: ok ? null : complete, nav: d => { const x = l[i + d]; if (x) go(x); } });
}
