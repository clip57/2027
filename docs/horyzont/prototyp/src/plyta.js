// Płyta „Teraz”: pełnoekranowe pole koloru tej dziedziny, w której właśnie trwa punkt dnia. Każdy rodzaj punktu ma własne odczyty.
import { h, add, znak, fmt, plural, nb, ile, bloki, czas, hm, min0, guzik, okragly, rozwin, komorki, DZ, kafel, zIlu } from './kit.js';
import { czytanie, szczegoly, zrobiony, przelacz, planOf, ileTxt, skladniki, makro, dawkiLista, parametry, tryb, zadaniaTxt, dawkiTxt, wzieta } from './czesci.js';
import { spec, uwaga, info, bezKg, naCzas, miesnie } from './cwicz.js';
import { serie, zapiszSerie, ostatnio, nastepna, krokKg } from './serie.js';
import { SRC } from '#app/core/data.js';
import { addDays, longDate, shortDate, dayShort } from '#app/core/dates.js';
import { dzien } from './dzien.js';
import { prepPunktu, pielPunktu, pielLista, pielTxt, krokOdhacz, minutnik } from './kroki.js';
import { widmo, tarcze, serieRys } from './przyrzady.js';

// Pora punktu dnia: mały wiersz, bo najważniejsze jest to, co robisz; na zegar wystarczy zerknąć
export const pora = (od, do_, zost = null, co = 'zostało') => h('p', { class: 'pl-k' }, h('b', {}, zost != null ? 'Teraz' : od), h('span', {}, zost != null ? `do ${do_}` : `do ${do_}`), zost != null && h('i', {}, `${co} ${czas(zost)}`));
const plyta = ({ dz, id, tytul, pod, t, o, a, z, r, d, cls = '' }) => h('section', { class: `pl ${cls}`, 'data-dz': dz, 'aria-labelledby': 'pl-h' },
  h('div', { class: 'pl-l' }, h('div', { class: 'pl-n' }, t, h('h2', { id: 'pl-h', class: String(tytul).length > 56 ? 'is-dlt' : null }, nb(tytul)), id && h('p', { class: 'pl-id' }, id), pod && h('p', { class: 'pl-p' }, pod)), (a || d) && h('div', { class: 'pl-ad' }, a && h('div', { class: 'pl-a' }, a), d)),
  (o || z) && h('div', { class: 'pl-s' }, o && h('div', { class: 'pl-o' }, o), z && h('div', { class: 'pl-zz' }, z)), r && h('div', { class: 'pl-r' }, r));

// Co w przerwach między blokami: posiłki, dawki i drobne zadania, od teraz do końca zajęć
const wPrzerwach = (ctx, a, z) => ctx.dzien.punkty.filter(q => q.m0 >= a && q.m0 < z && q.m1 > ctx.t && (q.posilek || q.zadania.length || q.dawki.length)).map(q => q.posilek ? [q.od, q.nazwa, [`${fmt(q.kcal)} kcal`, q.dawki.length > 0 && ile(q.dawki.length, 'dawka', 'dawki', 'dawek')]]
  : [q.zadania[0]?.match(/\((\d\d:\d\d)\)/)?.[1] || q.dawki[0]?.time || q.od, q.zadania.map(x => x.replace(/ \(\d\d:\d\d\)/, '')).join(', ') || 'Dawki', [q.dawki.length > 0 && ile(q.dawki.length, 'dawka', 'dawki', 'dawek')]]).filter(x => min0(x[0]) >= ctx.t - 10);
const lista = (tytul, l) => l.length > 0 && h('div', { class: 'pl-li' }, h('h3', {}, tytul), h('dl', { class: 'opis' }, l.map(([a, b, c]) => h('div', {}, h('dt', {}, a), h('dd', {}, h('b', {}, nb(b)), c.filter(Boolean).length > 0 && h('span', {}, c.filter(Boolean).join(', ')))))));
// Zjazdy studiów z planu tygodni: nazwa zjazdu i jego dni
const ZJAZDY = Object.entries(Object.entries(SRC.week.blocks).filter(([, b]) => b.kind === 'studia').reduce((m, [d, b]) => { (m[b.desc.replace(/^Studia podyplomowe — /, '').split(',')[0]] ||= []).push(d); return m; }, {}));
const zjazdyPo = d => ZJAZDY.filter(([, l]) => l[0] > d && !l.includes(addDays(d, 1))).map(([n, l]) => [l.map(shortDate).join('–'), n[0].toUpperCase() + n.slice(1), []]);
const pisaniePo = d => { const R = []; for (let i = 1, x = addDays(d, 1); i < 60 && R.length < 6; i++, x = addDays(d, i)) { const l = dzien(x).punkty.filter(q => q.dz === 'pra'); if (l.length) R.push([`${dayShort(x)} ${shortDate(x)}`, `${l[0].od}–${l.at(-1).do}`, [bloki(l.length)]]); } return R; };

export function plytaTeraz(p, ctx) {
  const zost = Math.max(0, p.m1 - ctx.t), trwa = p.m0 <= ctx.t && ctx.t < p.m1, prz = p.m0 > ctx.t; // podgląd innego punktu: zamiast „zostało” godzina
  const t = pora(p.od, p.do, trwa ? zost : null);
  const dawki = p.dawki.length > 0 && h('div', { class: 'pl-d' }, h('h3', {}, `Dawki o ${p.dawki[0].time}`), dawkiLista(ctx, p.dawki));
  const dalej = (bez = null) => { const q = ctx.dzien.punkty.find(x => x.m0 >= (bez || p.m1) && x.dz !== 'dom'); return q && h('p', { class: 'pl-dalej' }, 'Potem ', h('b', {}, q.b ? `${DZ[q.dz][0]} ${q.b.blok}: ${q.nazwa}` : q.nazwa), ` o\u00a0${q.od}`); };
  if (p.b) return plytaNauki(p, ctx, t);
  if (p.dz === 'tre' && p.klucz === 'main' && ctx.dzien.training?.some(e => e.seriesToday)) return plytaTreningu(p, ctx, t);
  if (p.dz === 'tre') { const w = SRC.training.warmupData[ctx.dzien.session], sa = p.klucz === 'sauna' || /sauna|sauny/i.test(p.nazwa);
    const sau = sa && SRC.training.sheetsData.find(s => s.id === 'sauna');
    return plyta({ dz: 'tre', t, id: [ctx.dzien.sessionLabel], tytul: p.nazwa,
      o: p.klucz === 'warmup' && w ? h('ol', { class: 'kroki' }, w.items.map(x => h('li', {}, h('span', {}, nb(x.name)), h('b', {}, nb(x.dose))))) : sau ? h('dl', { class: 'opis' }, (sau.summary || []).map(x => h('div', {}, h('dt', {}, x.label), h('dd', {}, h('b', {}, nb(x.value)), x.note && h('i', {}, nb(x.note)))))) : ctx.dzien.note ? h('p', { class: 'pl-p' }, nb(ctx.dzien.note)) : null,
      a: [guzik('Cały trening', () => ctx.go('trening'), { zn: 'trening' })], d: dawki, r: dalej() }); }
  const pl = pielPunktu(ctx, p), piel = pl.length > 0 && h('div', { class: 'pl-d' }, h('h3', {}, pielTxt(pl)), pielLista(ctx, pl));
  if (p.prep != null) return plytaKrokow(p, ctx, t, dawki, piel, dalej);
  if (p.dz === 'jed' && p.posilek) { const m = p.posilek;
    return plyta({ dz: 'jed', t, id: [h('strong', {}, `Posiłek ${ctx.dzien.meals.indexOf(m) + 1} z ${ctx.dzien.meals.length}`), h('span', {}, `dziś ${fmt(ctx.dzien.kcal)} kcal`)], tytul: p.nazwa,
      o: [h('div', { class: 'pl-kcal' }, h('p', {}, h('b', {}, fmt(m.total.kcal)), h('span', {}, 'kcal')), h('p', { class: 'mak' }, makro(m.total))), widmo(m), skladniki(m, { duze: true, znaki: true })],
      a: [guzik('Kroki przygotowania', () => ctx.go('dieta', { w: 'mealprep' }), { zn: 'mealprep' })], d: dawki, r: [p.zadania.length > 0 && h('ul', { class: 'pl-z' }, p.zadania.map(z => h('li', {}, nb(z)))), dalej()] }); }
  if (p.dz === 'pra') { const l = ctx.dzien.punkty.filter(x => x.dz === 'pra'), i = l.indexOf(p), all = ctx.praca();
    return plyta({ dz: 'pra', t, id: [`Blok ${i + 1} z ${l.length} dziś`], tytul: p.nazwa, pod: ctx.dzien.blocks?.desc || p.desc || null,
      o: h('dl', { class: 'par is-duze' }, h('div', { class: 'g1' }, h('dt', {}, 'Zaplanowane do dziś'), h('dd', {}, czas(Math.round(all.doDzis * 60)))), h('div', {}, h('dt', {}, 'Cały plan pisania'), h('dd', {}, czas(Math.round(all.razem * 60)))), h('div', {}, h('dt', {}, 'Obrona'), h('dd', {}, all.obrona))),
      a: [guzik('Plan pisania', () => ctx.go('nauka', { plan: 'pra' }), { zn: 'pisanie' })], d: dawki, r: [lista('Następne dni pisania', pisaniePo(ctx.date)), dalej()] }); }
  if (p.dz === 'stu' || p.dz === 'egz' || (p.sl.block && p.dz === 'wol')) { const l = ctx.dzien.punkty.filter(x => x.dz === p.dz && x.sl.block), i = l.indexOf(p), ko = l.at(-1), E = p.dz === 'egz' && /MPW/.test(p.tytul), mz = ko.m1 - ctx.t, S = /start (\d\d):(\d\d) \((\d+) pytań, (\d+) minut/.exec(p.desc || ''), s0 = S && +S[1] * 60 + +S[2], s1 = S && s0 + +S[4]; // godzina, liczba pytań i czas z opisu dnia egzaminu
    return plyta({ dz: p.dz === 'egz' ? (E ? 'mpw' : /Obrona/.test(p.tytul) ? 'pra' : 'cfa') : p.dz, t: !trwa ? t : S && ctx.t < s0 ? pora(p.od, hm(s1), s0 - ctx.t, 'start za') : S && ctx.t < s1 ? pora(p.od, hm(s1), s1 - ctx.t) : pora(p.od, ko.do, mz), id: [h('strong', {}, p.dz === 'stu' ? `Blok ${i + 1} z ${l.length}` : S ? 'Egzamin' : 'Cały dzień'), p.dz === 'stu' && h('span', {}, `blok do ${p.do}`)], tytul: p.tytul.replace(/ - studia$/, ''), pod: S ? p.desc.split(' — ')[0] : (p.desc || '').replace(/ — /g, ', ') || null,
      o: h('dl', { class: 'par is-duze' }, h('div', { class: 'g1' }, h('dt', {}, S ? 'Start' : 'Godziny'), h('dd', {}, S ? hm(s0) : `${l[0].od}–${ko.do}`)), S && h('div', {}, h('dt', {}, 'Arkusz'), h('dd', {}, `${S[3]} pytań`)), S && h('div', {}, h('dt', {}, 'Czas'), h('dd', {}, `${S[4]} min`)), p.dz === 'stu' && h('div', {}, h('dt', {}, 'Bloki'), h('dd', {}, `${l.length} × ${p.m1 - p.m0} min`))),
      z: p.dz === 'stu' && lista('W przerwach', wPrzerwach(ctx, l[0].m0, ko.m1)) || null, d: dawki, r: p.dz === 'stu' ? [dalej(ko.m1), lista('Następne zjazdy', zjazdyPo(ctx.date))] : dalej() }); }
  if (p.dz === 'sen') { const j = p.noc ? ctx.dzien : dzien(addDays(ctx.date, 1)), b = j.bloki[0];
    return plyta({ dz: 'sen', t, id: ['Sen 8 h', h('span', {}, 'pobudka 07:00')], tytul: p.noc ? 'Sen' : 'Dobranoc', pod: null,
      o: h('dl', { class: 'opis' }, h('div', {}, h('dt', {}, p.noc ? 'Dziś' : 'Jutro'), h('dd', {}, h('b', {}, longDate(j.date)))), h('div', {}, h('dt', {}, 'Trening'), h('dd', {}, j.sessionLabel)), h('div', {}, h('dt', {}, 'Nauka'), h('dd', {}, j.bloki.length ? bloki(j.bloki.length) : 'bez bloków')), b && h('div', {}, h('dt', {}, 'Pierwszy blok'), h('dd', {}, `${b.godz.slice(0, 5)}, ${planOf(b).nazwa} ${b.blok}: ${nb(b.temat)}`))) }); }
  // Praca zawodowa: ile do końca zmiany, co w przerwach i co czeka po pracy
  if (p.dz === 'wor') { const l = ctx.dzien.punkty.filter(x => x.dz === 'wor'), ko = l.at(-1), po = ctx.dzien.punkty.filter(x => x.m0 >= ko.m1 && (x.b || (x.dz === 'tre' && x.klucz === 'main') || x.dz === 'zak')).slice(0, 5);
    return plyta({ dz: 'wor', cls: 'is-cicha', t, id: [h('strong', {}, `Blok ${l.indexOf(p) + 1} z ${l.length}`)], tytul: p.tytul,
      o: h('dl', { class: 'par is-duze' }, h('div', { class: 'g1' }, h('dt', {}, 'Koniec pracy'), h('dd', {}, ko.do)), h('div', {}, h('dt', {}, trwa ? 'Zostało' : 'Razem'), h('dd', {}, czas(ko.m1 - (trwa ? ctx.t : l[0].m0))))),
      z: lista('W przerwach', wPrzerwach(ctx, l[0].m0, ko.m1)) || null, d: dawki, r: [lista('Po pracy', po.map(x => [x.od, x.b ? `${DZ[x.dz][0]} ${x.b.blok}: ${x.nazwa}` : x.nazwa, [x.b ? ileTxt(x.b) : x.dz === 'tre' ? ctx.dzien.sessionLabel : null]])), dalej()] }); }
  // Dom i czas własny: otwarte niebo, na pierwszym planie zadania punktu i to, co dalej
  return plyta({ dz: p.dz === 'zak' ? 'jed' : p.dz, cls: p.dz === 'zak' ? '' : 'is-cicha', t, id: p.dz === 'dom' ? null : [DZ[p.dz][0]], tytul: p.tytul,
    o: p.dz === 'zak' ? ctx.zakupy() : p.zadania.length > 0 && h('ul', { class: 'pl-z' }, p.zadania.map(z => h('li', {}, nb(z)))),
    a: p.dz === 'zak' ? [guzik('Lista zakupów', () => ctx.go('dieta', { w: 'zapasy', s: 'zakupy' }), { zn: 'zakupy' })] : null, d: [dawki, piel], r: dalej() });
}
// Przygotowanie posiłków: bieżący krok z gramaturą dużym pismem, reszta karty pod spodem, obok postęp wszystkich kart etapu
function plytaKrokow(p, ctx, t, dawki, piel, dalej) {
  const q = prepPunktu(ctx, p), { k, nx, i } = q, po = nx ? k.kroki.map((x, j) => [x, j]).slice(i + 1).filter(([x]) => !x.ok) : [];
  return plyta({ dz: 'jed', cls: nx ? '' : 'is-ok', t, id: [h('strong', {}, 'Meal prep'), h('span', {}, `${q.ok} z ${zIlu(q.n, 'kroku', 'kroków')}`)], tytul: nx ? k.tytul : 'Wszystkie kroki wykonane', pod: nx ? [h('b', {}, `Krok ${i + 1} z ${k.kroki.length}`), k.godz && `, ${k.godz}`] : p.nazwa,
    o: nx && h('p', { class: 'pl-krok' }, nb(nx.txt)), z: po.length > 0 && h('ol', { class: 'pl-kn' }, po.map(([x, j]) => h('li', {}, h('b', {}, j + 1), h('span', {}, nb(x.txt)), x.min && h('i', {}, `${x.min} min`)))),
    a: [nx ? guzik('Krok wykonany', () => krokOdhacz(ctx, ctx.date, nx), { zn: 'ptaszek' }) : guzik('Cały meal prep', () => ctx.go('dieta', { w: 'mealprep' }), { zn: 'mealprep' }), nx?.min && minutnik(ctx, nx.kl, nx.min, k.tytul), nx && okragly('mealprep', 'Cały meal prep', () => ctx.go('dieta', { w: 'mealprep' }))],
    d: [dawki, piel], r: [h('ol', { class: 'pl-cw' }, q.K.map(x => h('li', { class: x === k ? 'is-ter' : '' }, komorki(x.kroki.length, x.ok, 'jed'), h('span', {}, nb(x.tytul)), h('b', {}, `${x.ok} z ${x.kroki.length}`), x.godz && h('small', {}, x.godz)))), dalej()] });
}

export function plytaNauki(p, ctx, t, cls = '') {
  const b = p.b, ok = zrobiony(ctx, b), jeden = b.zadania && nb(b.zadania), P = planOf(b), sz = ileTxt(b);
  return plyta({ dz: p.dz, cls: `${ok ? 'is-ok' : ''} ${cls}`, t, id: [h('strong', {}, `${P.nazwa}, blok ${b.blok}`), h('span', {}, [tryb(b).toLowerCase(), sz].filter(Boolean).join(', ')), h('span', {}, `nr ${b.nr} z ${P.bloki.length}`)], tytul: b.temat,
    o: czytanie(b, ctx, { duze: true }),
    z: jeden && h('div', { class: 'pl-zad' }, h('h3', {}, 'Zadania'), h('p', {}, jeden)),
    a: [guzik(ok ? 'Wykonany, cofnij' : 'Blok wykonany', () => przelacz(ctx, b), { zn: ok ? 'cofnij' : 'ptaszek', cls: ok ? 'is-cicho' : '' }), okragly('skup', 'Tryb skupienia', () => ctx.go('skupienie', { b: b.id }))],
    d: p.dawki.length > 0 && h('div', { class: 'pl-d' }, h('h3', {}, `Dawki o ${p.dawki[0].time}`), dawkiLista(ctx, p.dawki)),
    r: rozwin('Wskazówka, kryterium, powiązania', ctx.szer >= 1000, szczegoly(b, ctx, { zadania: false })) });
}

export function plytaTreningu(p, ctx, t) {
  const D = ctx.dzien, l = D.training.filter(e => e.seriesToday), n = nastepna(ctx, l), wsz = l.reduce((a, e) => a + e.seriesToday, 0), zr = l.reduce((a, e) => a + serie(ctx, e).filter(s => s.done).length, 0);
  if (!n) return plyta({ dz: 'tre', cls: 'is-ok', t, id: [D.sessionLabel], tytul: 'Wszystkie serie wykonane', o: h('p', { class: 'pl-p' }, `${l.length} ćwiczeń, ${ile(wsz, 'seria', 'serie', 'serii')}. Teraz schłodzenie.`), a: [guzik('Zobacz trening', () => ctx.go('trening'), { zn: 'trening' })] });
  const { e, s } = n, q = spec(e), i = l.indexOf(e), po = l[i + 1];
  return plyta({ dz: 'tre', t, id: [h('strong', {}, D.sessionName), h('span', {}, `${zr} z ${wsz} serii`)], tytul: e.name, pod: [`Ćwiczenie ${i + 1} z ${l.length}, `, h('b', {}, `seria ${s} z ${e.seriesToday}`)],
    o: [seriaPole(ctx, e, s), tarcze(e), (q.prog || uwaga(e)) && h('p', { class: 'pl-p' }, nb([q.prog, uwaga(e)].filter(Boolean).join('. ')))],
    a: [guzik('Seria wykonana', () => zapiszSerie(ctx, e, s), { zn: 'ptaszek' }), okragly('skup', 'Tryb skupienia', () => ctx.go('skupienie', { t: '1' }))],
    r: [h('ol', { class: 'pl-cw' }, l.map(x => { const d = serie(ctx, x), k = spec(x); return h('li', { class: x === e ? 'is-ter' : '' }, komorki(x.seriesToday, d.filter(z => z.done).length, 'tre'), h('span', {}, x.name), h('b', {}, `${x.seriesToday} × ${k.reps}`), h('small', {}, [k.rir !== '—' && `RIR ${k.rir}`, k.rest].filter(Boolean).join(', '))); }))] });
}
// Pole serii: ciężar i powtórzenia z przyciskami ±, obok ostatni wynik tego ćwiczenia
export function seriaPole(ctx, e, s) {
  const st = serie(ctx, e)[s - 1], os = ostatnio(ctx, e), k = krokKg(e), kg = st.kg ?? serie(ctx, e)[s - 2]?.kg ?? os?.sety[0]?.kg ?? null, pw = st.reps ?? null;
  const pole = (n, v, jed, minus, plus) => h('div', { class: 'num' }, h('p', {}, h('b', {}, v == null ? '–' : fmt(v, 1)), h('span', {}, jed)), okragly('minus', `${n} mniej`, minus), okragly('plus', `${n} więcej`, plus));
  const cel = +(spec(e).reps.match(/\d+/g) || [10]).at(-1), z = x => zapiszSerie(ctx, e, s, x, false);
  return h('div', { class: 'nums' }, !bezKg(e) && pole('Ciężar', kg, 'kg', () => z({ kg: Math.max(0, (kg ?? k) - k) }), () => z({ kg: (kg ?? 0) + k })), pole(naCzas(e) ? 'Czas' : 'Powtórzenia', pw ?? cel, naCzas(e) ? 's' : 'powt.', () => z({ reps: Math.max(1, (pw ?? cel) - 1) }), () => z({ reps: (pw ?? cel) + 1 })),
    os && h('p', { class: 'num-o' }, `Ostatnio ${os.dataTxt}: `, h('b', {}, os.txt)));
}
