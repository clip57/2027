// Sylwetka dnia: prawdziwe niebo tej daty od rana do nocy, a na horyzoncie zajęcia jako wieże. Miara godzin jest w każdym dniu ta sama.
import { h } from './kit.js';
import { nieba, pasNieba } from './horyzont.js';
import { zrobiony, zalegly } from './czesci.js';

const WYS = { mpw: 100, cfa: 100, pra: 100, stu: 100, egz: 100, tre: 82, wor: 62, jed: 40, zak: 40, sen: 30, dom: 14, wol: 14 };
export const stanPunktu = (ctx, d, p) => (p.b ? (zrobiony(ctx, p.b) ? 'ok' : zalegly(ctx, p.b) ? 'zal' : 'plan') : d.date < ctx.date || (d.date === ctx.date && p.m1 <= ctx.t) ? 'min' : 'plan');
export function sylwetka(ctx, d, { a = 405, b = 1440, litery = true, cls = '' } = {}) {
  const pr = m => (Math.max(a, Math.min(b, m)) - a) / (b - a) * 100;
  return h('div', { class: `sy ${cls}`, 'aria-hidden': 'true' }, pasNieba(nieba(d.date, a, b, 32)),
    h('span', { class: 'sy-w' }, d.punkty.filter(p => p.m0 < b && p.m1 > a).map(p => h('i', { class: `is-${stanPunktu(ctx, d, p)}`, 'data-dz': p.dz, style: { left: `${pr(p.m0).toFixed(2)}%`, width: `calc(${(pr(p.m1) - pr(p.m0)).toFixed(2)}% - 1.5px)`, height: `${WYS[p.dz] || 14}%` } }, p.b && litery ? p.b.blok : null))),
    d.date === ctx.date && h('u', { style: { left: `${pr(ctx.t).toFixed(2)}%` } }));
}
