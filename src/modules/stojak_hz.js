// D-130 („Horyzont”, etap 4): widok na stojak — telefon poziomo przy biurku albo na siłowni. Niebo całego dnia, zegar, bieżące zajęcie i następne.
// Tylko odczyt: niczego się tu nie odhacza. Ekran nie gaśnie (app.js, jak w trybach skupienia), czas idzie z zegarem widoku.
import { h, add, fmt } from '../ui/dom.js';
import { nb, roundLink } from '../ui/hz.js';
import { focusKeys } from '../ui/focus.js';
import { hm, silhouette } from '../ui/skyline.js';
import { skyColors, sunAlt } from '../ui/sky.js';
import { dayName, shortDate } from '../core/dates.js';
import { pointNow } from '../core/calc/day-points.js';
import { hhmmNow, minLabel, toMin } from '../core/calc/now.js';
import { nextSet } from '../core/calc/training.js';
import { spec } from './trening_data.js';
import { ingredientsText, model, n, planOf, read } from './dzis_hz_kit.js';

const BACK = { mpw: '#/mpw?v=fokus', cfa: '#/cfa?v=fokus', trening: '#/trening?v=fokus' };
const FROM = 405, TO = 1440;
const name = p => (p.b ? `${planOf(p.b).name}, blok ${p.b.blok}` : p.name);

// Bieżące zajęcie: nadpis, tytuł i najwyżej trzy odczyty — czytelne z daleka
function info(c, p) {
  if (p.b) { const o = read(p.b), rows = o.pool ? o.pool[0].tests.map(t => [`Arkusz ${t.k}`, t.nr]) : o.rows.map(w => [[w.code, o.rows.length > 1 && w.code ? null : w.what].filter(Boolean).join(' '), [w.pages[0] && `${w.pages[0][0]} ${w.pages[0][1]}`, w.tasks && `zad. ${w.tasks}`, w.les && w.les.map(x => `${x.r} × ${x.n}`).join(', ')].filter(Boolean).join(', ') || w.scope[0] || '']);
    return { over: `${name(p)}${rows.length > 3 ? `, ${n(rows.length, 'źródło', 'źródła', 'źródeł')}` : ''}`, title: p.b.temat, rows: rows.slice(0, 3) }; }
  if (p.kind === 'train' && p.sl.key === 'main' && c.exercises.length) {
    const s = nextSet(c.exercises.map(e => ({ e, n: e.seriesToday })), c.sets, c.date); if (!s) return { over: c.r.sessionLabel, title: 'Wszystkie serie wykonane', rows: [] };
    const q = spec(s.e); return { over: c.r.sessionLabel, title: s.e.name, rows: [['Seria', `${s.set} z ${s.e.seriesToday}`], ['Powtórzenia', q.reps?.replace(/\*$/, '')], ['Przerwa', q.rest]].filter(x => x[1]) }; }
  if (p.prep != null) { const q = c.prepOf(p); if (q) return q.next ? { over: `Meal prep, ${q.done} z ${n(q.total, 'kroku', 'kroków', 'kroków')}`, title: q.card.title, rows: [[`Krok ${q.i + 1} z ${q.card.steps.length}`, q.next.text]], long: true } : { over: 'Meal prep', title: 'Wszystkie kroki wykonane', rows: [] }; }
  if (p.meal) return { over: `Posiłek, ${fmt(p.kcal ?? p.meal.total.kcal)} kcal`, title: p.name, rows: [['Skład', ingredientsText(p.meal)]], long: true };
  return { over: p.kind === 'train' ? c.r.sessionLabel : '', title: p.name, rows: p.tasks.length ? [['Zadania', p.tasks.join(', ')]] : [], long: true };
}

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderStandHz(root, ctx) {
  const date = ctx.today, c = model(ctx, date), p = pointNow(date, c.points, c.now), exit = BACK[ctx.params.get('z') || ''] || '#/dzis';
  const next = c.points.find(x => p && x.m0 >= p.m1 && !['home', 'free'].includes(x.kind)), i = p ? info(c, p) : { over: '', title: c.r.outside ? 'Dzień poza planem' : 'Plan dnia zakończony', rows: [] };
  const clock = h('time', {}, hm(c.now)), left = h('span', {}, p ? `do ${p.to}, zostało ${minLabel(p.m1 - c.now)}` : ''), needle = h('i', { class: 'hz-sj-n', 'aria-hidden': 'true' });
  const box = h('div', { class: 'hz-sj', 'data-domain': p?.domain || 'home', role: 'group', 'aria-label': 'Widok na stojak' });
  const paint = m => { clock.textContent = hm(m); if (p) left.textContent = `do ${p.to}, zostało ${minLabel(Math.max(0, p.m1 - m))}`; needle.hidden = m <= FROM; needle.style.left = `${((m - FROM) / (TO - FROM) * 100).toFixed(2)}%`; skyColors(sunAlt(date, m)).forEach((x, k) => box.style.setProperty(`--n${k}`, x)); };
  add(box, h('div', { class: 'hz-sj-s' }, silhouette(date, c.points, c.state, { from: FROM, to: TO }), needle),
    h('header', {}, h('p', {}, h('span', {}, `${dayName(date)} ${shortDate(date)}`), next && h('b', {}, nb(`potem ${next.from} ${name(next)}`))), roundLink('x', 'Zamknij widok na stojak', exit)),
    h('div', { class: 'hz-sj-c' }, h('p', { class: 'hz-sj-t' }, clock, left),
      h('div', { class: 'hz-sj-i' }, i.over && h('p', {}, i.over), h('h1', { class: i.title.length > 44 ? 'is-long' : null }, nb(i.title)), i.rows.length > 0 && h('dl', { class: i.long ? 'is-text' : null }, i.rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, nb(v))))))),
    h('p', { class: 'hz-sj-o' }, 'Obróć telefon, a zegar będzie większy.'));
  paint(c.now); add(root, box); root.classList.add('is-hz'); document.documentElement.dataset.domain = p?.domain || 'home';
  focusKeys(box, { exit });
  ctx.tick(() => { const m = toMin(hhmmNow()); if (pointNow(date, c.points, m)?.id !== p?.id) { ctx.soft(); return; } paint(m); });
}
