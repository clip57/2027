// D-126 („Horyzont”): co przeczytać — źródło, strony największą cyfrą, skala źródła ze świecącym zakresem, przepisy, zadania i klucz. Odczyt z planu (core/calc/block-read.js).
import { fmt, h } from '../ui/dom.js';
import { knfText } from '../ui/text.js';
import { icon } from '../ui/icons.js';
import { more, nb, ranges } from '../ui/hz.js';
import { pageRuler, testRuler } from '../ui/gauges.js';
import { modeText } from '../core/calc/block-read.js';
import { taskExtras, taskParts } from '../core/plan-split.js';
import { indexOf, n, planOf, read } from './dzis_hz_kit.js';

const CAP = { 's.': 'Strony' };
const pages = k => n(k, 'strona', 'strony', 'stron'), questions = k => n(k, 'pytanie', 'pytania', 'pytań');
const isDone = c => { const P = c.P; return nr => !!c.st?.[P.fields.done]?.has(nr); };
// D-132: „Co czytasz” z części doładowywanej — przy każdym źródle artykuły, podrozdziały albo cele LOS; same strony (już wypisane wyżej) pominięte
const scopesOf = (w, m) => (m?.items.length ? m.items.filter(x => x !== `s. ${w.pages[0]?.[1]}`) : w.scope);
const scopeList = l => l.length > 0 && h('ul', { class: 'hz-scope' }, l.map(x => h('li', {}, nb(x))));

/** Pełny odczyt bloku (panel „Teraz” i rozwinięty wiersz). */
export function reading(c, b, big = false) {
  const o = read(b), P = planOf(b), idx = indexOf(P), done = isDone({ ...c, P }), extra = taskExtras(P.taskOf?.(b));
  const pair = (k, v, cls = '') => h('div', { class: cls }, h('dt', {}, k), h('dd', {}, ranges(v)));
  const data = (lead, rest, rl) => h('dl', { class: 'hz-src-d' }, lead && pair(lead[0], lead[1], 'is-lead'), rl && h('div', { class: 'hz-src-r' }, h('dt', { class: 'sr-only' }, 'Miejsce w źródle'), h('dd', {}, rl.el)),
    rest.filter(Boolean).map(([k, v]) => pair(k, v)), rl?.all > 0 && h('div', { class: 'is-past' }, h('dt', {}, 'Za Tobą'), h('dd', {}, `${rl.ok} z ${rl.all}`)));
  const mat = extra.sources.length === o.rows.length ? extra.sources : [];
  const rows = o.rows.map((w, i) => { const l = w.pages.map(([k, v]) => [CAP[k] || k, v]), lead = l[0] || (w.tasks ? ['Zadania', w.tasks] : null), rl = pageRuler(idx, done, w);
    return h('div', { class: 'hz-src' }, h('p', { class: 'hz-src-n' }, w.code && h('b', { class: 'hz-code' }, w.code), h('span', {}, nb(w.what)), w.n > 0 && h('i', {}, pages(w.n))),
      lead && data(lead, [...l.slice(1), w.of ? ['W module', w.of] : null], rl),
      w.les && h('ul', { class: 'hz-les' }, w.les.map(x => h('li', {}, h('b', {}, x.r), h('span', {}, questions(x.n)), h('span', { class: 'hz-dots', 'aria-hidden': 'true' }, Array.from({ length: Math.min(x.n, 40) }, () => h('i', {})))))),
      scopeList(scopesOf(w, mat[i]))); });
  (o.pool || []).forEach((p, i) => rows.push(h('div', { class: 'hz-src' }, h('p', { class: 'hz-src-n' }, h('span', {}, o.pool.length > 1 ? `Zadania z egzaminów KNF, zestaw ${i + 1}` : 'Zadania z egzaminów KNF'), h('i', {}, questions(o.questions || p.tests.reduce((a, t) => a + t.n, 0)))),
    p.tests.map(t => data([h('span', {}, 'Arkusz z ', h('b', { class: 'hz-code' }, t.k)), t.nr], [], testRuler(idx, done, t))), scopeList(p.scope))));
  return h('div', { class: `hz-read${big ? ' is-big' : ''}${rows.length > 1 ? ' is-many' : ''}` }, rows);
}

/** Zwarty odczyt do list: źródło w jednej linii, pod nim strony i zakres. */
export function readingShort(c, b) {
  const o = read(b), P = planOf(b), idx = indexOf(P), done = isDone({ ...c, P }), out = o.rows.map(x => h('div', { class: 'hz-rd' },
    h('p', {}, x.code && h('b', { class: 'hz-code' }, x.code), h('span', {}, nb(x.what))),
    h('p', { class: 'hz-rd-s' }, x.pages.map(([k, v]) => h('span', {}, h('i', {}, CAP[k] || k), ' ', ranges(v))), x.tasks && h('span', {}, h('i', {}, 'zad.'), ` ${x.tasks}`), x.les && h('span', {}, x.les.map(l => `${l.r} × ${l.n}`).join(', '))), pageRuler(idx, done, x, true)?.el,
    x.scope.length > 0 && h('p', { class: 'hz-rd-z' }, nb(x.scope.join('; ')))));
  for (const p of o.pool || []) out.push(h('div', { class: 'hz-rd' }, h('p', {}, h('span', {}, 'Zadania z egzaminów KNF')),
    p.tests.map(t => h('div', { class: 'hz-rd-t' }, h('p', { class: 'hz-rd-s' }, h('b', { class: 'hz-code' }, t.k), h('span', {}, ranges(t.nr))), testRuler(idx, done, t, true)?.el)), p.scope.length > 0 && h('p', { class: 'hz-rd-z' }, nb(p.scope.join('; ')))));
  return out;
}

/** Zadania bloku (część doładowywana planu): treść głównego zadania albo null, gdy jeszcze nie wczytana. */
export const mainTask = b => taskParts(planOf(b).taskOf?.(b)).find(x => x.text && (!x.label || x.label === 'Zadania'))?.text || null;

/** Szczegóły bloku: wskazówka, kryterium, pytanie kontrolne, odpowiedź, zakres, miejsce w planie i materiały. */
export function details(b, { task = true } = {}) {
  const t = planOf(b).taskOf?.(b), parts = taskParts(t), links = parts.find(x => x.links), text = parts.filter(x => x.text && (task || (x.text !== mainTask(b)))), key = b.klucz || '';
  // D-132: lista pytań z numerami i stronami; klucz arkuszy KNF dopiero po dotknięciu. „Co czytasz” jest już przy źródle (reading)
  const lists = parts.filter(x => x.items && x.label !== 'Co czytasz'), items = l => h('ul', { class: 'hz-scope' }, l.map(y => h('li', {}, nb(y))));
  const line = (k, v) => h('div', {}, h('dt', {}, k), h('dd', {}, v)), x = taskExtras(t), P = planOf(b);
  const blocks = (k, ids) => { const l = ids.map(id => P.D.bloki.find(y => y.id === id)).filter(Boolean); return l.length > 0 && line(k, h('ul', { class: 'hz-refs' }, l.map(y => h('li', {}, h('b', {}, y.id), ' ', nb(y.temat))))); };
  return h('dl', { class: 'hz-dl' }, text.filter(x => !x.label).map(x => line('Zadania', nb(x.text))), lists.map(x => line(x.label, x.hidden ? more(`hz-ans-${b.id}`, 'Pokaż odpowiedzi', false, items(x.items)) : items(x.items))), text.filter(x => x.label).map(x => line(x.label, nb(x.text))), key && line('Odpowiedź', more(`hz-key-${b.id}`, 'Pokaż odpowiedź', false, String(key).split(' | ').map(y => h('p', {}, nb(y))))),
    b.knf && line('Zakres KNF', nb(knfText(b.knf))), b.zakres && !/^KNF /.test(b.zakres) && line('Moduły', nb([b.zakres, x.modules.join(', ')].filter(Boolean).join('; '))),
    x.minutes > 0 && line('Czas egzaminacyjny', `${fmt(x.minutes)} min${read(b).questions > 0 ? ` na ${questions(read(b).questions)}` : ''}`), x.collection && line('W zbiorze aktów', nb(`s. ${x.collection}`)), x.weight && line('Waga na egzaminie', nb(x.weight)), x.review && line('Powtórkowe', nb(x.review)), blocks('Wraca do', x.back), blocks('Opiera się na', x.basis),
    line('Plan', [b.id, modeText(b), b.kategoria, `etap „${b.etap}”`, b.priorytet === 'HIGH' && 'wysoki priorytet'].filter(Boolean).join(', ')),
    links && line(links.label, h('ul', { class: 'hz-links' }, links.links.map(l => h('li', {}, l.href ? h('a', { href: l.href, target: '_blank', rel: 'noopener noreferrer', title: l.title }, l.label, icon('arrow-up-right', { size: 16 })) : h('span', { title: l.title }, l.label))))));
}
export { modeText };
