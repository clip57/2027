// Więcej: spis modułów jako pola koloru z bieżącą wartością każdego z nich oraz Dane, Ustawienia i spis informacji
import { h, s, znak, fmt, plural, nb, ile, dzienData, zakladki, guzik } from './kit.js';
import { vh, pole, badacz, wybor } from './moduly.js';
import { sygnal, stuk } from './dzwiek.js';
import { kapsulki, wiezeKart, promienie, termometr, teren, pisanie, dziennik28, dzienNoc, nieboTeraz } from './sceny.js';
import { kalendarz, paskiDni, godziny14 } from './kalendarz.js';
import { pielegnacja, skrotPiel } from './pielegnacja.js';
import { rekompozycja, bezpieczenstwo } from './wiedza.js';
import { spis } from './spis.js';
import { sylwetka } from './sylwetka.js';
import { krokiDnia } from './dieta.js';
import { wzieta } from './czesci.js';
import { moduleData } from '#app/core/module-data.js';
import { restock } from './zapas-skrot.js';
import { addDays, diffDays } from '#app/core/dates.js';

const WID = { kalendarz, pielegnacja, rekompozycja, bezpieczenstwo, dane, ustawienia, spis };
export function wiecej(root, ctx) {
  const w = ctx.par.w; if (WID[w]) return WID[w](root, ctx);
  const d = ctx.dzien, go = (m, p) => () => ctx.go(m, p), D = d.doses || [], dk = D.filter(x => wzieta(ctx, x)).length, nd = D.find(x => !wzieta(ctx, x) && x.time > ctx.hhmm), P = skrotPiel(ctx), F = krokiDnia(ctx, ctx.date).flatMap(f => f.karty).flatMap(k => k.kroki), fk = F.filter(x => x.ok).length, Z = restock(ctx), pr = ctx.praca(), godz14 = godziny14(ctx), S = moduleData('safety'), R = moduleData('rekomp');
  const pas = (dz, zn, n, wart, opis, rys, kl, cls = '', f = .5) => h('button', { type: 'button', class: `sm ${cls}`, 'data-dz': dz, style: { '--f': f, ...(cls === 'is-kal' ? nieboTeraz(ctx) : {}) }, onclick: kl }, h('span', { class: 'sm-z' }, znak(zn, 24), h('b', {}, n)), h('span', { class: 'sm-r', 'aria-hidden': 'true' }, rys), h('strong', {}, wart), h('span', { class: 'sm-o' }, opis));
  root.append(vh('Więcej'), h('div', { class: 'sm-g' },
    pas('neu', 'kalendarz', 'Kalendarz', `${fmt(godz14, 0)} h`, 'nauki, pisania i studiów w ciągu 14\u00a0dni', paskiDni(ctx), go('wiecej', { w: 'kalendarz' }), 'is-kal', .036),
    D.length > 0 && pas('daw', 'suplementy', 'Suplementy', `${dk} z ${D.length}`, nd ? `następne o ${nd.time}` : 'na dziś komplet', kapsulki(D.length, dk), go('dieta', { w: 'suplementy' }), '', (dk + .5) / D.length),
    pas('daw', 'pielegnacja', 'Pielęgnacja', `${P.p.done} z ${P.p.total}`, P.nast ? nb(P.nast.text) : 'na dziś komplet', kapsulki(P.p.total, P.p.done), go('wiecej', { w: 'pielegnacja' }), '', P.p.total ? (P.p.done + .5) / P.p.total : .5),
    pas('jed', 'zapasy', 'Zapasy', `${Z.ile} do kupienia`, `zakupy ${dzienData(Z.data)}, ${Z.od}${Z.pilne ? `, ${Z.pilne} pilne` : ''}`, promienie(ctx), go('dieta', { w: 'zapasy' }), '', .02),
    F.length > 0 && pas('jed', 'mealprep', 'Meal prep', `${fk} z ${F.length}`, 'kroków przygotowania dziś', wiezeKart(ctx), go('dieta', { w: 'mealprep' }), '', fk / F.length),
    pas('jed', 'bezpieczenstwo', 'Bezpieczeństwo żywności', ile(S.rows.length, 'produkt', 'produkty', 'produktów'), 'limity przechowywania i poradnik', termometr(), go('wiecej', { w: 'bezpieczenstwo' }), 'is-temp', .9),
    pas('tre', 'rekompozycja', 'Plan rekompozycji', `Faza ${d.phase ?? 0}`, `${R.sections.length} sekcje: dieta, trening, sen, monitoring`, teren(ctx), go('wiecej', { w: 'rekompozycja' }), '', .12),
    pas('pra', 'pisanie', 'Praca dyplomowa', `${fmt(Math.floor(pr.razem))} h`, `w planie, obrona za ${ile(diffDays(ctx.date, '2027-06-21'), 'dzień', 'dni', 'dni')}`, pisanie(ctx), go('nauka', { plan: 'pra' }), 'is-szer', .72),
    pas('neu', 'dane', 'Dane i synchronizacja', 'bez zmian', 'plik, chmura, kopie, diagnostyka', dziennik28(ctx), go('wiecej', { w: 'dane' }), '', .98),
    pas('neu', 'ustawienia', 'Ustawienia', ctx.wyborMotywu ? (ctx.motyw === 'light' ? 'Jasny' : 'Ciemny') : 'Systemowy', 'motyw, tekst, dźwięk, ekran startowy', dzienNoc(ctx.date), go('wiecej', { w: 'ustawienia' }), 'is-noc')));
}
const NAZWY = { 'mpw.done': ['Bloki MPW', 'mpw'], 'cfa.done': ['Bloki CFA', 'cfa'], 'train.set': ['Serie treningu', 'tre'], 'train.session': ['Sesje treningu', 'tre'], setting: ['Dawki i odhaczenia', 'daw'], 'inv.count': ['Stany zapasów', 'jed'], 'prep.step': ['Kroki meal prepu', 'jed'], 'care.def': ['Plan pielęgnacji', 'daw'], 'care.done': ['Kroki pielęgnacji', 'daw'], 'mpw.err.put': ['Błędy MPW', 'mpw'], 'cfa.err.put': ['Błędy CFA', 'cfa'] };
function dane(root, ctx) {
  const E = ctx.store.events, m = {}; for (const e of E) m[e.t] = (m[e.t] || 0) + 1; const L = Object.entries(m).sort((a, b) => b[1] - a[1]), mx = L[0]?.[1] || 1;
  const F = [['Synchronizacja w chmurze', 'automatyczna, z odliczaniem i przyciskiem „Synchronizuj teraz”'], ['Plik synchronizacji', 'eksport i import z podglądem, bez zdublowanych wpisów'], ['Kopie automatyczne', 'lista kopii i przywracanie'], ['Aktualizacja aplikacji', 'tylko za Twoją zgodą, przycisk „Nowa wersja”'], ['Kontrola stanów magazynu', 'zaznaczanie pozycji i zbiorcza poprawka'], ['Przypomnienia w kalendarzu', 'plik z wydarzeniami'], ['Pliki prywatne', 'dawki, pielęgnacja i pakiet z sekcjami planu'], ['Diagnostyka i dziennik błędów', 'liczniki zdarzeń, ostatnie błędy']];
  const DN = {}; for (const e of E) { const x = e.at.slice(0, 10); DN[x] = (DN[x] || 0) + 1; } const n = Math.min(60, diffDays('2026-11-24', ctx.date) + 1), V = Array.from({ length: n }, (_, i) => { const x = addDays(ctx.date, i - n + 1); return [x, DN[x] || 0]; }), mx2 = Math.max(...V.map(x => x[1]), 1), H = 110;
  const kol = V.map(([, v], i) => s('rect', { x: i * 10 + 1, y: (H - v / mx2 * H).toFixed(1), width: 8, height: (v / mx2 * H).toFixed(1), rx: 1.5, class: 'pn on' })), sv = s('svg', { viewBox: `0 0 ${n * 10} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, kol);
  root.append(pole({ dz: 'neu', nazwa: 'Dane i synchronizacja', piv: h('h2', { class: 'mp-n' }, 'Dane i synchronizacja'), f: .97, t: fmt(E.length), jed: plural(E.length, 'zdarzenie', 'zdarzenia', 'zdarzeń'), id: [h('strong', {}, 'Dane przykładowe'), h('span', {}, 'tylko w pamięci tej strony')],
    srodek: badacz(sv, { label: 'Zapisy dzień po dniu', n, start: n - 1, cls: 'is-pn', opis: i => [i === n - 1 ? 'Dziś' : dzienData(V[i][0]), ile(V[i][1], 'zapis', 'zapisy', 'zapisów')], wyb: i => kol.forEach((e, j) => e.classList.toggle('is-w', j === i)) }) }),
    h('div', { class: 'uk-pl' }, h('section', {}, h('h2', {}, 'Dziennik według rodzaju'), h('ul', { class: 'mus-l is-dn' }, L.map(([t, n]) => h('li', { 'data-dz': NAZWY[t]?.[1] || 'neu' }, h('span', {}, NAZWY[t]?.[0] || t), h('i', {}, h('u', { style: { width: `${Math.max(1, n / mx * 100)}%` } })), h('b', {}, fmt(n)))))),
      h('section', {}, h('h2', {}, 'Funkcje modułu'), h('p', { class: 'cichy' }, 'Wszystkie zostają. W prototypie nie działają, bo strona niczego nie zapisuje ani nie wysyła.'), h('ul', { class: 'pi-p' }, F.map(([n, o]) => h('li', {}, h('b', {}, n), h('span', {}, o)))))));
}
// Ustawienia tego urządzenia: każda opcja od razu pokazuje skutek, a nazwa opcji jest jej próbką
function ustawienia(root, ctx) {
  const U = ctx.ust, wiersz = (n, o, ...k) => h('div', { class: 'us' }, h('div', {}, h('h3', {}, n), h('p', {}, o)), h('div', { class: 'us-c' }, k)), op = (n, k, l, cls = '') => zakladki(n, l, U[k], v => ctx.ustaw(k, v), `is-us ${cls}`), wl = [[1, 'Włączony'], [0, 'Wyłączony']];
  const M = ctx.moduly(), miejsce = i => wybor(`Miejsce ${i + 1}`, M, U.pasek[i], v => { const l = [...U.pasek], j = l.indexOf(v); if (j >= 0) l[j] = l[i]; l[i] = v; ctx.ustaw('pasek', l); });
  root.append(h('header', { class: 'kd' }, vh('Ustawienia'), h('h2', { class: 'kd-t' }, 'Ustawienia'), h('p', { class: 'cichy' }, 'Tego urządzenia. Prototyp pamięta je do zamknięcia strony.')), h('div', { class: 'uk-pl is-ust' },
    h('section', {}, h('h2', {}, 'Wygląd'), h('div', { class: 'motywy', role: 'group', 'aria-label': 'Motyw' }, [['dark', 'Ciemny'], ['light', 'Jasny'], [null, 'Systemowy']].map(([k, n]) => h('button', { type: 'button', class: `mot is-${k || 'sys'}`, 'aria-pressed': String((ctx.wyborMotywu || null) === k), onclick: () => ctx.ustawMotyw(k) }, h('span', { 'aria-hidden': 'true' }, sylwetka(ctx, ctx.dzien, { a: 435, b: 1350, litery: false }), h('i', {}), h('i', {}), h('i', {})), h('b', {}, n)))),
      wiersz('Rozmiar tekstu', 'Większy powiększa cały interfejs o około 6%.', op('Rozmiar tekstu', 'tekst', [['st', 'Standardowy'], ['wi', 'Większy']], 'is-roz')),
      wiersz('Odstępy', 'Zwarte mieszczą więcej wierszy planu na ekranie.', op('Odstępy', 'gest', [['wy', 'Wygodne'], ['zw', 'Zwarte']], 'is-gest')),
      wiersz('Ruch', 'Spokojny wyłącza przejścia i rozbłyski. Ustawienie systemu działa niezależnie.', op('Ruch', 'ruch', [['pe', 'Pełny'], ['og', 'Spokojny']])),
      h('p', { class: 'cichy us-n' }, 'W aplikacji będzie tu też przełącznik „obecny wygląd / Horyzont”, osobny na każdym urządzeniu. Akcent i głęboka czerń zostają w obecnym wyglądzie; w Horyzoncie kolor oznacza dziedzinę.')),
    h('section', {}, h('h2', {}, 'Zachowanie'),
      wiersz('Sygnał minutników', 'Koniec przerwy w treningu, minutnika meal prep i odczekania w pielęgnacji.', op('Sygnał minutników', 'syg', wl), guzik('Sprawdź', () => sygnal(), { zn: 'dzwiek', cls: 'is-cicho is-m' })),
      wiersz('Dźwięk odhaczania', 'Krótki stuk przy odhaczeniu bloku, serii albo dawki.', op('Dźwięk odhaczania', 'stuk', wl), guzik('Sprawdź', () => stuk(), { zn: 'dzwiek', cls: 'is-cicho is-m' })),
      wiersz('Ekran startowy', 'Moduł otwierany przy uruchomieniu aplikacji.', wybor('Moduł', [['dzis', 'Dziś'], ...M], U.start, v => ctx.ustaw('start', v))),
      wiersz('Dolny pasek', 'Trzy miejsca między „Dziś” a „Więcej” na telefonie. Zmiana widoczna od razu.', h('div', { class: 'us-p' }, [0, 1, 2].map(miejsce))))));
}
