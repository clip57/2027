// D-131 („Horyzont”): tryb rutyny (`#/pielegnacja?v=fokus&p=rano|dzien|wieczor`) — jeden krok dużym pismem, na niebie kroki wszystkich pór, w czasie odczekania minuty.
// Zapis jak na liście (`care.done`); odliczanie po kroku rusza samo i trwa po wyjściu (signal.js).
import { add, h, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { btn, link, nb, roundBtn, roundLink } from '../ui/hz.js';
import { focusKeys } from '../ui/focus.js';
import { swipeRow } from '../ui/gestures.js';
import { countdown, sfx, startCountdown, unlockAudio } from '../ui/signal.js';
import { byPora, careModel, isDone, PORY, stepsFor } from '../core/calc/care.js';
import { dateText } from './dieta_hz_kit.js';
import { stepTimer } from './mealprep_hz.js';

let pos = null;   // bieżący krok { date, pora, id }
const ofSteps = n => `z ${n} ${plural(n, 'kroku', 'kroków', 'kroków')}`;

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx @param {string} date */
export function renderCareFocusHz(root, ctx, date) {
  document.documentElement.dataset.domain = 'care'; const { store, today, params } = ctx, model = careModel(store.state.careDefs || []), done = store.state.careDone || {}, P = PORY.find(x => x.id === params.get('p')) || PORY[0], exit = date === today ? '#/pielegnacja' : `#/pielegnacja?d=${date}`;
  const all = byPora(stepsFor(model, date).filter(s => !s.asNeeded)), l = all.find(p => p.id === P.id)?.steps || [], on = s => isDone(done, date, s.id), k = l.filter(on).length, box = h('div', { class: 'hz-scene is-focus is-cook', 'data-domain': 'care' }); add(root, box);
  const top = sub => h('header', { class: 'hz-fx-g' }, roundLink('x', 'Zakończ tryb rutyny', exit), h('p', {}, h('b', {}, `Rutyna, ${P.label.toLowerCase()}`), h('span', {}, sub)), h('span', {})), key = s => `care|${date}|${s.id}`, wait = s => `Odczekaj po: ${s.text}`;
  const last = (title, text) => { add(box, h('div', { class: 'hz-fx-e' }, h('h1', {}, title), h('p', {}, text), h('div', { class: 'hz-pa' }, link('Wróć do Pielęgnacji', exit, { cls: 'is-main' })))); focusKeys(box, { exit }); };
  if (!l.length) { add(box, top(dateText(date))); last('Bez kroków', 'O tej porze nie ma kroków w planie.'); return; }
  if (pos?.date !== date || pos.pora !== P.id || (pos.id && !l.some(s => s.id === pos.id))) pos = { date, pora: P.id, id: l.find(s => !on(s))?.id || null };
  const cur = pos.id && l.find(s => s.id === pos.id), light = (all.findIndex(p => p.id === P.id) + .5) / all.length, setF = x => box.style.setProperty('--f', (x ?? light).toFixed(4)); setF(null);
  const towers = h('div', { class: 'hz-sc is-top' }, h('div', { class: 'hz-fx-tw', role: 'img', 'aria-label': `Kroki: ${k} ${ofSteps(l.length)} wykonanych` }, all.map(p => h('span', { class: p.id === P.id ? 'is-now' : null }, p.steps.map(s => h('i', { class: s === cur ? 'is-now' : on(s) ? 'is-on' : null }))))));
  // Odczekanie po wykonanym kroku: odliczanie, które trwa, zastępuje rysunek kroków
  const waiting = l.filter(s => on(s) && s.wait > 0 && countdown(key(s)) && !countdown(key(s)).done).at(-1), tm = waiting ? stepTimer(key(waiting), waiting.wait, wait(waiting), ctx, setF) : null, note = tm && h('p', { class: 'hz-fx-w' }, icon('timer', { size: 20 }), h('span', {}, nb(wait(waiting))), tm.start);
  if (!cur) { add(box, top(`${dateText(date)}, ${k} ${ofSteps(l.length)}`), tm ? tm.box(towers) : towers, note); last(`${P.label}: gotowe`, `Wszystkie kroki wykonane, ${dateText(date)}.`); return; }
  const i = l.indexOf(cur), go = d => { const n = l[i + d]; if (n) { pos.id = n.id; ctx.rerender(); } }, prod = cur.product && model.product[cur.product], n = l[i + 1];
  const save = async v => { try { await store.record('care.done', { date, step: cur.id, done: v }); return true; } catch (e) { ctx.flash(e.message || String(e), 'err'); return false; } };
  const complete = async () => { sfx('check'); if (!(await save(true))) return; if (cur.wait > 0) { unlockAudio(); startCountdown(key(cur), cur.wait * 60, wait(cur), x => ctx.flash(`${x}, czas minął.`, 'info')); } const st = store.state.careDone, a = l.slice(i + 1).find(s => !isDone(st, date, s.id)) || l.find(s => !isDone(st, date, s.id)); pos.id = a?.id || null; if (!a) sfx('done'); ctx.rerender(); }, undo = async () => { if (await save(false)) ctx.rerender(); };
  const body = h('div', { class: 'hz-fx-u' }, h('div', { class: 'hz-fx-l' }, h('p', { class: 'hz-fx-n' }, roundBtn('chevron-left', 'Poprzedni krok', () => go(-1), '', { disabled: i === 0 || null }), h('span', {}, h('b', {}, `Krok ${i + 1} z ${l.length}`), on(cur) ? ', wykonany' : ''), roundBtn('chevron-right', 'Następny krok', () => go(1), '', { disabled: i === l.length - 1 || null })),
    h('h1', { id: 'hz-fx-h', class: cur.text.length > 90 ? 'is-long' : null }, nb(cur.text)), h('p', { class: 'hz-fx-c' }, nb([cur.group, prod?.name].filter(Boolean).join(', '))), cur.note && h('p', { class: 'hz-fx-c' }, nb(cur.note)), cur.warn && h('p', { class: 'hz-nota is-crit' }, icon('triangle-alert', { size: 20 }), h('span', {}, nb(cur.warn))),
    h('div', { class: 'hz-pa' }, on(cur) ? btn('Wykonany, cofnij', undo, { ic: 'undo-2' }) : btn('Krok wykonany', complete, { ic: 'check', cls: 'is-main' })), cur.wait > 0 && !on(cur) && h('p', { class: 'hz-fx-c' }, `Potem odliczanie ${cur.wait} min ruszy samo.`)),
  h('div', { class: 'hz-fx-r' }, h('ol', { class: 'hz-cook' }, l.map((s, j) => h('li', { class: s === cur ? 'is-now' : on(s) ? 'is-done' : null, 'aria-current': s === cur ? 'step' : null }, h('b', {}, on(s) ? icon('check', { size: 18 }) : String(j + 1)), h('span', {}, nb(s.text)))))));
  swipeRow(body, on(cur) ? { left: { label: 'Cofnij', ic: 'undo-2', tone: 'neutral', run: undo } } : { right: { label: 'Krok wykonany', ic: 'check', run: complete } });
  add(box, top(`${dateText(date)}, ${k} ${ofSteps(l.length)}`), tm ? tm.box(towers) : towers, note, body, n && h('footer', { class: 'hz-fx-f' }, h('p', {}, 'Następnie ', h('b', {}, nb(n.text))))); focusKeys(box, { exit, primary: on(cur) ? null : complete, nav: go });
}
