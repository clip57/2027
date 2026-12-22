// Tydzień: siedem linii dnia jedna pod drugą. Godziny w pionie się zgadzają, obok fakty każdego dnia.
import { h, fmt, nb, bloki, czas, ile, dzienData } from './kit.js';
import { dzien } from './dzien.js';
import { zrobiony } from './czesci.js';
import { serie } from './serie.js';
import { sylwetka } from './sylwetka.js';
import { luk } from './przyrzady.js';
import { addDays, dayName, dayShort, shortDate } from '#app/core/dates.js';
import { mondayOf } from '#app/core/calc/week.js';

// Ile do przeczytania i rozwiązania w danym dniu: suma stron i pytań z bloków
export const ilosc = l => { const s = l.reduce((a, b) => a + (+b.liczba_stron || 0), 0), q = l.reduce((a, b) => a + (+b.liczba_pytan || 0), 0); return [s && ile(s, 'strona', 'strony', 'stron'), q && ile(q, 'pytanie', 'pytania', 'pytań')].filter(Boolean).join(', '); };
export function suma(d) { const r = { mpw: 0, cfa: 0, pra: 0, stu: 0, tre: 0 }; for (const p of d.punkty) { const k = p.dz === 'egz' ? null : p.dz; if (k in r && !(k === 'tre' && p.klucz !== 'main' && p.klucz !== 'sauna' && p.klucz !== 'warmup')) r[k] += p.m1 - p.m0; } return r; }
export function tydzien(scena, ctx, data, hz, root) {
  const pn = mondayOf(data), D = Array.from({ length: 7 }, (_, i) => dzien(addDays(pn, i))), M = D.flatMap(d => d.mpw.blocks), C = D.flatMap(d => d.cfa.blocks), zr = l => l.filter(b => zrobiony(ctx, b)).length;
  const S = D.map(suma), su = k => S.reduce((a, x) => a + x[k], 0), godz = m => `${fmt(m / 60, 1)} h`, cw = d => (d.training || []).filter(e => e.seriesToday), sr = D.reduce((a, d) => a + cw(d).reduce((q, e) => q + e.seriesToday, 0), 0), srz = D.reduce((a, d) => a + cw(d).reduce((q, e) => q + serie(ctx, e, d.date).filter(x => x.done).length, 0), 0);
  const l = (dz, n, k, z, op) => h('div', { 'data-dz': dz, class: 'is-lk' }, h('dt', {}, n, h('small', {}, op)), h('dd', {}, luk(z, k, { of: n }), h('b', {}, k), h('i', {}, `z ${z}`)));
  scena.classList.add('is-cicha'); scena.dataset.dz = 'neu';
  hz.append(h('div', { class: 'td-g' }, h('h2', {}, `${dzienData(D[0].date)} – ${dzienData(D[6].date)}`),
    h('dl', { class: 'licz is-3' }, M.length > 0 && l('mpw', 'Bloki MPW', zr(M), M.length, godz(su('mpw'))), C.length > 0 && l('cfa', 'Bloki CFA', zr(C), C.length, godz(su('cfa'))), sr > 0 && l('tre', 'Serie', srz, sr, ile(D.filter(d => cw(d).length).length, 'trening', 'treningi', 'treningów'))),
    (su('pra') > 0 || su('stu') > 0) && h('p', { class: 'hz-f' }, su('pra') > 0 && h('span', {}, 'Praca dyplomowa ', h('b', {}, godz(su('pra')))), su('stu') > 0 && h('span', {}, 'Studia ', h('b', {}, godz(su('stu')))))));
  root.append(h('section', { class: 'tydz' }, h('div', { class: 'td-h', 'aria-hidden': 'true' }, [9, 12, 15, 18, 21].map(g => h('span', { style: { left: `${((g * 60 - 405) / 1035 * 100).toFixed(2)}%` } }, g))),
    D.map(d => { const c = cw(d), n = c.reduce((a, e) => a + e.seriesToday, 0), z = d.punkty.find(p => p.dz === 'zak'), nauka = d.bloki.length ? `${bloki(d.bloki.length)}, ${czas(d.bloki.reduce((a, b) => a + (+b.minuty || 53), 0))}` : d.blocks ? '' : 'bez bloków';
      return h('article', { class: `td${d.date === ctx.date ? ' is-dzis' : ''}` }, h('button', { type: 'button', class: 'td-d', onclick: () => ctx.go('dzis', { s: 'dzien', d: d.date === ctx.date ? null : d.date }), 'aria-label': `${dayName(d.date)} ${shortDate(d.date)}, plan dnia` }, h('b', {}, dayShort(d.date)), h('span', {}, shortDate(d.date)), h('strong', {}, d.outside ? 'poza planem' : d.sessionLabel)), sylwetka(ctx, d),
        !d.outside && h('p', { class: 'td-f' }, [nauka && h('span', {}, h('b', {}, nauka)), ilosc(d.bloki) && h('span', {}, ilosc(d.bloki)), d.blocks && h('span', {}, h('b', {}, d.blocks.short)), n > 0 && h('span', {}, `${c.length} ćw., ${ile(n, 'seria', 'serie', 'serii')}`), h('span', {}, `${fmt(d.kcal)} kcal`), z && h('span', {}, `zakupy ${z.od}`), d.mpw.isSim && h('span', {}, h('b', {}, 'arkusz MPW, 180 min')), d.cfa.isMock && h('span', {}, h('b', {}, 'arkusz LES'))])); })));
}
