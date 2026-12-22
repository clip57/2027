// Nauka: MPW, CFA i praca dyplomowa. Pole koloru z mapą wszystkich bloków do egzaminu, niżej dzień, zaległe, harmonogram, kalendarz, błędy, plan.
import { niebo17 } from './sceny.js';
import { h, s, add, znak, fmt, plural, nb, ile, bloki, czas, guzik, okragly, zakladki, dataKrotka, dzienData, min0, zIlu, rozwin } from './kit.js';
import { pole, badacz, pasekWiersz, szukajka, wybor, pole1, krzywa, lit, okno } from './moduly.js';
import { PLANY, zrobiony, zalegly, planOf, cz, tryb, ileTxt, obszar, nazwaZr, przelacz, czytanie, odczytLista, szczegoly } from './czesci.js';
import { wierszBloku } from './wiersz.js';
import { plytaNauki, pora } from './plyta.js';
import { rokDane } from './rok.js';
import { SRC, mpwByDay, cfaByDay } from '#app/core/data.js';
import { odczyt, zZakresu } from './odczyt.js';
import { completionDates, tempo } from '#app/core/calc/tempo.js';
import { mondayOf } from '#app/core/calc/week.js';
import { addDays, diffDays, dayName, dayShort, shortDate, longDate, weekday, parse } from '#app/core/dates.js';

const DNI = { mpw: mpwByDay, cfa: cfaByDay }, KINDS = ['wiedza', 'interpretacja', 'obliczenie', 'kalkulator', 'pośpiech', 'zgadywanie', 'zmiana odpowiedzi'];
const domyslny = d => (d <= SRC.mpw.exam ? 'mpw' : d <= SRC.cfa.exam ? 'cfa' : 'pra');
const MIES = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const minBl = l => l.reduce((a, b) => a + (+b.minuty || 53), 0), stronBl = l => l.reduce((a, b) => a + (+b.liczba_stron || 0), 0);

export function nauka(root, ctx) {
  const id = ctx.par.plan || domyslny(ctx.date), ust = p => ctx.go('nauka', { ...ctx.par, ...p }, true), idz = p => ctx.go('nauka', { plan: id === domyslny(ctx.date) ? null : id, ...p }, true);
  const piv = zakladki('Plan', [['mpw', 'MPW'], ['cfa', 'CFA'], ['pra', 'Praca dyplomowa']], id, k => ctx.go('nauka', { plan: k === domyslny(ctx.date) ? null : k }, true), 'is-duze');
  if (id === 'pra') return pisanie(root, ctx, piv);
  const P = PLANY[id], B = P.bloki, w = ctx.par.w || 'dzien', zr = B.filter(b => zrobiony(ctx, b)), zal = B.filter(b => b.data < ctx.date && !zrobiony(ctx, b)), dni = Math.max(0, diffDays(ctx.date, P.egz));
  const tm = tempo({ dates: completionDates(ctx.store.events, P.typ, ctx.store.state[P.zb]), total: B.length, doneCount: zr.length, today: ctx.date, planEnd: P.D.stat.end });
  const bl = (ctx.store.state[P.bl] || []), o14 = B.filter(b => b.data < ctx.date && b.data >= addDays(ctx.date, -14)), z14 = o14.filter(b => zrobiony(ctx, b)).length;
  const waski = ctx.szer < 1000, nx = waski && w === 'dzien' && (!ctx.par.d || ctx.par.d === ctx.date) ? najblizszy(ctx, id) : null, o = nx && cz(nx), dzisNx = nx?.data === ctx.date;
  const wid = zakladki('Widok', [['dzien', 'Dzień'], ['zalegle', 'Zaległe', zal.length || null], ['harmonogram', 'Harmonogram'], ['kalendarz', 'Kalendarz'], ['bledy', 'Błędy', bl.length || null], ['plan', 'Plan']], w, k => idz({ w: k === 'dzien' ? null : k }));
  root.append(pole({ dz: id, nazwa: `Nauka ${P.nazwa}`, piv, wid: waski ? wid : null, t: String(dni), jed: plural(dni, 'dzień', 'dni', 'dni'), id: [h('strong', {}, `Egzamin ${P.nazwa}`), h('span', {}, `${dayShort(P.egz)} ${shortDate(P.egz)}.${P.egz.slice(0, 4)}${P.godz ? `, ${P.godz}` : ''}`), h('span', {}, P.fakty)],
    tytul: nx?.temat, pod: nx && [h('b', {}, !dzisNx ? `${dzienData(nx.data)}, ${nx.godz.slice(0, 5)}` : nx.godz.slice(0, 5) <= ctx.hhmm ? `Teraz, do ${nx.godz.slice(6, 11)}` : `Dziś, ${nx.godz.slice(0, 5)}`), `, blok ${nx.blok}, ${tryb(nx).toLowerCase()}${ileTxt(nx) ? `, ${ileTxt(nx)}` : ''}`],
    o: nx && czytanie(nx, ctx, { zwin: true }), r: nx && rozwin('Zadania, wskazówka, kryterium', false, szczegoly(nx, ctx)), a: nx && [dzisNx ? guzik('Blok wykonany', () => przelacz(ctx, nx), { zn: 'ptaszek' }) : guzik(`Zobacz ${dzienData(nx.data)}`, () => idz({ d: nx.data }), { zn: 'prawo' }), dzisNx && okragly('skup', 'Tryb skupienia', () => ctx.go('skupienie', { b: nx.id }))],
    srodek: panorama(ctx, P, d => idz({ d: d === ctx.date ? null : d })), f: miejsce(P, ctx.date),
    fakty: [['Bloki', `${zr.length} z ${B.length}`], ['Godziny', `${fmt(minBl(zr) / 60, 1)} z ${fmt(P.D.stat.godziny, 1)} h`], ['Zaległe', String(zal.length), zal.length ? `${fmt(minBl(zal) / 60, 1)} h` : 'na bieżąco'], o14.length ? ['Realizacja, 14 dni', `${Math.round(z14 / o14.length * 100)}%`, `${z14} z ${zIlu(o14.length, 'bloku', 'bloków')}`] : ['Do końca planu', `${fmt(tm.need, 1)}`, 'bloku dziennie']], cls: w === 'dzien' ? '' : 'is-skrot' }));
  if (!waski) root.append(h('div', { class: 'mz' }, wid));
  ({ dzien: widokDnia, zalegle, harmonogram, kalendarz, bledy, plan })[w](root, ctx, { P, id, B, zr, zal, tm, idz, ust, bl });
}
// Trwający albo najbliższy niewykonany blok: na telefonie od razu w nagłówku, ze stronami i przyciskiem (na szerokim ekranie pełny opis stoi obok listy)
function najblizszy(ctx, id) {
  const by = DNI[id], wol = (d, od = '') => (by[d] || []).filter(b => !zrobiony(ctx, b) && b.godz.slice(6, 11) > od).sort((a, b) => (a.godz < b.godz ? -1 : 1))[0];
  return wol(ctx.date, ctx.hhmm) || wol(Object.keys(by).filter(d => d > ctx.date).sort().find(d => wol(d))) || null;
}
// Dzisiejsze miejsce na osi od pierwszego bloku do egzaminu
const miejsce = (P, d) => { const od = P.bloki[0].data, n = diffDays(od, P.egz) + 1; return (Math.max(0, Math.min(n - 1, diffDays(od, d))) + .5) / n; };
// Mapa planu: każdy blok to komórka, każdy dzień kolumna na linii horyzontu, egzamin na prawym końcu
function panorama(ctx, P, klik) {
  const od = P.bloki[0].data, n = diffDays(od, P.egz) + 1, by = DNI[P.id], mx = Math.max(...Object.values(by).map(l => l.length)), W = n * 10, K = ctx.szer >= 1000 ? 13 : 10, H = mx * K + 14, iD = Math.max(0, Math.min(n - 1, diffDays(od, ctx.date)));
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'aria-hidden': 'true' }), D = Array.from({ length: n }, (_, i) => addDays(od, i));
  D.forEach((d, i) => (by[d] || []).forEach((b, j) => svg.append(s('rect', { x: i * 10 + 1, y: H - (j + 1) * K, width: 8, height: K - 2, class: `pn${zrobiony(ctx, b) ? ' on' : zalegly(ctx, b) ? ' zal' : ''}` }))));
  for (const x of P.D.mockCFA) { const i = D.indexOf(x), l = (by[x] || []).length; if (i >= 0) svg.append(s('rect', { x: i * 10 + 1, y: H - l * K - 6, width: 8, height: 4, class: 'pn-a' })); }
  svg.append(s('rect', { x: (n - 1) * 10 + 1, y: 0, width: 8, height: H, class: 'pn on' }), s('rect', { x: iD * 10 - 1, y: 0, width: 3, height: H, class: 'pn-t' }));
  const zn = s('rect', { y: 0, width: 10, height: H, class: 'pn-z' }); svg.append(zn);
  const el = badacz(svg, { label: `Bloki ${P.nazwa} do egzaminu, dzień po dniu`, n, start: iD, cls: 'is-pn', klik: i => klik(D[i]), wyb: i => zn.setAttribute('x', i * 10), opis: i => { const d = D[i], l = by[d] || []; return lit([d === ctx.date ? `Dziś, ${shortDate(d)}` : dzienData(d), d === P.egz ? `egzamin ${P.nazwa}` : l.length ? `${bloki(l.length)}, wykonane ${l.filter(b => zrobiony(ctx, b)).length}` : 'bez bloków', P.D.mockCFA.includes(d) && (P.id === 'mpw' ? `arkusz z ${P.D.simTest[d]}` : 'arkusz LES')]); } });
  add(el, h('p', { class: 'leg' }, h('span', {}, h('i', { class: 'on' }), 'wykonane'), h('span', {}, h('i', {}), 'zaplanowane'), h('span', {}, h('i', { class: 'zal' }), 'zaległe'), h('span', {}, h('i', { class: 'a' }), 'arkusz')));
  return el;
}
// Dzień: lista bloków, na szerokim ekranie obok pełny opis wybranego
function widokDnia(root, ctx, { P, idz, id }) {
  const by = DNI[id], d = ctx.par.d || ctx.date, l = (by[d] || []).slice().sort((a, b) => (a.godz < b.godz ? -1 : 1)), szer = ctx.szer >= 1000, zr = l.filter(b => zrobiony(ctx, b)).length;
  const ter = l.find(b => d === ctx.date && !zrobiony(ctx, b) && b.godz.slice(6, 11) > ctx.hhmm), wyb = l.find(b => b.id === ctx.par.b) || ter || l.find(b => !zrobiony(ctx, b)) || l[0];
  const dalej = Object.keys(by).filter(x => x > d).sort()[0], ustD = x => idz({ d: x === ctx.date ? null : x });
  const nagl = h('div', { class: 'dn' }, h('h2', {}, d === ctx.date ? 'Dziś' : dayName(d), h('span', {}, longDate(d).replace(/ \d{4}$/, ''))), h('div', { class: 'hz-n' }, okragly('lewo', 'Poprzedni dzień', () => ustD(addDays(d, -1))), okragly('prawo', 'Następny dzień', () => ustD(addDays(d, 1)))));
  const T = P.typ, wsz = v => { ctx.store.recordMany(l.filter(b => zrobiony(ctx, b) !== v).map(b => [T, { block: b.nr, done: v, plan: P.w }])); ctx.odswiez(); ctx.flash(v ? 'Cały dzień oznaczony jako wykonany' : 'Odhaczenia dnia wyczyszczone'); };
  const lista = h('section', { class: 'nl-l' }, nagl, l.length ? h('p', { class: 'cichy' }, `${zr} z ${zIlu(l.length, 'bloku', 'bloków')}, ${czas(minBl(l))}${stronBl(l) ? `, ${ile(stronBl(l), 'strona', 'strony', 'stron')}` : ''}`) : h('p', { class: 'cichy' }, d > P.D.stat.end || d < P.D.stat.start ? 'Poza planem.' : 'Dzień bez bloków w tym planie.'),
    h('div', { class: 'wrs' }, l.map(b => wierszBloku(b, ctx, { teraz: d === ctx.date && b.godz.slice(0, 5) <= ctx.hhmm && b.godz.slice(6, 11) > ctx.hhmm, wybierz: szer ? () => idz({ d: ctx.par.d, b: b.id }) : null, wybrany: szer && b === wyb }))),
    l.length > 0 && h('div', { class: 'rz' }, zr < l.length && guzik('Oznacz cały dzień', () => wsz(true), { cls: 'is-cicho is-m', zn: 'ptaszek' }), zr > 0 && guzik('Wyczyść dzień', () => wsz(false), { cls: 'is-cicho is-m' })),
    dalej && h('section', { class: 'nast' }, h('h3', {}, `Następny dzień z blokami: ${dzienData(dalej)}`), h('p', { class: 'cichy' }, by[dalej].map(b => `${b.blok}: ${b.temat}`).join(', ')), guzik('Otwórz', () => ustD(dalej), { cls: 'is-cicho is-m', zn: 'prawo' })));
  root.append(h('div', { class: `uk-n${szer && wyb ? ' is-2' : ''}` }, lista, szer && wyb && h('aside', { class: 'nl-p', 'aria-label': 'Wybrany blok' }, plytaNauki({ b: wyb, dz: id, dawki: [] }, ctx, pora(wyb.godz.slice(0, 5), wyb.godz.slice(6, 11), wyb === ter && wyb.godz.slice(0, 5) <= ctx.hhmm ? min0(wyb.godz.slice(6, 11)) - ctx.t : null), 'is-kol'))));
}
function zalegle(root, ctx, { zal, tm, P }) {
  const d = zal.reduce((m, b) => ((m[b.data] ||= []).push(b), m), {});
  root.append(h('div', { class: 'uk-n' }, h('section', { class: 'nl-l' }, h('h2', {}, zal.length ? `Do nadrobienia: ${bloki(zal.length)}` : 'Nic zaległego'),
    zal.length > 0 && h('p', { class: 'cichy' }, nb(`${czas(minBl(zal))}${stronBl(zal) ? `, ${ile(stronBl(zal), 'strona', 'strony', 'stron')}` : ''}. Od najstarszych.${tm.ok && !tm.finished ? ` Twoje tempo z ostatnich ${tm.span} dni to ${fmt(tm.rate, 1)} bloku dziennie, plan wymaga ${fmt(tm.need, 1)}.` : ''}`)),
    Object.entries(d).map(([k, l]) => h('section', { class: 'hd' }, h('h3', {}, dzienData(k), h('span', {}, bloki(l.length))), h('div', { class: 'wrs' }, l.map(b => wierszBloku(b, ctx))))))));
}
// Eksport strony oddaje cały harmonogram, nie tylko narysowane tygodnie
export const eksportBlokow = ctx => { const P = PLANY[ctx.par.plan] || PLANY[domyslny(ctx.date)]; return P.bloki.map(b => ({ Data: b.data, Godziny: b.godz, Blok: b.blok, Temat: b.temat, Materiał: b.do_przeczytania || '', Ilość: ileTxt(b), Stan: zrobiony(ctx, b) ? 'wykonany' : zalegly(ctx, b) ? 'zaległy' : 'zaplanowany' })); };
// Harmonogram: od bieżącego tygodnia, minione na żądanie. Filtry i szukanie działają bez przerysowania strony.
const hf = { q: '', kat: '', tr: '', st: '' }; const ILE0 = () => (innerWidth < 1000 ? 1 : 2); let ileT = ILE0(), zMin = false;
function harmonogram(root, ctx, { B, P, id }) {
  const box = h('div', { class: 'hl', id: 'harm' }), info = h('p', { class: 'cichy', 'aria-live': 'polite' }), by = DNI[id];
  const rys = () => {
    const q = hf.q.trim().toLowerCase(), f = B.filter(b => (!hf.kat || b.kategoria === hf.kat) && (!hf.tr || b.tryb === hf.tr) && (!hf.st || (hf.st === 'todo' ? !zrobiony(ctx, b) : hf.st === 'ok' ? zrobiony(ctx, b) : b.data < ctx.date && !zrobiony(ctx, b))) && (!q || `${b.temat} ${b.zrodlo} ${b.material} ${b.zakres} ${b.knf} ${b.data} ${shortDate(b.data)} ${b.id}`.toLowerCase().includes(q)));
    const szukam = q || hf.kat || hf.tr || hf.st, tyg = {}; for (const b of f) (tyg[mondayOf(b.data)] ||= []).push(b);
    let K = Object.keys(tyg).sort(); const min = K.filter(k => addDays(k, 6) < ctx.date); if (!szukam && !zMin) K = K.filter(k => addDays(k, 6) >= ctx.date); const cale = K.length; K = K.slice(0, ileT);
    info.textContent = `${bloki(f.length)}, ${fmt(minBl(f) / 60, 1)} h${stronBl(f) ? `, ${ile(stronBl(f), 'strona', 'strony', 'stron')}` : ''}`;
    box.replaceChildren(...lit([!szukam && min.length > 0 && !zMin && guzik(`Pokaż minione tygodnie: ${min.length}`, () => { zMin = true; rys(); }, { cls: 'is-cicho is-m', zn: 'lewo' }),
      ...K.map(k => { const l = tyg[k], dn = {}; for (const b of l) (dn[b.data] ||= []).push(b); return h('section', { class: 'ht' }, h('h2', {}, `${shortDate(k)}–${shortDate(addDays(k, 6))}`, h('span', {}, `${l.filter(b => zrobiony(ctx, b)).length} z ${zIlu(l.length, 'bloku', 'bloków')}`)),
        Object.entries(dn).map(([d, x]) => h('section', { class: `hd${d === ctx.date ? ' is-dzis' : ''}` }, h('h3', {}, `${dayName(d)} ${shortDate(d)}`, h('span', {}, `${bloki(x.length)}, ${czas(minBl(x))}`)), h('div', { class: 'wrs' }, x.map(b => wierszBloku(b, ctx)))))); }),
      cale > ileT && guzik(`Pokaż kolejne tygodnie: ${cale - ileT}`, () => { ileT += ILE0() + 1; rys(); }, { cls: 'is-cicho', zn: 'dol' }), !f.length && h('p', { class: 'cichy' }, 'Żaden blok nie spełnia tych warunków.')]));
  };
  const sel = (n, k, l) => wybor(n, [['', 'wszystkie'], ...l], hf[k], v => { hf[k] = v; ileT = ILE0(); rys(); });
  root.append(h('div', { class: 'uk-n' }, h('div', { class: 'filt' }, szukajka('Szukaj w planie', hf.q, v => { hf.q = v; ileT = ILE0(); rys(); }, 'Temat, źródło, strony, KNF, data'), sel('Status', 'st', [['todo', 'do zrobienia'], ['ok', 'wykonane'], ['zal', 'zaległe']]), sel('Kategoria', 'kat', Object.keys(P.D.stat.kat).map(k => [k, k])), sel('Tryb', 'tr', Object.keys(P.D.stat.tryb).map(k => [k, tryb({ tryb: k })])), info), box));
  rys();
}
function kalendarz(root, ctx, { P, id, idz }) {
  const by = DNI[id], mies = [...new Set([...Object.keys(by).map(d => d.slice(0, 7)), P.egz.slice(0, 7)])].sort(), wd = ctx.par.d || ctx.date, l = by[wd] || [], ten = ctx.date.slice(0, 7), min = ctx.par.mm || wd.slice(0, 7) < ten || P.egz.slice(0, 7) < ten ? [] : mies.filter(m => m < ten);
  const siatka = ym => { const [y, m] = ym.split('-').map(Number), n = new Date(y, m, 0).getDate(), k = [...Array(weekday(`${ym}-01`) - 1)].map(() => h('span', {}));
    for (let i = 1; i <= n; i++) { const d = `${ym}-${String(i).padStart(2, '0')}`, x = by[d] || [], z = x.filter(b => zrobiony(ctx, b)).length, eg = d === P.egz, ar = P.D.mockCFA.includes(d);
      k.push(x.length || eg ? h('button', { type: 'button', class: `kl${d === ctx.date ? ' is-dzis' : ''}${eg ? ' is-egz' : ''}`, 'aria-pressed': String(d === wd), 'aria-label': `${longDate(d)}: ${eg ? 'egzamin' : `${bloki(x.length)}, wykonane ${z}`}${ar ? ', arkusz' : ''}`, style: niebo17(d), onclick: () => idz({ w: 'kalendarz', d }) }, h('b', {}, String(i)), eg ? h('em', {}, 'egz.') : h('span', { class: 'kl-b' }, x.map(b => h('i', { class: zrobiony(ctx, b) ? 'on' : zalegly(ctx, b) ? 'zal' : '' }))), ar && h('em', {}, 'arkusz')) : h('span', { class: 'kl is-0' }, h('b', {}, String(i)))); }
    return h('section', { class: 'km' }, h('h2', {}, `${MIES[m - 1]} ${y}`), h('div', { class: 'ks', 'data-dz': id }, ['pn', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'].map(x => h('span', { class: 'ks-h' }, x)), k)); };
  root.append(h('div', { class: 'uk-n is-kal' }, h('div', { class: 'kms' }, min.length > 0 && guzik(`Pokaż minione miesiące: ${min.length}`, () => idz({ w: 'kalendarz', d: ctx.par.d, mm: '1' }), { cls: 'is-cicho is-m', zn: 'lewo' }), mies.filter(m => !min.includes(m)).map(siatka)), h('section', { class: 'kal-d' }, h('h2', {}, dayName(wd), h('span', {}, longDate(wd).replace(/ \d{4}$/, ''))), l.length ? h('div', { class: 'wrs' }, l.map(b => wierszBloku(b, ctx))) : h('p', { class: 'cichy' }, wd === P.egz ? `Egzamin ${P.nazwa}${P.godz ? `, ${P.godz}` : ''}.` : 'Dzień bez bloków w tym planie.'))));
}
function bledy(root, ctx, { bl, P }) {
  const f = { temat: h('input', { type: 'text', placeholder: 'np. standard, artykuł, wzór' }), rodzaj: h('select', {}, KINDS.map(k => h('option', { value: k }, k))), regula: h('textarea', { rows: 3, placeholder: 'Prawidłowa reguła' }) }, T = P.id === 'mpw' ? 'mpw' : 'cfa';
  const dodaj = () => { if (!f.temat.value.trim()) { f.temat.focus(); return ctx.flash('Podaj temat wpisu'); } ctx.store.record(`${T}.err.put`, { id: `n${bl.length}${ctx.t}`, data: { data: ctx.date, temat: f.temat.value.trim(), rodzaj: f.rodzaj.value, regula: f.regula.value.trim() } }); ctx.odswiez(); ctx.flash('Wpis dodany'); };
  const l = bl.slice().sort((a, b) => (a.data < b.data ? 1 : -1)), rodz = KINDS.map(k => [k, l.filter(e => (e.rodzaj || e.blad) === k).length]).filter(x => x[1]);
  root.append(h('div', { class: 'uk-n is-2b' }, h('section', {}, h('h2', {}, l.length ? `Dziennik błędów: ${ile(l.length, 'wpis', 'wpisy', 'wpisów')}` : 'Dziennik błędów jest pusty'), rodz.length > 0 && h('p', { class: 'cichy' }, rodz.map(([k, n]) => `${k} ${n}`).join(', ')),
    h('ul', { class: 'err' }, l.map(e => h('li', { 'data-dz': P.id }, h('p', {}, h('b', {}, nb(e.temat)), h('time', {}, dzienData(e.data))), h('p', {}, h('span', { class: 'kod' }, e.rodzaj || e.blad), e.dzial && ` ${e.dzial}`), (e.regula || e.wniosek) && h('p', { class: 'cichy' }, nb(e.regula || e.wniosek)))))),
    h('section', { class: 'fo' }, h('h2', {}, 'Nowy wpis'), pole1('Temat albo źródło', f.temat), pole1('Rodzaj błędu', f.rodzaj), pole1('Prawidłowa reguła', f.regula), guzik('Dodaj wpis', dodaj, { zn: 'plus' }))));
}
// Obszary KNF bloku lektury: ta sama reguła, którą policzono obszary w planie
export const obszKnf = b => b.tryb !== 'LEKTURA' || !b.knf ? [] : [...new Set(b.knf.split(/\s*[|/,;]\s*/).map(t => t.split('–')[0]).filter(c => /^\d+(\.\d+)*$/.test(c)).map(c => { const p = c.split('.'); return p[0] === '1' && p.length > 1 ? `1.${p[1]}` : p[0]; }))];
// Każde źródło osobno: blok z dwoma aktami liczy się przy obu, strony trafiają do właściwego
let zM = null;
function zrodlaMpw(B) {
  if (zM) return zM; const M = new Map();
  for (const b of B) { const W = odczyt(b).wiersze, wid = new Set(); for (const w of W) { const pdf = w.strony.find(x => x[0] === 'PDF' || x[0] === 'druk'); if (!w.kod && !pdf) continue; const k = w.kod || w.co, z = M.get(k) || { bl: [], str: 0, nazwa: w.kod ? `${w.kod} ${w.pelna || w.co}` : [w.co, w.tytul].filter(Boolean).join(', ') }; z.str += parseInt(w.ile) || (W.length === 1 ? +b.liczba_stron || 0 : zZakresu(pdf?.[1] || '')); if (!wid.has(k)) { wid.add(k); z.bl.push(b); } M.set(k, z); } }
  return (zM = [...M.values()]);
}
function plan(root, ctx, { P, id, B, zr, zal, tm }) {
  const D = P.D, ok = l => l.filter(b => zrobiony(ctx, b)).length, zl = l => l.filter(b => b.data < ctx.date && !zrobiony(ctx, b)).length, zlT = l => (zl(l) ? `, ${ile(zl(l), 'zaległy', 'zaległe', 'zaległych')}` : ''), zakr = l => l[0].data === l.at(-1).data ? shortDate(l[0].data) : `${shortDate(l[0].data)}–${shortDate(l.at(-1).data)}`;
  const dni = [...new Set(B.map(b => b.data))].sort(); let cp = 0, cw = 0; const pl = [], wy = []; dni.forEach(d => { const l = DNI[id][d]; cp += l.length; cw += ok(l); pl.push(cp); wy.push(d <= ctx.date ? cw : null); });
  const iD = Math.max(0, dni.filter(d => d <= ctx.date).length - 1), svg = krzywa({ W: 1000, H: ctx.szer >= 1000 ? 240 : 170, plan: pl, wyk: wy, dz: id, dzis: iD });
  const mia = (n, v, mx, cls) => h('li', { class: `mia ${cls}` }, h('p', {}, h('span', {}, n), h('strong', {}, fmt(v, 1))), h('span', { class: 'mia-p' }, h('i', { style: { width: `${v / mx * 100}%` } })));
  const mx = Math.max(tm.rate || 0, tm.need || 0, .1);
  const grupy = (tytul, l0, klucz = 'gru', k = '') => { const l = l0.filter(Boolean), kl = `pl-${id}-${k}`, skr = k && ctx.szer < 1000 && l.length > 10 && !ctx.otwarte.has(kl); return h('section', { class: klucz }, h('h2', {}, tytul), h('ul', { class: 'pws' }, skr ? l.slice(0, 8) : l), skr && guzik(`Pokaż pozostałe: ${l.length - 8}`, () => { ctx.otwarte.add(kl); ctx.odswiez(); }, { cls: 'is-cicho is-m' })); };
  const etap = h('section', { class: 'eta', 'data-dz': id }, h('h2', {}, 'Etapy'), h('ol', {}, D.etapy.map(e => { const l = B.filter(b => b.etap === e.nazwa), n = diffDays(D.stat.start, D.stat.end) + 1, x = diffDays(D.stat.start, e.od) / n * 100, w = (diffDays(e.od, e.do) + 1) / n * 100, o = ok(l);
    return h('li', { class: e.do < ctx.date ? 'is-min' : e.od <= ctx.date ? 'is-ter' : '' }, h('p', {}, h('b', {}, e.nazwa), h('span', {}, `${e.od === e.do ? shortDate(e.od) : `${shortDate(e.od)}–${shortDate(e.do)}`}, ${o} z ${e.bl}`)), h('span', { class: 'eta-p', 'aria-hidden': 'true' }, h('i', { style: { left: `${x}%`, width: `${Math.max(1.2, w)}%`, '--ok': `${l.length ? o / l.length * 100 : 0}%` } }), h('u', { style: { left: `${diffDays(D.stat.start, ctx.date) / n * 100}%` } }))); })));
  const arkusze = h('section', { class: 'ark' }, h('h2', {}, id === 'mpw' ? 'Arkusze egzaminacyjne' : 'Arkusze LES'), h('ol', {}, D.mockCFA.map(d => { const l = DNI[id][d].filter(b => b.tryb === 'ARKUSZ'), o = ok(l), p = l.reduce((a, b) => a + (+b.liczba_pytan || +b.pytania_mocka || 0), 0); return h('li', { 'data-dz': id }, h('time', {}, dzienData(d)), h('div', {}, h('b', {}, id === 'mpw' ? `Sesja ${D.simTest[d]}` : 'LES 2027'), h('span', {}, `${l.map(b => b.blok).join(', ')}, ${l[0].godz.slice(0, 5)}–${l.at(-1).godz.slice(6, 11)}${p ? `, ${ile(p, 'pytanie', 'pytania', 'pytań')}` : ''}`)), h('strong', {}, o === l.length ? 'wykonany' : d < ctx.date ? 'zaległy' : `za ${ile(diffDays(ctx.date, d), 'dzień', 'dni', 'dni')}`)); })));
  const zrodla = id === 'mpw' ? grupy('Źródła lektury', zrodlaMpw(B).map(z => { const l = z.bl; return pasekWiersz({ dz: id, tytul: z.nazwa, pod: `${ile(z.str, 'strona', 'strony', 'stron')}, ${zakr(l)}${zlT(l)}`, n: l.length, ok: ok(l), zal: zl(l) }); }), 'gru', 'zr')
    : grupy('Działy CFA', D.cfa.map(x => { const l = B.filter(b => b.dzial_cfa === x.kod); return l.length ? pasekWiersz({ dz: id, tytul: `${x.kod} ${x.tytul}`, pod: `${zakr(l)}, ${ile(x.strony, 'strona', 'strony', 'stron')} lektury${zlT(l)}`, n: l.length, ok: ok(l), zal: zl(l) }) : null; }));
  const obsz = id === 'mpw' && grupy('Obszary KNF', D.cfa.map(x => { const kod = x.tytul.match(/^KNF ([\d.]+)/)?.[1], l = B.filter(b => obszKnf(b).includes(kod)); return l.length ? pasekWiersz({ dz: id, tytul: x.tytul.replace(/^KNF ([\d.]+) — /, '$1 '), pod: zakr(l) + zlT(l), n: l.length, ok: ok(l), zal: zl(l) }) : null; }), 'gru', 'ob');
  const kat = (t, o, pole2, naz = k => k) => grupy(t, Object.keys(o).map(k => { const l = B.filter(b => b[pole2] === k); return pasekWiersz({ dz: id, tytul: naz(k), pod: `${fmt(minBl(l) / 60, 1)} h`, n: l.length, ok: ok(l), zal: zl(l) }); }));
  root.append(h('div', { class: 'uk-pl is-os' },
    okno(id, 'Postęp na tle planu', badacz(svg, { label: 'Bloki narastająco', n: dni.length, start: iD, wyb: svg._ust, opis: i => lit([dzienData(dni[i]), `plan ${pl[i]}`, wy[i] != null && `wykonane ${wy[i]}`]) }), { f: (iD + .5) / dni.length, cls: 'is-pas', leg: h('p', { class: 'leg' }, h('span', {}, h('i', { class: 'on' }), 'wykonane'), h('span', {}, h('i', {}), 'plan')) }),
    h('section', { class: 'tem', 'data-dz': id }, h('h2', {}, 'Tempo'), h('p', { class: 'cichy' }, nb(`Plan kończy się ${dayShort(D.stat.end)} ${shortDate(D.stat.end)}. Zostało ${bloki(B.length - zr.length)}, ${fmt(D.stat.godziny - minBl(zr) / 60, 1)} h.${tm.ok ? '' : ' Własne tempo pojawi się po tygodniu odhaczania.'}`)), h('ul', {}, tm.ok && !tm.finished && mia(`Ostatnie ${tm.span} dni, bloków dziennie`, tm.rate, mx, 'is-on'), mia('Potrzebne do końca planu', tm.need, mx, ''))),
    etap, arkusze, zrodla, obsz, kat('Kategorie', D.stat.kat, 'kategoria'), kat('Tryby pracy', D.stat.tryb, 'tryb', k => tryb({ tryb: k }))));
}
// Praca dyplomowa: wszystkie dni pisania z planu, godziny i terminy
function pisanie(root, ctx, piv) {
  const D = rokDane().flatMap(w => w.dni).map(d => ({ d: d.date, l: d.punkty.filter(p => p.dz === 'pra') })).filter(x => x.l.length && x.d >= SRC.cfa.D.stat.start), min = x => x.l.reduce((a, p) => a + p.m1 - p.m0, 0), raz = D.reduce((a, x) => a + min(x), 0), do0 = D.filter(x => x.d < ctx.date).reduce((a, x) => a + min(x), 0), nast = D.find(x => x.d >= ctx.date), obr = '2027-06-21', dn = Math.max(0, diffDays(ctx.date, obr));
  const od = D[0].d, kon = D.at(-1).d, n = diffDays(od, kon) + 1, mx = Math.max(...D.map(min)), H = ctx.szer >= 1000 ? 130 : 96, by = new Map(D.map(x => [x.d, x])), svg = s('svg', { viewBox: `0 0 ${n * 10} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'aria-hidden': 'true' }), dni = Array.from({ length: n }, (_, i) => addDays(od, i));
  dni.forEach((d, i) => { const x = by.get(d); if (x) { const v = min(x) / mx * (H - 14); svg.append(s('rect', { x: i * 10 + 1, y: H - v, width: 8, height: v, class: `pn${d < ctx.date ? ' on' : ''}` })); } }); const io = dni.indexOf(obr), zn = s('rect', { y: 0, width: 10, height: H, class: 'pn-z' }); svg.append(zn);
  const i0 = Math.max(0, dni.findIndex(d => d >= (nast?.d || od)));
  root.append(pole({ dz: 'pra', nazwa: 'Praca dyplomowa', piv, t: String(Math.floor(raz / 60)), jed: `h ${raz % 60} min`, id: [h('strong', {}, 'Obrona'), h('span', {}, `${dzienData(obr)}.2027`), h('span', {}, `za ${ile(dn, 'dzień', 'dni', 'dni')}`)],
    srodek: badacz(io >= 0 ? h('div', { class: 'fz' }, h('span', { style: { left: `${(io + .3) / n * 100}%` } }, `obrona ${shortDate(obr)}`), svg) : svg, { label: 'Godziny pisania dzień po dniu', n, start: i0, cls: 'is-pn', wyb: i => zn.setAttribute('x', i * 10), opis: i => { const x = by.get(dni[i]); return lit([dzienData(dni[i]), dni[i] === obr ? 'obrona pracy dyplomowej' : x ? `${bloki(x.l.length)}, ${czas(min(x))}, ${x.l[0].od}–${x.l.at(-1).do}` : 'bez pisania']); } }),
    fakty: [['Dni pisania', String(D.length)], ['Pierwszy dzień', dzienData(od)], ['Ostatni dzień', dzienData(kon)], ['Za Tobą', `${fmt(do0 / 60, 1)} h`]] }));
  const m = {}; for (const x of D) (m[x.d.slice(0, 7)] ||= []).push(x);
  root.append(h('div', { class: 'uk-pl is-pra' }, Object.entries(m).map(([k, l]) => h('section', { class: 'pr' }, h('h2', {}, MIES[+k.slice(5) - 1], h('span', {}, `${fmt(l.reduce((a, x) => a + min(x), 0) / 60, 1)} h`)), h('ol', {}, l.map(x => h('li', { 'data-dz': 'pra', class: x.d < ctx.date ? 'is-min' : '' }, h('time', {}, dzienData(x.d)), h('span', { class: 'pr-b', 'aria-hidden': 'true' }, x.l.map(() => h('i', {}))), h('span', {}, `${x.l[0].od}–${x.l.at(-1).do}`), h('b', {}, czas(min(x))))))))));
}
