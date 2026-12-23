// D-129 („Horyzont”, etap 3): karta ćwiczenia — przyrządy, progresja, ostatni wynik, szacowany 1RM, wiersze serii i technika.
import { add, fmt, h } from '../ui/dom.js';
import { swap } from '../ui/patch.js';
import { icon } from '../ui/icons.js';
import { btn, nb, svg, tile } from '../ui/hz.js';
import { dials, setsGauge } from '../ui/gauges.js';
import { MUSCLE_PL } from '../ui/bodymap.js';
import { exerciseProgress, M, repsHistory, spec, T } from './trening_data.js';
import { techniqueBody } from './trening_parts.js';
import { dateText, isBody, isTimed, mute, setsText, strip } from './trening_hz_kit.js';

/** Rozwijana część budowana dopiero po otwarciu (ruch, mapa i wideo dziewięciu ćwiczeń to setki elementów). */
export function lazyMore(id, title, build, open = false) {
  const box = h('div', { class: 'hz-more-b' }), el = h('details', { class: 'hz-more', id, open: open || null }, h('summary', {}, h('span', {}, title), icon('chevron-down', { size: 20 })), box);
  const fill = () => { if (el.open && !box.firstChild) add(box, build()); }; el.addEventListener('toggle', fill); fill();
  return el;
}

// Mała krzywa kolejnych sesji (szacowany 1RM albo najlepsza seria)
function curve(l, W = 150, H = 44) {
  if (l.length < 2) return null;
  const a = Math.min(...l), b = Math.max(...l), X = i => 3 + i / (l.length - 1) * (W - 12), Y = v => H - 6 - (b === a ? .5 : (v - a) / (b - a)) * (H - 12), p = l.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' L'), z = l.length - 1;
  return svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'hz-tnd', 'aria-hidden': 'true' }, svg('path', { d: `M${X(0)},${H} L${p} L${X(z)},${H} Z`, class: 'is-area' }), svg('path', { d: `M${p}`, class: 'is-line' }), svg('circle', { cx: X(z), cy: Y(l[z]), r: 4.5 }));
}
// Ostatni wynik i postęp: 1RM (Epley) z całej historii ćwiczenia; bez ciężaru — najlepsza seria
function progress(s, e) {
  const last = s.last(e), p = exerciseProgress(s.log, e.name, s.date, 1e4), r = p ? null : repsHistory(s.log, e.name, s.date), l = p ? p.hist.map(x => ({ date: x.date, value: x.bestE1rm })) : r || [], z = l[l.length - 1];
  if (!last && !z) return null;
  const d = z ? Math.round((z.value - l[0].value) * 10) / 10 : 0, unit = p ? 'kg' : isTimed(e) ? 's' : 'powt.', rir = last && [...new Set(last.sets.map(x => x.rir).filter(x => x != null))];
  return h('div', { class: 'hz-ex-o' }, last && h('p', {}, h('span', {}, `Ostatnio ${dateText(last.date)}`), h('b', {}, setsText(e, last.sets)), rir.length > 0 && h('span', {}, `RIR ${rir.join(', ')}`)),
    z && h('p', { class: p?.pr ? 'is-pr' : null }, h('span', {}, p ? 'Szacowany 1RM' : 'Najlepsza seria'), h('b', {}, nb(`${fmt(z.value, 1)} ${unit}`)),
      p?.pr ? h('span', {}, nb(`Rekord, było ${fmt(p.prevBest, 1)} kg`)) : l.length > 1 && h('span', {}, d ? `${d > 0 ? '+' : '−'}${fmt(Math.abs(d), 1)} od ${dateText(l[0].date)}` : `bez zmian od ${dateText(l[0].date)}`)),
    curve(l.slice(-12).map(x => x.value)));
}

const UNIT = { kg: 'kg', reps: 'powt.', rir: 'RIR' };
function setRow(s, e, n, l, v, optional = false) {
  const say = optional ? `${e.name}, seria opcjonalna ${v.set}` : `${e.name}, seria ${v.set}`, extra = optional ? { opt: true } : {};
  const field = f => { const hint = optional || f === 'rir' ? null : s.hint(e, l, v.set, f), unit = f === 'reps' && isTimed(e) ? 's' : UNIT[f];
    const input = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', value: v[f] == null ? '' : fmt(v[f], 2), placeholder: hint == null ? '–' : fmt(hint, 2), 'aria-label': `${say}: ${unit}`, 'data-f': f, 'data-s': String(v.set), onfocus: ev => ev.target.select(),
      onchange: ev => { const was = s.log[`${s.date}|${e.id}|${v.set}`]?.[f]; s.field(ev.target, was == null ? '' : fmt(was, 2), x => s.save(e.id, v.set, { [f]: x, ...extra }, 'soft'), f !== 'kg'); } });
    return h('label', { class: `hz-se-f${f === 'kg' && isBody(e) && v.kg == null ? ' is-free' : ''}` }, input, h('span', { 'aria-hidden': 'true' }, unit)); };
  return h('div', { class: `hz-se${v.done ? ' is-done' : ''}` }, tile({ key: `${s.date}|${e.id}|${v.set}`, on: !!v.done, letter: String(v.set), domain: 'train', now: s.nx?.e === e && s.nx.set === v.set, disabled: !s.store,
    aria: `${say} ${v.done ? 'wykonana' : 'do wykonania'}`, onclick: () => (optional ? s.save(e.id, v.set, { done: !v.done, opt: true }, 'point') : s.toggle(e, n, v.set)) }), field('kg'), field('reps'), field('rir'));
}
// Seria bez wpisów po serii z wpisami: skopiowanie wartości bez odhaczania
function copyButton(s, e, l) {
  const i = l.findIndex((v, k) => k > 0 && v.kg == null && v.reps == null && (l[k - 1].kg != null || l[k - 1].reps != null)); if (i < 1) return null;
  const p = l[i - 1]; return btn(`Kopiuj serię ${p.set} do ${i + 1}`, () => s.save(e.id, i + 1, { kg: p.kg ?? null, reps: p.reps ?? null, rir: p.rir ?? null }, 'point'), { ic: 'copy', cls: 'is-quiet hz-se-c', 'aria-label': `${e.name}: skopiuj wartości serii ${p.set} do serii ${i + 1}` });
}

/** Karta ćwiczenia. `n` = 0 — ćwiczenie spoza fazy: serie dobrowolne, oznaczone w statystykach (`opt`). */
export function exercise(s, { e, n }, i) {
  const q = spec(e), l = n ? s.sets(e, n) : Object.values(s.log).filter(v => v.date === s.date && v.ex === e.id).sort((a, b) => a.set - b.set), ok = l.filter(x => x.done).length, full = n > 0 && ok === n, now = s.nx?.e === e;
  const info = T.info[e.name] || {}, m = M[e.name], note = [q.prog, strip(e.note_html)].filter(x => x && x !== '—').map(x => String(x).replace(/\.$/, '')).join('. ');
  return h('article', { class: `hz-ex${now ? ' is-now' : ''}${full ? ' is-done' : ''}${n ? '' : ' is-opt'}`, id: `ex-${e.id}`, 'data-domain': 'train' },
    h('header', { class: 'hz-ex-h' }, h('span', { class: 'hz-ex-n', 'aria-hidden': 'true' }, full ? icon('check', { size: 26 }) : String(i + 1)), h('div', {}, h('h3', {}, nb(e.name)), h('p', { class: 'hz-ex-m' }, [info.en, m?.primary.map(x => MUSCLE_PL[x] || x).join(', ').toLowerCase()].filter(Boolean).map(x => h('span', {}, x)))), h('p', { class: 'hz-ex-r' }, n ? `${n} × ${q.reps}` : q.reps)),
    h('div', { class: 'hz-ex-c' }, h('div', { class: 'hz-ex-p' }, h('div', { class: 'hz-ex-i' }, n > 0 && setsGauge(q.reps, l, s.last(e)?.sets, { big: true, now: now ? s.nx.set : 0 }), dials(q)), note && h('p', { class: 'hz-ex-u' }, nb(`${note}.`)), progress(s, e)),
      h('div', { class: 'hz-ex-s' }, !n && mute(`Poza planem Fazy ${s.phase}. Serie są dobrowolne i oznaczone w statystykach.`), l.map(v => setRow(s, e, n, l, v, !n)),
        n ? copyButton(s, e, l) : l.length < 10 && btn('Dodaj serię', () => s.save(e.id, l.length + 1, { done: false, opt: true }, 'point'), { ic: 'plus', cls: 'is-quiet hz-se-c', 'aria-label': `${e.name}: dodaj serię opcjonalną` }))),
    lazyMore(`tech-${e.id}`, 'Technika, błędy, wideo', () => h('div', { class: 'hz-tech' }, techniqueBody(e.name, 'md'))));
}

/** Lista ćwiczeń: po odhaczeniu podmieniana jest jedna karta (i ta, która staje się bieżąca), po wpisie w polu tylko podpowiedzi i postęp — pole nie traci fokusu. */
export function exerciseList(s) {
  const cards = s.plan.map((x, i) => ({ x, i, el: exercise(s, x, i) })); let now = s.nx?.e;
  const redraw = c => { c.el = swap(c.el, exercise(s, c.x, c.i)); };
  s.on((id, mode) => { const was = now; now = s.nx?.e;
    for (const c of cards) { const e = c.x.e;
      if (mode === 'point' ? e.id === id || (was !== now && (e === was || e === now)) : false) redraw(c);
      else if (e.id === id) { const old = c.el.querySelector('.hz-ex-o'), next = progress(s, e), l = s.sets(e, c.x.n); if (old && next) old.replaceWith(next); else if (old) old.remove(); else if (next) c.el.querySelector('.hz-ex-p').append(next);
        if (c.x.n) for (const f of c.el.querySelectorAll('.hz-se input')) { if (f.dataset.f === 'rir') continue; const v = s.hint(e, l, Number(f.dataset.s), f.dataset.f); f.placeholder = v == null ? '–' : fmt(v, 2); } } } });
  return h('div', { class: 'hz-exl' }, cards.map(c => c.el));
}
