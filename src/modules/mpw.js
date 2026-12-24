// Moduł MPW (D-095; D-132: plan MPW 2027 — 393 bloki, 24.12.2026–19.03.2027, egzamin 20.03.2027 11:00): plan nauki do egzaminu na Maklera Papierów
// Wartościowych w tej samej formie co CFA — wspólny widok study.js, postęp `mpw.done` (D-123: z wersją planu), error log `mpw.err.*`. W okresie planu
// moduł zajmuje miejsce CFA na pasku zakładek (registry.js).
import { h, fmt, add, plural } from '../ui/dom.js';
import { gen, knfText, parts, ratio } from '../ui/text.js';
import { section } from '../ui/components.js';
import { SRC, mpwByDay, mpwBloki } from '../core/data.js';
import { headDate, longDate, shortDate, dayShort } from '../core/dates.js';
import { renderStudy, modeStats } from './study.js';
import { mpwSources, mpwFreeDays, mpwDaySpan } from '../core/calc/mpw.js';
import { planTasks, loadPlanTasks } from '../core/plan-tasks.js';
import { MPW_PLAN_VERSION } from '../core/storage/validate.js';

const D = { ...SRC.mpw.D, bloki: mpwBloki };
// Tryby planu MPW 2027 (D-123) oraz wcześniejszych wersji (D-095, D-096) — nieznany tryb bez koloru
const MODE_CLASS = { LEKTURA: 'm-fp', PRAKTYKA: 'm-pr', PYTANIA: 'm-pr', ARKUSZ: 'm-mo', 'OMÓWIENIE': 'm-an', 'POWTÓRKA': 'm-co',
  'PRAWO – FIRST PASS': 'm-fp', 'LITERATURA – FIRST PASS': 'm-fp', 'PRAWO – 2. PRZEJŚCIE': 'm-co', 'AUDYT PRAWNY': 'm-co', 'POWTÓRKA CAŁOŚCI': 'm-co',
  'POWTÓRKA SKUMULOWANA': 'm-co', 'ACTIVE RECALL': 'm-ar', SYMULACJA: 'm-mo', 'ANALIZA BŁĘDÓW': 'm-an', 'STRATEGIA +2/0/−1': 'm-an',
  'TEST TEMATYCZNY KNF': 'm-pr', 'DRILL OBLICZENIOWY': 'm-pr', 'TRENING EGZAMINACYJNY': 'm-pr', 'BAZA PYTAŃ WATS': 'm-pr' };
const simLabel = d => `symulacja egzaminu (arkusz KNF z ${D.simTest[d]})`;
const blocksOf = (done, list) => ratio(list.filter(b => done.has(b.nr)).length, list.length);
const range = (a, b) => (a === b ? shortDate(a) : `${shortDate(a)}–${shortDate(b)}`);

// Widok „Plan”: źródła lektury (postęp wg bloków źródła), obszary KNF, symulacje, etapy planu, statystyki
function plan(root, { done, pace, late }) {
  const free = mpwFreeDays();
  add(root, section('h-sources', 'Źródła — lektura',
    h('div', { class: 'topic-list' }, mpwSources().map(s => {
      const k = s.nrs.filter(n => done.has(n)).length;
      return h('div', { class: 'topic' },
        h('div', { class: 'topic-h' }, h('strong', {}, s.kategoria === 'Prawo MPW' ? 'Prawo' : 'Literatura'), h('span', {}, s.label)),
        h('span', { class: 'prog-bar' }, h('span', { class: 'prog-fill', style: { width: `${(k / s.nrs.length) * 100}%`, background: 'var(--cfa)' } })),
        h('p', { class: 'muted small' }, parts(`${ratio(k, s.nrs.length)} ${gen(s.nrs.length, 'bloku', 'bloków')} · ${range(s.start, s.end)}`)));
    }))),
  section('h-knf', 'Obszary KNF — kolejność lektury',
    h('ol', { class: 'tech-list mw-areas' }, D.cfa.map(t => h('li', {},
      h('strong', {}, t.tytul), ' — ', parts(`${t.waga ? `${t.waga} · ` : ''}${t.bloki} ${plural(t.bloki, 'blok', 'bloki', 'bloków')} · ${range(t.start, t.koniecd)}`))))),
  section('h-mocks', 'Symulacje egzaminu (180 min)', h('ul', { class: 'tech-list' }, D.mockCFA.map((d, i) => h('li', {},
    h('a', { href: `#/mpw?v=dzien&d=${d}` }, `Symulacja ${i + 1}: ${dayShort(d)} ${shortDate(d)}${(x => (x ? `, ${x.from}–${x.to}` : ''))(mpwDaySpan(mpwByDay[d] || []).sim)}`),
    ` — arkusz KNF z ${D.simTest[d]} · ${blocksOf(done, mpwByDay[d] || [])} ${gen((mpwByDay[d] || []).length, 'bloku', 'bloków')}`)))),
  section('h-phases', 'Etapy planu', h('dl', { class: 'kv' },
    (D.etapy || []).map(e => [h('dt', {}, e.nazwa),
      h('dd', {}, parts(`${range(e.od, e.do)} · ${e.bl} ${plural(e.bl, 'blok', 'bloki', 'bloków')} · wykonane ${blocksOf(done, D.bloki.filter(b => b.etap === e.nazwa))}`))]))),
  section('h-stat', 'Statystyki planu', h('dl', { class: 'kv' },
    h('dt', {}, 'Bloki'), h('dd', {}, `${D.stat.bloki} (${D.stat.dni} dni: ${D.stat.uklad}; godziny bloków wg planu, symulacje 3 × 60 min; koniec lektury ${longDate(D.fpEnd)})`),
    h('dt', {}, 'Godziny netto'), h('dd', {}, `${fmt(D.stat.godziny, 2)} h`),
    h('dt', {}, 'Dni wolne'), h('dd', {}, free.map(r => range(r[0], r[1])).join(', ') || 'brak'),
    h('dt', {}, 'Egzamin'), h('dd', {}, `${headDate(SRC.mpw.exam)}, godz. ${SRC.mpw.examTime}`),
    h('dt', {}, 'Tempo (do wczoraj)'), h('dd', {}, `${pace.doneDue} z ${pace.due} zaplanowanych · zaległe ${late} · z wyprzedzeniem ${pace.ahead}`),
    Object.entries(D.stat.kat).map(([k, n]) => [h('dt', {}, k), h('dd', {}, `${n} ${plural(n, 'blok', 'bloki', 'bloków')} · wykonane ${D.bloki.filter(b => b.kategoria === k && done.has(b.nr)).length}`)]),
    modeStats(D, done))));
}

// D-128: formuła egzaminu („120 pytań, 180 minut”) z opisu dnia egzaminu w planie
const FORMAT = SRC.week.blocks[SRC.mpw.exam]?.desc.match(/\((\d+ pytań, \d+ minut)\)/)?.[1] || '';
export const MPW_PLAN = {
  id: 'mpw', name: 'MPW', D, byDay: mpwByDay, exam: SRC.mpw.exam,
  eyebrow: `MPW (egzamin KNF) · ${longDate(SRC.mpw.exam)}, ${SRC.mpw.examTime}`,
  types: { done: 'mpw.done', errPut: 'mpw.err.put', errDel: 'mpw.err.del' }, fields: { done: 'mpwDone', errors: 'mpwErrors' },
  doneExtra: { plan: MPW_PLAN_VERSION },   // D-123: odhaczenia znakowane wersją planu (jak CFA — D-098)
  modeClass: MODE_CLASS, recall: null,
  mock: { word: 'Symulacja', day: simLabel, short: d => `arkusz z ${D.simTest[d]}`, title: d => `Sesja ${D.simTest[d]}`, questions: Number(FORMAT.match(/\d+/)?.[0]) || 0 },
  examTime: SRC.mpw.examTime, examNote: FORMAT,
  // Punkty zakresu KNF i priorytet bloku (z planu)
  meta: b => [b.knf && h('span', { class: 'muted' }, `KNF ${knfText(b.knf)}`), b.priorytet && h('span', { class: `mw-prio mw-p-${b.priorytet.toLowerCase().replace(/[^a-z]+/g, '-')}` }, b.priorytet)],
  // Zadania bloków (U6): poza pakietem aplikacji — wczytywane przy otwarciu modułu (renderMPW)
  tasks: true, taskOf: b => planTasks('mpw')?.[b.nr] || null, tasksReady: () => !!planTasks('mpw'),
  searchHint: 'temat, źródło, artykuły, punkt KNF, data',
  log: { placeholder: 'np. KSH — art. 301, próg 5%', csv: 'error-log-mpw.csv', importV3: false },
  plan,
};

// U6: zadania bloków wczytywane przy pierwszym otwarciu modułu (potem z pamięci karty); błąd wczytania nie blokuje widoku
/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export async function renderMPW(root, ctx) {
  if (!planTasks('mpw')) await loadPlanTasks('mpw').catch(e => console.warn('Zadania bloków MPW:', e?.message || e));
  return renderStudy(root, ctx, MPW_PLAN);
}
