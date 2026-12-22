// Dziś: jedna linia czasu w czterech skalach. Teraz (płyta + dalej), Dzień (tory + pełny plan), Tydzień, Rok.
import { h, add, znak, fmt, plural, nb, ile, bloki, czas, hm, guzik, okragly, zakladki, komorki, kafel, DZ, dzienData, zIlu } from './kit.js';
import { horyzont, niebo, slonce, nieba, TORY } from './horyzont.js';
import { luk, makroRys } from './przyrzady.js';
import { sylwetka } from './sylwetka.js';
import { plytaTeraz } from './plyta.js';
import { wierszPunktu, wierszBloku, wierszDawek } from './wiersz.js';
import { dzien, terazPunkt } from './dzien.js';
import { zrobiony, zalegly, wzieta, PLANY, makro } from './czesci.js';
import { serie } from './serie.js';
import { krokiDnia } from './dieta.js';
import { skrotPiel } from './pielegnacja.js';
import { attention } from '#app/core/calc/attention.js';
import { addDays, longDate, dayName, diffDays, shortDate, dayShort } from '#app/core/dates.js';
import { PLAN_START, PLAN_END } from '#app/core/resolver.js';
import { tydzien } from './tydzien.js';
import { rok } from './rok.js';

export const SKALE = [['teraz', 'Teraz'], ['dzien', 'Dzień'], ['tydzien', 'Tydzień'], ['rok', 'Rok']];
const stanP = (ctx, d) => p => { const min = d.date < ctx.date || (d.date === ctx.date && p.m1 <= ctx.t); return p.b ? (zrobiony(ctx, p.b) ? 'ok' : zalegly(ctx, p.b) ? 'zal' : 'plan') : min ? 'min' : 'plan'; };

export function dzis(root, ctx) {
  const skala = SKALE.some(x => x[0] === ctx.par.s) ? ctx.par.s : 'teraz', data = ctx.par.d || ctx.date, dzisiaj = data === ctx.date, d = dzien(data);
  const t = dzisiaj && +ctx.par.t >= 420 && +ctx.par.t < 1440 ? +ctx.par.t : ctx.t, podglad = dzisiaj && t !== ctx.t;
  const ustaw = par => ctx.go('dzis', { ...ctx.par, ...par }, true);
  const naprzod = n => ustaw({ d: addDays(data, n) === ctx.date ? null : addDays(data, n), t: null, s: skala === 'teraz' ? 'dzien' : skala });
  const krok = skala === 'tydzien' ? 7 : 1, fakty = d.outside ? ['Poza planem'] : [d.phase != null && `Faza ${d.phase}`, d.sessionLabel, !d.noDiet && d.kcal > 0 && `${fmt(d.kcal)} kcal, dieta ${d.dietVariant}`, d.blocks?.short || d.thesis?.short].filter(Boolean);
  const gl = h('header', { class: 'hz-gl' },
    h('div', { class: 'hz-d' }, h('h1', {}, dayName(data), ' ', h('span', { class: 'nl' }, longDate(data).replace(/ \d{4}$/, ''))), skala !== 'rok' && h('div', { class: 'hz-n' }, okragly('lewo', krok === 7 ? 'Poprzedni tydzień' : 'Poprzedni dzień', () => naprzod(-krok)), okragly('prawo', krok === 7 ? 'Następny tydzień' : 'Następny dzień', () => naprzod(krok)))),
    h('p', { class: 'hz-f' }, fakty.map(x => h('span', {}, nb(String(x).replace(/ (\d):(\d\d)/g, ' 0$1:$2'))))),
    zakladki('Skala czasu', SKALE, skala, s => ustaw({ s: s === 'teraz' ? null : s, d: s === 'teraz' ? null : ctx.par.d, t: null }), 'is-duze'));
  const hz = h('section', { class: `hz is-${skala}`, 'aria-label': 'Linia dnia' }, gl), scena = h('div', { class: `scena is-${skala}` }, hz);
  root.append(scena);
  if (skala === 'tydzien' || skala === 'rok') {
    niebo(slonce(ctx.date, ctx.t)).forEach((c, i) => scena.style.setProperty(`--n${i}`, c)); hz.prepend(h('div', { class: 'nb is-pas' }));
    (skala === 'tydzien' ? tydzien : rok)(scena, ctx, data, hz, root); return;
  }
  const info = i => { const s = ctx.store.state; if (i === 0) { const n = d.bloki.length, k = d.bloki.filter(b => zrobiony(ctx, b)).length; return n ? [`${k} z ${zIlu(n, 'bloku', 'bloków')}`, czas(d.bloki.reduce((a, b) => a + (+b.minuty || 53), 0))] : [d.blocks?.short || d.thesis?.short || 'bez bloków', '']; }
    if (i === 1) { const l = (d.training || []).filter(e => e.seriesToday), n = l.reduce((a, e) => a + e.seriesToday, 0), k = l.reduce((a, e) => a + serie(ctx, e, data).filter(x => x.done).length, 0); return n ? [`${k} z ${n} serii`, d.sessionLabel] : [d.sessionLabel, '']; }
    if (i === 2) { const q = d.punkty.find(p => p.posilek && (!dzisiaj || p.m1 > t)); return q ? [`${q.nazwa} ${q.godzPos || q.od}`, `${fmt(d.kcal)} kcal`] : ['komplet', `${fmt(d.kcal)} kcal`]; }
    if (i === 3) { const n = d.doses.length, k = d.doses.filter(w => wzieta(ctx, w, data)).length; return n ? [`${k} z ${n}`, ''] : ['bez dawek', '']; }
    const q = d.punkty.at(-1); return [dzisiaj && q.m0 > t ? `sen za ${czas(q.m0 - t)}` : 'sen 23:00', '']; };
  const o = { d, t: dzisiaj ? t : 720, teraz: ctx.t, skala, bezTeraz: !dzisiaj, stan: stanP(ctx, d), wziete: w => wzieta(ctx, w, data), motyw: ctx.motyw, szer: ctx.szerTresc(), info, onNiebo: (n, f) => { scena.style.setProperty('--f', f.toFixed(4)); n.forEach((c, i) => scena.style.setProperty(`--n${i}`, c)); }, onT: (m, kl, skad) => { ctx._film = skad; ustaw({ t: m === ctx.t ? null : m, s: skala === 'teraz' ? null : skala }); if (kl) ctx.root.querySelector('.os')?.focus(); } };
  const H = horyzont(o); hz.style.setProperty('--gl-h', `${gl.offsetHeight}px`); hz.append(H.el); hz.style.setProperty('--os-h', H.el.style.getPropertyValue('--os-h')); H.dopasuj(); hz.classList.toggle('is-inny', !dzisiaj);
  const film = ctx._film; ctx._film = null; if (film != null && dzisiaj && skala === 'teraz' && Math.abs(film - t) > 2 && !ctx.spokojnie) H.przewin(film, t);
  const cur = dzisiaj ? terazPunkt(data, t) : null;

  if (skala === 'teraz') {
    if (podglad) hz.append(h('button', { type: 'button', class: 'hz-wroc', onclick: () => { ctx._film = t; ustaw({ t: null }); } }, znak('cofnij', 18), h('span', {}, `Wróć do teraz, ${ctx.hhmm}`)));
    // Zajęcie barwi ziemię pod horyzontem; w spokojnych chwilach (dom, czas własny, praca) ziemia odbija samo niebo
    if (cur) { const cicho = ['dom', 'wol', 'wor'].includes(cur.dz); scena.dataset.dz = cicho ? 'neu' : cur.dz; scena.classList.toggle('is-cicha', cicho); scena.append(plytaTeraz(cur, ctx)); }
    const po = dalej(ctx, d, cur), J = !po.childElementCount && dzien(addDays(ctx.date, 1)); // po ostatnim punkcie dnia lista pokazuje jutrzejszy poranek
    root.append(h('div', { class: 'uk-dzis' }, h('section', { class: 'dalej' }, h('h2', {}, J ? 'Jutro od rana' : 'Dalej'), J && !J.outside ? poranek(ctx, J) : po), h('div', { class: 'uk-bok' }, uwagi(ctx), liczby(ctx, d), jutro(ctx))));
  } else {
    scena.classList.add('is-cicha'); scena.dataset.dz = 'neu';
    scena.append(h('dl', { class: 'mp-f is-tor' }, TORY.map((n, k) => { const [v, w] = info(k); return h('div', {}, h('dt', {}, n), h('dd', {}, v, w && h('small', {}, w))); })));
    root.append(h('section', { class: 'dalej is-caly' }, h('h2', {}, dzisiaj ? 'Cały plan dnia' : `Plan: ${dayName(data)}, ${shortDate(data)}`), !dzisiaj && guzik('Wróć do dziś', () => ustaw({ d: null }), { cls: 'is-cicho is-m', zn: 'cofnij' }), calyDzien(ctx, d)));
  }
}
// Następne punkty: nauka, posiłki, trening, studia, zakupy, sen. Drobne przerwy pomijane, dawki jako osobne wiersze.
function dalej(ctx, d, cur) {
  const od = cur ? cur.m0 : -1, L = [];
  for (const p of d.punkty) if (p.m0 > od && (p.dz !== 'dom' && !(p.dz === 'wol' && p.m1 - p.m0 < 30))) L.push([p.m0, p]);
  const seria = {}; const out = []; // siedem jednakowych bloków studiów albo pracy to jeden wiersz
  for (const [m, p] of L) { const k = p.sl.block && !p.b ? p.dz + p.tytul : p.dz === 'wor' ? 'wor' : null; if (k && seria[k]) continue; if (k) { seria[k] = 1; const l = d.punkty.filter(x => x.dz === p.dz && x.m0 >= p.m0); out.push([m, { ...p, do: l.at(-1).do, m1: l.at(-1).m1 }]); } else out.push([m, p]); }
  const g = {}; for (const w of d.doses) (g[w.time] ||= []).push(w);
  const rz = out.map(([m, p]) => [m, () => wierszPunktu(p, ctx, { dzien: d })]);
  for (const [k, l] of Object.entries(g)) { const m = +k.slice(0, 2) * 60 + +k.slice(3); if (cur?.dawki.some(w => w.time === k)) continue; if (m > ctx.t || (m > ctx.t - 60 && !l.every(w => wzieta(ctx, w)))) rz.push([m - .5, () => wierszDawek(k, l, ctx)]); }
  rz.sort((a, b) => a[0] - b[0]);
  return wstega(d.date, rz);
}
// Wiersze na wstędze nieba: pionowa linia ma prawdziwą barwę horyzontu o każdej godzinie tego dnia
function wstega(data, rz) {
  return h('div', { class: 'wrs is-ws' }, rz.map(([m, f], i) => { const el = f(), n = rz[i + 1]?.[0] ?? Math.min(1439, m + 60), kr = nieba(data, Math.max(0, m), Math.max(0, n), 4); for (const [z, j] of [['--ws', 3], ['--w2', 2], ['--w1', 1], ['--w0', 0]]) el.style.setProperty(z, `linear-gradient(in oklab,${kr.map(c => c[j]).join(',')})`); return el; }));
}
const poranek = (ctx, d) => wstega(d.date, d.punkty.filter(p => p.dz !== 'dom' && p.dz !== 'wol').slice(0, 5).map(p => [p.m0, () => wierszPunktu(p, ctx, { dzien: d })]));
function calyDzien(ctx, d) {
  const g = {}; for (const w of d.doses) (g[w.time] ||= []).push(w);
  const rz = d.punkty.map(p => [p.m0, () => wierszPunktu(p, ctx, { dzien: d })]);
  for (const [k, l] of Object.entries(g)) rz.push([+k.slice(0, 2) * 60 + +k.slice(3) + .5, () => wierszDawek(k, l, ctx, d.date)]);
  return wstega(d.date, rz.sort((a, b) => a[0] - b[0]));
}
// Dokąd prowadzi uwaga: moduł, w którym można ją zamknąć
const cel = (id, ctx) => id === 'shop' ? ['Lista zakupów', () => ctx.go('dieta', { w: 'zapasy', s: 'zakupy' })] : id === 'supp' ? ['Suplementy do kupienia', () => ctx.go('dieta', { w: 'suplementy' })] : id === 'care' ? ['Plan pielęgnacji', () => ctx.go('wiecej', { w: 'pielegnacja', v: 'plan' })] : id === 'recall' ? ['Sesje recall', () => ctx.go('nauka', { plan: 'cfa', w: 'plan' })] : /^end-/.test(id) ? ['Suplementy', () => ctx.go('dieta', { w: 'suplementy' })] : ['Dane', () => ctx.go('wiecej', { w: 'dane' })];
function uwagi(ctx) {
  const l = attention(ctx.store.state, { today: ctx.date, hour: +ctx.hhmm.slice(0, 2), custom: ctx.store.state.catalogUser || [] });
  const zal = ['mpw', 'cfa'].flatMap(k => PLANY[k].bloki.filter(b => b.data < ctx.date && !zrobiony(ctx, b)));
  const inne = l.filter(x => !['mpw', 'cfa'].includes(x.id));
  if (!zal.length && !inne.length) return h('section', { class: 'uw' }, h('h2', {}, 'Wymaga uwagi'), h('p', { class: 'cichy' }, 'Nic. Wszystko do tej chwili zamknięte.'));
  return h('section', { class: 'uw' }, h('h2', {}, 'Wymaga uwagi'),
    zal.length > 0 && h('div', {}, h('h3', {}, znak('uwaga', 20), `Zaległe bloki: ${zal.length}`), h('div', { class: 'wrs' }, zal.slice(0, 4).map(b => wierszBloku(b, ctx, { data: true }))), guzik('Zaplanuj nadrobienie', () => ctx.go('nauka', { plan: zal[0].egzamin === 'MPW' ? null : 'cfa', w: 'zalegle' }), { cls: 'is-cicho is-m' })),
    inne.map(x => { const [a, ...r] = x.text.split(': '); return h('div', {}, h('h3', {}, znak('uwaga', 20), a), r.length > 0 && h('p', {}, nb(r.join(': '))), guzik(...cel(x.id, ctx), { cls: 'is-cicho is-m' })); }));
}
export function liczby(ctx, d) {
  const wr = (dz, n, k, z, jed, extra) => h('div', { 'data-dz': dz, class: extra ? 'is-ex' : z ? 'is-lk' : '' }, h('dt', {}, n), h('dd', {}, z > 0 && luk(z, k, { of: n }), h('b', {}, k), z != null && h('i', {}, `z ${z}`), jed && h('i', {}, jed)), extra && h('dd', { class: 'licz-x' }, extra));
  const M = d.mpw.blocks, C = d.cfa.blocks, L = (d.training || []).filter(e => e.seriesToday), n = L.reduce((a, e) => a + e.seriesToday, 0), k = L.reduce((a, e) => a + serie(ctx, e, d.date).filter(s => s.done).length, 0);
  const mk = d.meals.reduce((a, m) => ({ p: a.p + m.total.p, c: a.c + m.total.c, f: a.f + m.total.f }), { p: 0, c: 0, f: 0 });
  const F = krokiDnia(ctx, d.date).flatMap(f => f.karty).flatMap(k => k.kroki), fk = F.filter(x => x.ok).length, pi = skrotPiel(ctx).p;
  return h('section', { class: 'licz-s' }, h('h2', {}, 'Dziś w liczbach'), h('dl', { class: 'licz is-3' }, M.length > 0 && wr('mpw', 'Bloki MPW', M.filter(b => zrobiony(ctx, b)).length, M.length), C.length > 0 && wr('cfa', 'Bloki CFA', C.filter(b => zrobiony(ctx, b)).length, C.length), n > 0 && wr('tre', 'Serie', k, n),
    d.doses.length > 0 && wr('daw', 'Dawki', d.doses.filter(w => wzieta(ctx, w, d.date)).length, d.doses.length), wr('jed', 'Meal prep', fk, F.length), pi.total > 0 && wr('daw', 'Pielęgnacja', pi.done, pi.total), !d.noDiet && wr('jed', 'Plan posiłków', fmt(d.kcal), null, 'kcal', [makroRys(mk), h('p', { class: 'mak' }, makro(mk))])));
}
function jutro(ctx) {
  const j = dzien(addDays(ctx.date, 1)); if (j.outside) return null; const M = j.mpw.blocks.length, C = j.cfa.blocks.length, z = j.punkty.find(p => p.dz === 'zak');
  return h('section', { class: 'jutro' }, h('h2', {}, 'Jutro'), sylwetka(ctx, j), h('dl', { class: 'opis' }, h('div', {}, h('dt', {}, dayShort(j.date) + ' ' + shortDate(j.date)), h('dd', {}, h('b', {}, j.sessionLabel))), h('div', {}, h('dt', {}, 'Nauka'), h('dd', {}, [M && `MPW: ${bloki(M)}`, C && `CFA: ${bloki(C)}`].filter(Boolean).join(', ') || j.blocks?.short || 'bez bloków')), z && h('div', {}, h('dt', {}, 'Zakupy'), h('dd', {}, z.od)), h('div', {}, h('dt', {}, 'Dieta'), h('dd', {}, `${fmt(j.kcal)} kcal, ${j.dietVariant}`))),
    guzik('Plan jutra', () => ctx.go('dzis', { s: 'dzien', d: j.date }), { cls: 'is-cicho is-m' }));
}
