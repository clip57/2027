// D-129 („Horyzont”, etap 3): tryb skupienia treningu — wieża to ćwiczenie, piętro to seria; ciężar i powtórzenia największą cyfrą. Po serii ten sam rysunek pokazuje
// minuty przerwy. Zapisy, podpowiedzi, przerwa i sygnał jak w stylu „Poprzedni” (trening_focus.js): wartości szare zapisują się dopiero po „Seria wykonana” albo zmianie.
import { add, fmt, h, numberOf } from '../ui/dom.js';
import { btn, link, nb, numWidth, roundBtn, roundLink } from '../ui/hz.js';
import { cells, dials } from '../ui/gauges.js';
import { focusKeys } from '../ui/focus.js';
import { swipeRow } from '../ui/gestures.js';
import { sfx, timersChanged } from '../ui/signal.js';
import { restLeft, restNow, restSignal, setRest } from '../ui/live.js';
import { nextSet } from '../core/calc/training.js';
import { daySummary, lastResult, restDayText, sessionPlan, setSaver, spec, startRest, T } from './trening_data.js';
import { techniqueDialog } from './trening_parts.js';
import { BAD, dateText, isBody, isTimed, list, setsOn, setsText, setsWord, stepKg, strip } from './trening_hz_kit.js';

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let pos = null;     // { date, ex, set } — wybrana seria
let draft = null;   // { key, date, ex, set, kg?, reps? } — wartości z kroków ±, zapisywane po 900 ms bez dotknięcia
let timer = null;

export function renderTrainFocusHz(root, ctx) {
  root.classList.add('is-hz'); document.documentElement.dataset.domain = 'train';
  const { store, today } = ctx, date = ctx.params.get('d') || today, { r, plan: whole } = sessionPlan(date), plan = whole.filter(x => x.n > 0), exit = `#/trening${date === today ? '' : `?d=${date}`}`, log = () => store?.state?.train || {};
  const wrap = h('div', { class: 'hz-scene is-focus is-train', 'data-domain': 'train' }); add(root, wrap);
  const top = (title, sub, info) => h('header', { class: 'hz-fx-g' }, roundLink('x', 'Zakończ tryb skupienia', exit), h('p', {}, h('b', {}, title), h('span', {}, sub)), h('span', { class: 'hz-fx-gr' }, roundLink('smartphone', 'Widok na stojak', '#/stojak?z=trening'), info));
  if (!plan.length) { add(wrap, top('Trening', dateText(date)), h('div', { class: 'hz-fx-e' }, h('h1', {}, date === today ? 'Dziś bez ćwiczeń siłowych' : 'Dzień bez ćwiczeń siłowych'), h('p', {}, nb(restDayText(r, date))), h('div', { class: 'hz-pa' }, link('Wróć do treningu', exit, { cls: 'is-main' })))); focusKeys(wrap, { exit }); return; }
  let ok = true; const save = setSaver(store, date, { after: () => { ok = true; }, fail: e => { ok = false; ctx.flash(e.message || String(e), 'err'); } });
  const flush = () => { clearTimeout(timer); timer = null; const d = draft; draft = null; if (!d || d.date !== date) return null; const patch = {}; for (const f of ['kg', 'reps']) if (f in d) patch[f] = d[f]; return save(d.ex, d.set, patch); };
  if (draft && draft.date !== date) { clearTimeout(timer); draft = null; }
  const flat = plan.flatMap(x => setsOn(log(), date, x.e, x.n).map(v => ({ e: x.e, set: v.set, of: x.n, v }))), nx = nextSet(plan, log(), date), done = flat.filter(x => x.v.done).length;
  if (!pos || pos.date !== date || !flat.some(x => x.e.id === pos.ex && x.set === pos.set)) pos = nx ? { date, ex: nx.e.id, set: nx.set } : null;
  const cur = pos && flat.find(x => x.e.id === pos.ex && x.set === pos.set), go = i => { if (!flat[i]) return; flush(); pos = { date, ex: flat[i].e.id, set: flat[i].set }; ctx.rerender(); };
  const towers = () => h('div', { class: 'hz-fx-tw', role: 'img', 'aria-label': `Wykonane serie: ${done} z ${flat.length}` }, plan.map(x => h('span', { class: cur?.e === x.e ? 'is-now' : null }, flat.filter(y => y.e === x.e).map(y => h('i', { class: y === cur ? 'is-now' : y.v.done ? 'is-on' : null })))));
  const light = i => wrap.style.setProperty('--f', ((i + .5) / plan.length).toFixed(4));
  if (!cur) {
    const s = daySummary(store?.state, date); light(plan.length - 1);
    add(wrap, top(r.sessionName, `${flat.length} z ${flat.length} serii`), h('div', { class: 'hz-sc is-top' }, towers()), h('div', { class: 'hz-fx-e is-end' }, h('h1', {}, 'Wszystkie serie wykonane'), s && h('p', {}, nb(list(setsWord(s.sets), `${fmt(Math.round(s.volume))} kg objętości`, `${fmt(s.reps)} powt.`, s.minutes && `${s.minutes} min`))), h('div', { class: 'hz-pa' }, link('Zakończ', exit, { cls: 'is-main' }))));
    focusKeys(wrap, { exit }); return;
  }
  const { e, set, of, v } = cur, i = flat.indexOf(cur), key = `${date}|${e.id}|${set}`, q = spec(e), own = flat.filter(x => x.e === e).map(x => x.v), last = lastResult(log(), e.id, date), same = last?.sets.find(x => x.set === set) || last?.sets[last.sets.length - 1];
  const hint = f => own[set - 2]?.[f] ?? same?.[f] ?? null, val = f => (draft?.key === key && f in draft ? draft[f] : v[f] ?? null), shown = f => val(f) ?? hint(f), inputs = {}, goal = (String(q.reps).match(/\d+/g) || ['10']).map(Number);
  // Pola największą cyfrą: podpowiedź półcieniem, po zmianie albo zapisie pełnym światłem
  const field = (f, name, unit, step, first) => {
    const fit = () => { el.style.width = numWidth(el.value); }, set_ = x => { el.value = x == null ? '' : fmt(x, 2); fit(); };
    const el = inputs[f] = h('input', { class: `hz-num-in${val(f) == null && hint(f) != null ? ' is-hint' : ''}`, type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '–', 'aria-label': `${e.name}, seria ${set}: ${name}`, onfocus: x => x.target.select(), oninput: fit,
      onchange: () => { const x = numberOf(el); if (Number.isNaN(x) || x < 0) { set_(shown(f)); ctx.flash(BAD, 'err'); return; } if (draft?.key === key) delete draft[f]; el.classList.remove('is-hint'); save(e.id, set, { [f]: x == null ? null : f === 'reps' ? Math.round(x) : x }).then(() => ok && wrap.isConnected && ctx.rerender()); } });
    const move = d => { const x = shown(f); draft = draft?.key === key ? draft : { key, date, ex: e.id, set }; draft[f] = x == null ? first : Math.max(0, Math.round((x + d * step) * 100) / 100); set_(draft[f]); el.classList.remove('is-hint'); clearTimeout(timer); timer = setTimeout(flush, 900); };
    set_(shown(f)); return h('div', { class: 'hz-num' }, h('p', { class: 'hz-num-v' }, el, h('span', {}, unit)), roundBtn('minus', `${name}: mniej`, () => move(-1)), roundBtn('plus', `${name}: więcej`, () => move(1)));
  };
  const complete = async () => {
    const patch = /** @type {any} */ ({ done: true }); for (const f of ['kg', 'reps']) { const x = inputs[f] && numberOf(inputs[f]); if (x != null && Number.isFinite(x) && x !== v[f]) patch[f] = f === 'reps' ? Math.round(x) : x; }
    if (draft?.key === key) { clearTimeout(timer); timer = null; draft = null; }
    sfx('check'); await save(e.id, set, patch); if (!ok) return;
    const after = nextSet(plan, log(), date); if (date === today) startRest(e, set, of, date, after); else setRest(null);
    pos = after ? { date, ex: after.e.id, set: after.set } : null; if (!after) sfx('done'); ctx.rerender();
  };
  const undo = async () => { await save(e.id, set, { done: false }); if (!ok) return; if (restNow()?.key === key) setRest(null); ctx.rerender(); };
  const rir = h('div', { class: 'hz-fx-rir', role: 'group', 'aria-label': `RIR (plan ${q.rir})` }, h('span', {}, 'RIR'), [0, 1, 2, 3, 4].map(x => h('button', { type: 'button', 'aria-pressed': String(v.rir === x), 'aria-label': `RIR ${x}`, onclick: () => { flush(); save(e.id, set, { rir: v.rir === x ? null : x }).then(() => ok && ctx.rerender()); } }, x)));
  // „3 kg” wpisane w ćwiczeniu z masą ciała zostaje polem; bez ciężaru widać tylko powtórzenia i przycisk dodania ciężaru
  const kgField = () => field('kg', 'Ciężar', 'kg', stepKg(e), 20), free = isBody(e) && shown('kg') == null, extra = free && btn('Dodaj ciężar', () => { extra.replaceWith(kgField()); inputs.kg.focus(); }, { ic: 'plus', cls: 'is-quiet' });
  const n = flat[i + 1], tips = T.info[e.name]?.c?.slice(0, 5) || [], note = [q.prog, strip(e.note_html)].filter(x => x && x !== '—').join('. '), idx = plan.findIndex(x => x.e === e); light(idx);
  const body = h('div', { class: 'hz-fx-u' }, h('div', { class: 'hz-fx-l' }, h('h1', { id: 'hz-fx-h' }, nb(e.name)), h('p', { class: 'hz-fx-n' }, roundBtn('chevron-left', 'Poprzednia seria', () => go(i - 1), '', { disabled: i === 0 || null }), h('span', {}, h('b', {}, `Seria ${set} z ${of}`), `, ćwiczenie ${idx + 1} z ${plan.length}${v.done ? ', wykonana' : ''}`), roundBtn('chevron-right', 'Następna seria', () => go(i + 1), '', { disabled: i === flat.length - 1 || null })),
    h('div', { class: 'hz-nums' }, !free && kgField(), field('reps', isTimed(e) ? 'Czas' : 'Powtórzenia', isTimed(e) ? 's' : 'powt.', 1, goal[goal.length - 1]), extra), rir, last && h('p', { class: 'hz-num-o' }, `Ostatnio ${dateText(last.date)} `, h('b', {}, setsText(e, last.sets))),
    h('div', { class: 'hz-pa' }, v.done ? btn('Wykonana, cofnij', undo, { ic: 'undo-2' }) : btn('Seria wykonana', complete, { ic: 'check', cls: 'is-main', disabled: store ? null : true }))),
  h('div', { class: 'hz-fx-r' }, h('p', { class: 'hz-fx-i' }, h('span', {}, 'plan'), h('b', {}, `${of} × ${q.reps}${isTimed(e) ? '' : ' powt.'}`)), dials(q), note && h('p', {}, nb(`${note.replace(/\.$/, '')}.`)), tips.length > 0 && h('div', {}, h('h2', {}, 'Technika'), h('ul', { class: 'hz-tips' }, tips.map(x => h('li', {}, nb(x))))),
    h('ol', { class: 'hz-prog' }, plan.map(x => h('li', { class: x.e === e ? 'is-now' : null }, cells(x.n, flat.filter(y => y.e === x.e && y.v.done).length), h('span', {}, nb(x.e.name)), h('b', {}, `${x.n} × ${spec(x.e).reps}`))))));
  swipeRow(body, v.done ? { left: { label: 'Cofnij', ic: 'undo-2', tone: 'neutral', run: undo } } : { right: { label: 'Seria wykonana', ic: 'check', run: complete } });
  const pause = rest(date, wrap, () => { light(idx); return h('div', { class: 'hz-sc is-top' }, towers()); });
  add(wrap, top(r.sessionName, `${done} z ${flat.length} serii`, roundBtn('info', `Technika i mięśnie: ${e.name}`, () => techniqueDialog(e.name))), pause || h('div', { class: 'hz-sc is-top' }, towers()), body, n && h('footer', { class: 'hz-fx-f' }, h('p', {}, 'Potem ', h('b', {}, nb(`${n.e.name}, seria ${n.set} z ${n.of}`)))));
  focusKeys(wrap, { exit, primary: v.done ? null : complete, nav: d => go(i + d) });
}

// Przerwa: wieża na każde 5 sekund planu, czas na środku nieba; stan i sygnał wspólne z paskiem i pigułką (ui/live.js)
function rest(date, wrap, back) {
  const x0 = restNow(); if (!x0 || x0.date !== date) return null;
  const num = h('b', {}), say = h('span', {}), live = h('span', { class: 'sr-only', role: 'status', 'aria-live': 'polite' }), box = h('section', { class: 'hz-fx-p fx-rest', 'aria-label': 'Przerwa między seriami' }), chart = h('div', { class: 'hz-sc' });
  let told = false, size = 0;
  const end = () => { if (box.isConnected) box.replaceWith(back()); };
  const tick = () => {
    const x = restNow(); if (!x || x.date !== date) { end(); return false; }
    const left = restLeft(x), k = Math.max(6, Math.round(x.min / 5)), on = Math.min(k, Math.floor((x.min - left) / x.min * k));
    if (size !== k) { size = k; chart.replaceChildren(h('div', { class: 'hz-mn', 'aria-hidden': 'true' }, Array.from({ length: k }, (_, j) => h('i', { style: { height: `${(16 + 84 * Math.sin(Math.PI * (j + .5) / k)).toFixed(1)}%` } })))); }
    [...(chart.firstElementChild?.children || [])].forEach((e, j) => { const c = j < on ? 'is-on' : j === on ? 'is-now' : ''; if (e.className !== c) e.className = c; }); wrap.style.setProperty('--f', ((Math.min(k - 1, on) + .5) / k).toFixed(4));
    num.textContent = left > 0 ? mmss(Math.ceil(left)) : `+${mmss(-left)}`; const t = left > 0 ? `przerwy z ${x.label}` : 'możesz zaczynać'; if (say.textContent !== t) say.textContent = t; box.classList.toggle('is-ready', left <= 0);
    if (left <= 0 && !told) { told = true; live.textContent = `Przerwa zakończona. Następnie: ${x.next.e.name}, seria ${x.next.set}.`; restSignal(); }
    return true;
  };
  add(box, h('p', { class: 'hz-fx-pt', role: 'timer' }, num, say), chart, h('div', { class: 'hz-pa' }, btn('+30 s', () => { const x = restNow(); if (!x) return; x.min += 30; x.max += 30; x.signaled = false; told = false; timersChanged(); tick(); }, { 'aria-label': 'Wydłuż przerwę o 30 s' }), btn('Pomiń przerwę', () => { setRest(null); end(); }, { ic: 'skip-forward' })), live);
  tick(); const id = setInterval(() => { if (!box.isConnected || !tick()) clearInterval(id); }, 1000);
  return box;
}
