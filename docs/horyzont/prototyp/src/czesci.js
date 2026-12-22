// Części wspólne: co przeczytać, szczegóły bloku, składniki posiłku, dawki, odhaczanie. Wszystkie wartości pochodzą z planu.
import { h, znak, kafel, fmt, plural, nb, guzik, DZ, rozwin } from './kit.js';
import { odczyt, stron, pytan } from './odczyt.js';
import { SRC, catalogById, mpwBloki } from '#app/core/data.js';
import { taskParts } from '#app/core/plan-split.js';
import { doseDone, doseKey } from '#app/core/calc/checks.js';
import { CFA_PLAN_VERSION, MPW_PLAN_VERSION } from '#app/core/storage/validate.js';
import { spec } from './cwicz.js';
import { skalaStron, skalaArkusza } from './przyrzady.js';

const O = new Map();
export const cz = b => { const k = b.egzamin + b.nr; if (!O.has(k)) O.set(k, odczyt(b)); return O.get(k); };
export const PLANY = {
  mpw: { id: 'mpw', nazwa: 'MPW', bloki: mpwBloki, D: SRC.mpw.D, egz: SRC.mpw.exam, godz: SRC.mpw.examTime, fakty: '120 pytań, 180 minut', typ: 'mpw.done', w: MPW_PLAN_VERSION, zb: 'mpwDone', bl: 'mpwErrors' },
  cfa: { id: 'cfa', nazwa: 'CFA', bloki: SRC.cfa.D.bloki, D: SRC.cfa.D, egz: SRC.cfa.exam, godz: '', fakty: 'Level I', typ: 'cfa.done', w: CFA_PLAN_VERSION, zb: 'cfaDone', bl: 'cfaErrors' },
};
export const planOf = b => PLANY[b.egzamin === 'MPW' ? 'mpw' : 'cfa'];
export const zrobiony = (ctx, b) => ctx.store.state[planOf(b).zb].has(b.nr);
export const godzKon = b => b.godz.slice(6, 11);
export const zalegly = (ctx, b) => !zrobiony(ctx, b) && (b.data < ctx.date || (b.data === ctx.date && godzKon(b) <= ctx.hhmm));
export function przelacz(ctx, b) { const P = planOf(b), on = !zrobiony(ctx, b), zapis = v => ctx.store.record(P.typ, { block: b.nr, done: v, plan: P.w }); zapis(on); ctx.odswiez(); ctx.flash(on ? `${P.nazwa}, blok ${b.blok}: wykonany` : `${P.nazwa}, blok ${b.blok}: odhaczenie cofnięte`, () => { zapis(!on); ctx.odswiez(); }); }
export const obszar = b => (b.egzamin === 'MPW' ? SRC.mpw.D.cfa.find(x => x.kol === b.komorka)?.tytul : SRC.cfa.D.cfa.find(x => x.kod === b.dzial_cfa)?.tytul) || '';
const TRYB = { LEKTURA: 'Lektura', PYTANIA: 'Pytania', PRAKTYKA: 'Praktyka', ARKUSZ: 'Arkusz', 'OMÓWIENIE': 'Omówienie' };
export const tryb = b => TRYB[b.tryb] || b.tryb;
export const nazwaZr = w => w.pelna || (w.tytul ? `${w.co}, ${w.tytul}` : w.co);
const PODP = { PDF: 'PDF', druk: 'Druk', 'zbiór': 'Zbiór aktów', 'spis treści PDF': 'Spis treści, PDF' };
export const ileTxt = b => cz(b).ile;

// Zakres stron łamie się tylko po przecinku
export const nl = t => { const l = String(t).split(', '); return l.flatMap((x, i) => (i < l.length - 1 ? [h('span', { class: 'nl' }, `${x},`), ' '] : [h('span', { class: 'nl' }, x)])); };

// Pełny odczyt: źródło, strony największą cyfrą, skala źródła ze świecącym zakresem, zakres przepisów, zadania, klucz
export function czytanie(b, ctx, { duze = false, zwin = false } = {}) {
  const o = cz(b);
  const zakres = l => { const ul = h('ul', { class: 'cz-k' }, l.map(x => h('li', {}, nb(x)))); return zwin && l.join('').length > 150 ? rozwin('Dokładny zakres', false, ul) : ul; };
  const para = (k, v, cls = '') => h('div', { class: cls }, h('dt', {}, k), h('dd', {}, nl(v)));
  const dl = (g, m, sk) => h('dl', { class: 'zr-s' }, g && para(g[0], g[1], 'd'), sk && h('div', { class: 'ms-o' }, h('dt', { class: 'vh' }, 'Miejsce w źródle'), h('dd', {}, sk)), m.filter(Boolean).map(([k, v]) => para(k, v, 'm')), sk?._pl > 0 && h('div', { class: 'm is-p' }, h('dt', {}, 'Za Tobą'), h('dd', {}, `${sk._zr} z ${sk._pl}`)));
  const z = o.wiersze.map(w => { const str = w.strony.map(([k, v]) => [PODP[k] || k, v]), g = str[0] || (w.zad ? ['Zadania', w.zad] : null), sk = skalaStron(ctx, b, w);
    return h('div', { class: 'zr' }, h('p', { class: 'zr-n' }, w.kod && h('b', { class: 'kod' }, w.kod), h('span', {}, nb(nazwaZr(w))), w.ile && h('i', {}, w.ile)),
      g && dl(g, [...str.slice(1), str.length && w.zad ? ['Zadania', w.zad] : null, w.klucz && ['Klucz od PDF', w.klucz]], sk),
      w.les && h('ul', { class: 'les' }, w.les.map(l => h('li', {}, h('b', {}, l.r), h('span', {}, pytan(l.n)), h('span', { class: 'les-k', 'aria-hidden': 'true' }, Array.from({ length: Math.min(l.n, 40) }, () => h('i', {}))), l.lm && h('em', {}, l.lm)))),
      w.zakres.length > 0 && zakres(w.zakres)); });
  if (o.pula) z.push(...o.pula.map((p, i) => h('div', { class: 'zr' }, h('p', { class: 'zr-n' }, h('span', {}, o.pula.length > 1 ? `Zadania z egzaminów, zestaw ${i + 1}` : 'Zadania z egzaminów')),
    p.testy.map(t => dl([h('span', {}, h('b', { class: 'kod' }, t.k), ` ${t.sesja}`), t.nr], [], skalaArkusza(ctx, b, t))), p.zakres.length > 0 && h('ul', { class: 'cz-k' }, p.zakres.map(x => h('li', {}, nb(x)))))));
  return h('div', { class: `cz${duze ? ' is-duze' : ''}${z.length > 1 ? ' is-kilka' : ''}` }, z);
}
// Zwarty odczyt do list: źródło w jednej linii, pod nim strony i zakres
export function odczytLista(b, ctx) {
  const o = cz(b);
  const w = o.wiersze.map(x => h('div', { class: 'ol' }, h('p', {}, x.kod && h('b', { class: 'kod' }, x.kod), h('span', {}, nb(nazwaZr(x)))),
    h('p', { class: 'ol-s' }, [...x.strony.filter(s => s[0] !== 'zbiór').map(([k, v]) => h('span', {}, h('i', {}, PODP[k] || k), ' ', nl(v))), x.zad && h('span', {}, h('i', {}, 'zad.'), ` ${x.zad}`), x.les && h('span', {}, x.les.map(l => `${l.r} × ${l.n}`).join(', '))]), skalaStron(ctx, b, x, { mini: true }),
    x.zakres.length > 0 && h('p', { class: 'ol-z' }, nb(x.zakres.join('; ')))));
  if (o.pula) w.push(...o.pula.map(p => h('div', { class: 'ol' }, h('p', {}, h('span', {}, 'Zadania z egzaminów')), p.testy.map(t => h('div', { class: 'ol-a' }, h('p', { class: 'ol-s' }, h('b', { class: 'kod' }, t.k), h('span', {}, nl(t.nr))), skalaArkusza(ctx, b, t, { mini: true }))), p.zakres.length > 0 && h('p', { class: 'ol-z' }, nb(p.zakres.join('; '))))));
  return w;
}
const PO_ID = new Map([...mpwBloki, ...SRC.cfa.D.bloki].map(b => [b.id, b]));
const blokiPo = s => String(s || '').split(/[,|]\s*/).map(x => PO_ID.get(x.trim())).filter(Boolean);
export const zadaniaTxt = b => b.zadania || '';
// Szczegóły bloku: wskazówka, kryterium, pytanie, klucz, zakres KNF, powiązane bloki, materiały
export function szczegoly(b, ctx, { zadania = true } = {}) {
  const o = cz(b), t = taskParts(Object.fromEntries(['wskazowka', 'kryterium_ukonczenia', 'pytanie_kontrolne', 'odsylacze_do_materialow'].map(k => [k, b[k]]))), mat = t.find(x => x.links), tx = t.filter(x => x.text);
  const lista = (n, l) => l.length > 0 && h('div', {}, h('dt', {}, n), h('dd', {}, h('ul', { class: 'pow' }, l.map(x => h('li', {}, h('b', {}, x.id), ' ', nb(x.temat))))));
  const knf = b.egzamin === 'MPW' ? [b.knf && `KNF ${b.knf}`, obszar(b).replace(/^KNF [\d.]+ — /, '')].filter(Boolean).join(', ') : [obszar(b), b.lm_2027].filter(Boolean).join(', ');
  return h('dl', { class: 'opis' },
    zadania && b.zadania && h('div', {}, h('dt', {}, 'Zadania'), h('dd', {}, nb(b.zadania))),
    tx.map(x => h('div', {}, h('dt', {}, x.label), h('dd', {}, nb(x.text)))),
    b.klucz && !/^Rozwiązania \/ T/.test(b.klucz) && h('div', {}, h('dt', {}, 'Klucz'), h('dd', {}, rozwin('Pokaż odpowiedź', false, h('p', {}, nb(b.klucz))))),
    knf && h('div', {}, h('dt', {}, b.egzamin === 'MPW' ? 'Zakres KNF' : 'Dział'), h('dd', {}, nb(knf))),
    o.minEgz > 0 && h('div', {}, h('dt', {}, 'Czas egzaminacyjny'), h('dd', {}, `${fmt(o.minEgz, 1)} min na ${pytan(b.liczba_pytan)}`)),
    b.pytania_powtorkowe && h('div', {}, h('dt', {}, 'Powtórkowe'), h('dd', {}, nb(String(b.pytania_powtorkowe)))),
    lista('Wraca do', blokiPo(b.powroty)), lista('Opiera się na', blokiPo(b.zaleznosci)),
    h('div', {}, h('dt', {}, 'Plan'), h('dd', {}, `${b.id}, ${tryb(b).toLowerCase()}, ${b.kategoria}, etap „${b.etap}”${b.priorytet === 'HIGH' ? ', wysoki priorytet' : ''}`)),
    mat && h('div', {}, h('dt', {}, 'Materiały'), h('dd', {}, h('ul', { class: 'mat' }, mat.links.map(l => h('li', {}, l.href ? h('a', { href: l.href, target: '_blank', rel: 'noopener', title: l.title }, l.label, znak('link', 16)) : h('span', { title: l.title }, l.label)))))));
}

// Składniki posiłku z gramaturą. Etykieta z planu bywa samą liczbą (gramy) albo opisem („1 szt. (150 g)”)
// Sama liczba albo „120 (1 szt.)” to gramy (albo mililitry): jednostka z planu trafia przy liczbie
export const ilosc = i => String(i.label || '').trim().replace(/^(\d+(?:[.,]\d+)?)(?=$| \()/, (m, n) => `${n.replace('.', ',')}\u00a0${i.use?.unit === 'ml' ? 'ml' : 'g'}`).replace(/(\d)\.(\d)/g, '$1,$2');
export const makro = (x, d = 0) => [['B', x.p], ['W', x.c], ['T', x.f]].map(([k, v]) => h('span', {}, h('i', {}, k), fmt(v, d)));
export const skladnikiTxt = m => m.items.map(i => `${i.name} ${ilosc(i)}`).join(', ');
export function skladniki(m, { makra = true, duze = false, znaki = false } = {}) {
  return h('ul', { class: `skl${duze ? ' is-duze' : ''}${znaki ? ' is-zn' : ''}`, 'data-dz': 'jed' }, m.items.map((i, j) => h('li', {}, h('span', {}, znaki && i.kcal > 0 && h('i', { class: `wz-k w${j % 6}`, 'aria-hidden': 'true' }), nb(i.name)), h('b', {}, ilosc(i)), makra && h('small', {}, `${fmt(i.kcal)} kcal`))));
}
// Dawki: kafel odhaczenia, nazwa, ilość, warunki
export const wzieta = (ctx, w, d = ctx.date) => doseDone(ctx.store.state.settings, d, w);
export function wez(ctx, l, d = ctx.date) { const on = !l.every(w => wzieta(ctx, w, d)); ctx.store.recordMany(l.map(w => ['setting', { key: doseKey(d, w), value: on }])); ctx.odswiez(); ctx.flash(on ? `${l.length === 1 ? nazwaDawki(l[0]) : `${l.length} ${plural(l.length, 'dawka', 'dawki', 'dawek')}`}: przyjęte` : 'Odhaczenie cofnięte', () => { ctx.store.recordMany(l.map(w => ['setting', { key: doseKey(d, w), value: !on }])); ctx.odswiez(); }); }
export const nazwaDawki = w => w.name || SRC.supplements.supplements[w.supp]?.name || catalogById[w.supp]?.name || w.supp;
export const dawkiTxt = l => l.map(w => `${nazwaDawki(w)} ${w.label}`).join(', ');
export function dawkiLista(ctx, l, { forma = false, d = ctx.date } = {}) {
  return h('ul', { class: 'dawki' }, l.map(w => { const on = wzieta(ctx, w, d), s = SRC.supplements.supplements[w.supp]; return h('li', { class: on ? 'is-ok' : '' },
    kafel({ on, label: `${nazwaDawki(w)} ${w.label}, ${w.time}`, zn: 'suplementy', dz: 'daw', onclick: () => wez(ctx, [w], d) }),
    h('div', {}, h('b', {}, nazwaDawki(w)), forma && s?.form && h('span', {}, nb(s.form)), w.note && h('i', {}, nb(w.note))), h('strong', {}, w.label)); }));
}
// Parametry ćwiczenia jako odczyty
export function parametry(e, { duze = false } = {}) {
  const q = spec(e), p = (k, v, c = '') => v && v !== '—' && h('div', { class: c }, h('dt', {}, k), h('dd', {}, v));
  return h('dl', { class: `par${duze ? ' is-duze' : ''}` }, h('div', { class: 'g1' }, h('dt', {}, 'Serie × powtórzenia'), h('dd', {}, `${e.seriesToday} × ${q.reps}`)), p('RIR', q.rir), p('Przerwa', q.rest), p('Zakres ruchu', q.range), p('Progresja i uwagi', q.prog, 'sz'));
}
export const podpisDz = dz => DZ[dz]?.[0] || '';
export { guzik, stron, pytan, fmt };
