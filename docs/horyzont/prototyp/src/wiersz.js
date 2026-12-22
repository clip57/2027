// Wiersz planu: godzina, kafel (litera bloku albo znak), nazwa, najważniejsze parametry i rozwijane szczegóły
import { h, znak, fmt, nb, ile, kafel, ikona, czas, DZ, zIlu } from './kit.js';
import { zrobiony, przelacz, planOf, ileTxt, odczytLista, szczegoly, czytanie, skladniki, skladnikiTxt, makro, dawkiLista, dawkiTxt, wzieta, wez, zalegly, tryb } from './czesci.js';
import { spec, T } from './cwicz.js';
import { ostatnio, serie } from './serie.js';
import { serieRys, widmo } from './przyrzady.js';
import { prepPunktu, prepKarty, pielPunktu, pielLista, pielTxt } from './kroki.js';
import { shortDate, dayShort } from '#app/core/dates.js';

// Szkielet wiersza. Nagłówek z `szcz` jest przyciskiem rozwijania na całą szerokość treści, więc tekst nie traci miejsca na strzałkę.
export function wr(ctx, id, { godz, pod, lewy, tytul, wart, tresc, szcz, dz, cls = '', tag = 'h3', klik, wybrany }) {
  const zrob = () => { const otw = ctx.otwarte.has(id), t = nb(tytul);
    const gl = klik ? h(tag, {}, h('button', { type: 'button', class: 'wr-b', 'aria-pressed': String(!!wybrany), onclick: klik }, t)) : szcz ? h(tag, {}, h('button', { type: 'button', class: 'wr-b', 'aria-expanded': String(otw), onclick: () => { otw ? ctx.otwarte.delete(id) : ctx.otwarte.add(id); const n = zrob(); n.style.cssText = el.style.cssText; el.replaceWith(n); el = n; n.querySelector('.wr-b').focus({ preventScroll: true }); } }, t)) : h(tag, {}, t);
    return h('article', { class: `wr ${cls}`, 'data-dz': dz }, h('time', {}, godz, pod && h('small', {}, pod)), lewy, h('div', { class: 'wr-c' }, h('div', { class: `wr-g${!klik && szcz ? ' ma-s' : ''}` }, gl, wart && h('strong', {}, wart), !klik && szcz && h('span', { class: `wr-s1${otw ? ' is-otw' : ''}`, 'aria-hidden': 'true' }, znak('dol', 20))), tresc), otw && szcz && !klik && h('div', { class: 'wr-t' }, szcz())); };
  let el = zrob(); return el;
}
export function wierszBloku(b, ctx, { data = false, teraz = false, wybierz = null, wybrany = false } = {}) {
  const ok = zrobiony(ctx, b), zal = zalegly(ctx, b), P = planOf(b);
  return wr(ctx, `b:${b.id}`, { klik: wybierz, wybrany, dz: P.id, cls: `${wybrany ? 'is-wyb ' : ''}${ok ? 'is-ok' : ''}${zal ? ' is-zal' : ''}${teraz ? ' is-ter' : ''}`, godz: data ? shortDate(b.data) : b.godz.slice(0, 5), pod: data ? `${dayShort(b.data)} ${b.godz.slice(0, 5)}` : b.godz.slice(6, 11),
    lewy: kafel({ on: ok, litera: b.blok, dz: P.id, teraz, zalegly: zal, label: `${P.nazwa} blok ${b.blok}, ${b.temat}`, onclick: () => przelacz(ctx, b) }), tytul: b.temat, wart: ileTxt(b),
    tresc: [odczytLista(b, ctx), h('p', { class: 'wr-m' }, [`${P.nazwa} ${b.nr}`, tryb(b).toLowerCase(), b.priorytet === 'HIGH' && 'wysoki priorytet', zal && 'zaległy'].filter(Boolean).join(', '))], szcz: () => [czytanie(b, ctx), szczegoly(b, ctx)] });
}
export function wierszDawek(g, l, ctx, d = ctx.date) {
  const n = l.filter(w => wzieta(ctx, w, d)).length;
  return wr(ctx, `d:${d}|${g}`, { dz: 'daw', cls: n === l.length ? 'is-ok' : '', godz: g, lewy: kafel({ on: n === l.length, litera: String(l.length), dz: 'daw', label: `Dawki ${g}: ${dawkiTxt(l)}`, onclick: () => wez(ctx, l, d) }),
    tytul: ile(l.length, 'dawka', 'dawki', 'dawek'), wart: n > 0 && n < l.length ? `${n} z ${l.length}` : '', tresc: h('p', { class: 'wr-p is-j' }, nb(dawkiTxt(l))), szcz: () => dawkiLista(ctx, l, { forma: true, d }) });
}
export const cwiczeniaLista = (ctx, l, d = ctx.date) => h('ol', { class: 'cw-l' }, l.map(e => { const q = spec(e), os = ostatnio(ctx, e); return h('li', {}, h('span', {}, nb(e.name)), h('b', {}, `${e.seriesToday} × ${q.reps}`), serieRys(e, serie(ctx, e, d), os), h('small', {}, [q.rir !== '—' && `RIR ${q.rir}`, `przerwa ${q.rest}`, os && `ostatnio ${os.txt}`].filter(Boolean).join(', '))); }));
export const krokiLista = l => h('ul', { class: 'kr-l' }, l.map(x => h('li', { class: String(x.dose).length > 15 ? 'is-dl' : '' }, h('span', {}, nb(x.name)), h('b', {}, nb(x.dose)))));
export function wierszPunktu(p, ctx, { dzien = ctx.dzien } = {}) {
  const dzis = dzien.date === ctx.date, ter = dzis && p.m0 <= ctx.t && ctx.t < p.m1;
  if (p.b) return wierszBloku(p.b, ctx, { teraz: ter });
  const st = dzien.date < ctx.date || (dzis && p.m1 <= ctx.t) ? ' is-min' : ter ? ' is-ter' : '', cw = p.dz === 'tre' && p.klucz === 'main' ? (dzien.training || []).filter(e => e.seriesToday) : [], roz = p.klucz === 'warmup' && T.warmupData[dzien.session];
  const q = prepPunktu(ctx, p, dzien.date), pl = pielPunktu(ctx, p, dzien), piel = pl.length > 0 && h('p', { class: 'wr-pi', 'data-dz': 'daw' }, pielTxt(pl));
  const tresc = q ? h('p', { class: 'wr-p' }, nb(q.K.map(k => k.tytul).join(', '))) : p.posilek ? [widmo(p.posilek, { mini: true }), h('p', { class: 'wr-p' }, nb(skladnikiTxt(p.posilek)))] : cw.length ? cwiczeniaLista(ctx, cw, dzien.date) : roz ? krokiLista(roz.items) : p.zadania.length ? h('p', { class: 'wr-p' }, nb(p.zadania.map(z => z.replace(/\.$/, '')).join('. ')))
    : p.dz === 'stu' || p.dz === 'egz' || p.dz === 'pra' ? h('p', { class: 'wr-p' }, nb(p.desc || '')) : null;
  const wart = q ? (q.ok && q.ok < q.n ? `${q.ok} z ${zIlu(q.n, 'kroku', 'kroków')}` : ile(q.n, 'krok', 'kroki', 'kroków')) : p.posilek ? `${fmt(p.kcal ?? p.posilek.total.kcal)} kcal` : cw.length ? ile(cw.reduce((a, e) => a + e.seriesToday, 0), 'seria', 'serie', 'serii') : p.m1 - p.m0 >= 45 && p.dz !== 'sen' ? czas(p.m1 - p.m0) : '';
  return wr(ctx, `${dzien.date}|${p.id}`, { dz: p.dz, cls: `${st}${['dom', 'wol', 'wor', 'sen'].includes(p.dz) ? ' is-cichy' : ''}`, godz: p.godzPos || p.od, pod: p.do, lewy: ikona(q ? 'mealprep' : DZ[p.dz][1], p.dz), tytul: p.nazwa, wart, tresc: [tresc, piel], szcz: q || pl.length || p.posilek ? () => [q && prepKarty(ctx, q, dzien.date), p.posilek && h('p', { class: 'mak' }, makro(p.posilek.total)), p.posilek && skladniki(p.posilek), pl.length > 0 && h('div', { class: 'prk' }, h('h4', {}, 'Pielęgnacja'), pielLista(ctx, pl, dzien.date))] : null });
}
