// Kalendarz: miesiąc z barwnymi paskami każdego dnia, suma miesiąca jako legenda i filtr, pod siatką pełny podgląd wybranego dnia
import { h, fmt, ile, bloki, czas, guzik, okragly } from './kit.js';
import { lit, vh } from './moduly.js';
import { dzien } from './dzien.js';
import { suma } from './tydzien.js';
import { sylwetka } from './sylwetka.js';
import { niebo17 } from './sceny.js';
import { zrobiony, zalegly } from './czesci.js';
import { serie } from './serie.js';
import { wierszPunktu } from './wiersz.js';
import { makro } from './czesci.js';
import { SRC } from '#app/core/data.js';
import { PLAN_START, PLAN_END } from '#app/core/resolver.js';
import { addDays, dayName, dayShort, longDate, weekday } from '#app/core/dates.js';

const MIES = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const krok = (ym, n) => { const [y, m] = ym.split('-').map(Number), x = y * 12 + m - 1 + n; return `${Math.floor(x / 12)}-${String(x % 12 + 1).padStart(2, '0')}`; };
const NAZ = { mpw: 'MPW', cfa: 'CFA', tre: 'Trening', stu: 'Studia', pra: 'Praca dyplomowa', zak: 'Zakupy', egz: 'Egzaminy i obrona', wol: 'Święta' };
const SKR = { 'Rower + ABS': 'Rower, ABS', 'Bez treningu, 2 × sauna': 'Sauna ×2', 'Basen aerobowy': 'Basen' };
// Znaki dnia: [rodzaj, tekst na szerokim ekranie, tekst na wąskim]
export function znaki(r) {
  if (r.zero) return [['wol', 'Dzień zero', '']]; if (r.outside) return [];
  const o = [], B = r.blocks, M = r.mpw.blocks.length, C = r.cfa.blocks.length, z = r.punkty.find(p => p.dz === 'zak');
  if (r.date === SRC.cfa.exam) o.push(['egz', 'Egzamin CFA', 'CFA']);
  if (B?.kind === 'egzamin') o.push(['egz', /MPW/.test(B.short) ? 'Egzamin MPW' : 'Obrona', /MPW/.test(B.short) ? 'MPW' : 'obr.']); if (B?.kind === 'studia') o.push(['stu', 'Studia', /egzamin/.test(B.desc) ? 'egz.' : (B.desc.match(/zjazd ([IVX]+)/) || ['', ''])[1] && `zj. ${B.desc.match(/zjazd ([IVX]+)/)[1]}`]); { const p = r.punkty.filter(x => x.dz === 'pra').length; if (p) o.push(['pra', `Praca dypl. ×${p}`, String(p)]); } if (B?.kind === 'wolne') o.push(['wol', B.short.replace(' — wolne', ''), '']);
  if (M) o.push(['mpw', r.mpw.isSim ? `Arkusz MPW ×${M}` : `MPW ×${M}`, String(M)]); if (C) o.push(['cfa', r.cfa.isMock ? `Arkusz LES ×${C}` : `CFA ×${C}`, String(C)]);
  if (r.dayType !== 'free' && r.sessionName) o.push(['tre', SKR[r.sessionName] || r.sessionName, '']); if (z) o.push(['zak', `Zakupy ${z.od}`, '']);
  return o;
}
// Dzień jako wieże: okno to blok albo ćwiczenie, zapalone po wykonaniu
function wieze(ctx, r) {
  if (r.outside && !r.zero) return []; const o = [], B = r.blocks, st = b => (zrobiony(ctx, b) ? 'on' : zalegly(ctx, b) ? 'zal' : ''), pr = r.punkty.filter(x => x.dz === 'pra'), T = (r.training || []).filter(e => e.seriesToday), z = r.punkty.find(p => p.dz === 'zak');
  if (B?.kind === 'egzamin' || r.date === SRC.cfa.exam) o.push(['egz', '', ['', '', '', '', '', '', '', '', '']]); if (B?.kind === 'studia') o.push(['stu', (B.desc.match(/zjazd ([IVX]+)/) || ['', ''])[1], ['', '', '', '', '', '']]);
  if (r.mpw.blocks.length) o.push(['mpw', String(r.mpw.blocks.length), r.mpw.blocks.map(st)]); if (r.cfa.blocks.length) o.push(['cfa', String(r.cfa.blocks.length), r.cfa.blocks.map(st)]); if (pr.length) o.push(['pra', String(pr.length), pr.map(() => (r.date < ctx.date ? 'on' : ''))]);
  if (r.dayType !== 'free' && r.sessionName) o.push(['tre', '', T.length ? T.slice(0, 4).map(e => (serie(ctx, e, r.date).every(x => x.done) ? 'on' : '')) : [r.date < ctx.date ? 'on' : '']]); if (z) o.push(['zak', '', [r.date < ctx.date ? 'on' : '']]);
  return o;
}
export function kalendarz(root, ctx) {
  const min = PLAN_START.slice(0, 7), max = PLAN_END.slice(0, 7), ym0 = /^\d{4}-\d\d$/.test(ctx.par.m || '') ? ctx.par.m : (ctx.par.d || ctx.date).slice(0, 7), ym = ym0 < min ? min : ym0 > max ? max : ym0, f = ctx.par.k || '';
  const wd = ctx.par.d?.startsWith(ym) ? ctx.par.d : ctx.date.startsWith(ym) ? ctx.date : ym === min ? PLAN_START : `${ym}-01`, ust = p => ctx.go('wiecej', { w: 'kalendarz', m: ctx.par.m, d: ctx.par.d, k: ctx.par.k, ...p }, true);
  const [Y, M] = ym.split('-').map(Number), n = new Date(Y, M, 0).getDate(), D = Array.from({ length: n }, (_, i) => dzien(`${ym}-${String(i + 1).padStart(2, '0')}`)), Z = D.map(znaki);
  const dni = k => Z.filter(l => l.some(x => x[0] === k)).length, blk = k => D.reduce((a, d) => a + d[k].blocks.length, 0);
  const sumy = [['mpw', blk('mpw'), bloki(blk('mpw'))], ['cfa', blk('cfa'), bloki(blk('cfa'))], ['tre', dni('tre'), ile(dni('tre'), 'dzień', 'dni', 'dni')], ['stu', dni('stu'), ile(dni('stu'), 'dzień', 'dni', 'dni')], ['pra', dni('pra'), ile(dni('pra'), 'dzień', 'dni', 'dni')], ['zak', dni('zak'), ile(dni('zak'), 'raz', 'razy', 'razy')], ['egz', dni('egz'), ile(dni('egz'), 'dzień', 'dni', 'dni')], ['wol', dni('wol'), ile(dni('wol'), 'dzień', 'dni', 'dni')]].filter(x => x[1]);
  root.append(h('header', { class: 'kd' }, vh('Kalendarz'), h('div', { class: 'kd-g' }, h('h2', {}, MIES[M - 1], ' ', h('span', {}, String(Y))), h('div', { class: 'hz-n' }, ym !== ctx.date.slice(0, 7) && guzik('Dziś', () => ust({ m: null, d: null }), { cls: 'is-cicho is-m' }), ym > min && okragly('lewo', 'Poprzedni miesiąc', () => ust({ m: krok(ym, -1), d: null })), ym < max && okragly('prawo', 'Następny miesiąc', () => ust({ m: krok(ym, 1), d: null })))),
    h('div', { class: 'kd-l', role: 'group', 'aria-label': 'Pokaż tylko' }, sumy.map(([k, , t]) => h('button', { type: 'button', 'data-dz': k, 'aria-pressed': String(f === k), onclick: () => ust({ k: f === k ? null : k }) }, h('i', {}), h('span', {}, NAZ[k]), h('b', {}, t))))));
  const kom = D.map((r, i) => { const d = r.date, l = Z[i], poza = r.outside && !r.zero;
    return h('button', { type: 'button', class: `kc${d === ctx.date ? ' is-dzis' : ''}${d < ctx.date ? ' is-min' : ''}${poza ? ' is-0' : ''}`, 'aria-pressed': String(d === wd), 'aria-label': `${dayName(d)}, ${longDate(d)}: ${poza ? 'poza planem' : l.map(x => x[1]).join(', ') || 'bez zajęć'}`, style: poza ? null : niebo17(d), onclick: () => ust({ d }) },
      h('b', {}, String(i + 1)), h('span', { class: 'kc-t' }, l.map(([k, t]) => h('span', { 'data-dz': k, class: f && f !== k ? 'is-cien' : '' }, t))), h('span', { class: 'kc-w' }, wieze(ctx, r).map(([k, w, O]) => h('i', { 'data-dz': k, class: f && f !== k ? 'is-cien' : '' }, w && h('u', {}, w), h('s', {}, O.map(o => h('em', { class: o }))))))); });
  const siatka = h('div', { class: 'kc-s' }, ['pn', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'].map(x => h('span', { class: 'ks-h' }, x)), [...Array(weekday(`${ym}-01`) - 1)].map(() => h('span', {})), kom);
  root.append(h('div', { class: 'kd-u' }, siatka, podglad(ctx, dzien(wd))));
}
function podglad(ctx, r) {
  const d = r.date, mk = r.meals?.reduce((a, m) => ({ p: a.p + m.total.p, c: a.c + m.total.c, f: a.f + m.total.f }), { p: 0, c: 0, f: 0 }), min = r.bloki.reduce((a, b) => a + (+b.minuty || 53), 0);
  if (r.outside && !r.zero) return h('section', { class: 'kal-d' }, h('h2', {}, dayName(d), h('span', {}, longDate(d))), h('p', { class: 'cichy' }, 'Dzień poza planem.'));
  const P = r.punkty.filter(p => p.prep == null && !['dom', 'wol', 'wor', 'sen'].includes(p.dz)), wid = new Set(), L = P.filter(p => { if (!p.sl.block && p.dz !== 'pra' || p.b) return true; const k = p.dz + p.tytul; if (wid.has(k)) return false; wid.add(k); return true; }).map(p => { if (p.b || !(p.sl.block || p.dz === 'pra')) return p; const l = P.filter(x => x.dz === p.dz && !x.b); return { ...p, do: l.at(-1).do, m1: l.at(-1).m1 }; });
  return h('section', { class: 'kal-d kp' }, h('div', { class: 'dn' }, h('h2', {}, d === ctx.date ? 'Dziś' : dayName(d), h('span', {}, longDate(d).replace(/ \d{4}$/, ''))), guzik('Cały plan', () => ctx.go('dzis', { s: 'dzien', d: d === ctx.date ? null : d }), { cls: 'is-cicho is-m', zn: 'prawo' })), sylwetka(ctx, r),
    h('dl', { class: 'kp-f' }, lit([r.bloki.length > 0 && ['Nauka', `${bloki(r.bloki.length)}, ${czas(min)}`], ['Trening', r.sessionLabel], !r.noDiet && ['Dieta', `${fmt(r.kcal)} kcal, ${r.dietVariant}`], !r.noDiet && ['Makro', h('span', { class: 'mak' }, makro(mk))], r.doses?.length > 0 && ['Suplementy', ile(r.doses.length, 'dawka', 'dawki', 'dawek')]]).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
    h('div', { class: 'wrs' }, L.map(p => wierszPunktu(p, ctx, { dzien: r }))));
}
// Najbliższe 14 dni do spisu modułów: godziny nauki, pisania, studiów i treningu jako słupki
const PD = ['mpw', 'cfa', 'pra', 'stu', 'tre'], dni14 = ctx => Array.from({ length: 14 }, (_, i) => dzien(addDays(ctx.date, i)));
export const godziny14 = ctx => Math.round(dni14(ctx).map(suma).reduce((a, x) => a + x.mpw + x.cfa + x.pra + x.stu, 0) / 60);
export function paskiDni(ctx) { const D = dni14(ctx), S = D.map(suma), mx = Math.max(...S.map(x => PD.reduce((a, k) => a + x[k], 0))); return h('span', { class: 'pd', 'aria-hidden': 'true' }, S.map((x, i) => h('span', {}, h('span', { class: 'pd-s' }, PD.slice().reverse().map(k => x[k] > 0 && h('i', { 'data-dz': k, style: { height: `${x[k] / mx * 100}%` } }))), h('b', {}, i ? dayShort(D[i].date) : 'dziś')))); }
