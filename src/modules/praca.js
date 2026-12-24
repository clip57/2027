// D-132: Praca dyplomowa — własny moduł (wcześniej widok `#/mpw?v=praca`, D-128). Tylko odczyt planu pisania z planu dnia: zdarzeń wykonania pisania
// nie ma, więc liczby to godziny w planie. „Horyzont”: study_hz_thesis.js; „Poprzedni”: ten sam plan z istniejących części.
import { h, add, fmt, plural } from '../ui/dom.js';
import { section, stat, statGrid } from '../ui/components.js';
import { isHoryzont } from '../ui/prefs.js';
import { dayShort, diffDays, shortDate } from '../core/dates.js';
import { minLabel } from '../core/calc/now.js';
import { defence, minutes, thesisPlan } from './dzis_hz_panel.js';
import { monthName } from './study_hz_plan.js';
import { planTabs } from './study_hz.js';
import { thesisView } from './study_hz_thesis.js';

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderPraca(root, ctx) {
  if (isHoryzont()) { root.classList.add('is-hz'); thesisView(root, ctx, planTabs('thesis')); return; }
  const T = thesisPlan(), D = defence(), sum = l => l.reduce((a, x) => a + minutes(x.l), 0), past = T.filter(x => x.d < ctx.today), toD = D ? diffDays(ctx.today, D) : -1;
  /** @type {Record<string, any[]>} */ const M = {}; for (const x of T) (M[x.d.slice(0, 7)] ||= []).push(x);
  add(root, h('h1', {}, 'Praca dyplomowa'),
    statGrid(stat('W planie', minLabel(sum(T)), `${T.length} dni pisania`), stat('Za Tobą', minLabel(sum(past)), 'godziny w planie'),
      D && stat('Obrona', `${shortDate(D)}.${D.slice(0, 4)}`, toD > 0 ? `za ${toD} ${plural(toD, 'dzień', 'dni', 'dni')}` : toD === 0 ? 'dziś' : 'po obronie')),
    Object.entries(M).map(([k, l]) => section(`th-${k}`, `${monthName(k)}, ${fmt(sum(l) / 60, 1)} h`, h('ul', { class: 'tech-list th-list' }, l.map(x => h('li', { class: x.d < ctx.today ? 'muted' : null },
      h('a', { href: `#/dzis?d=${x.d}` }, `${dayShort(x.d)} ${shortDate(x.d)}`), ` ${x.l[0].from}–${x.l[x.l.length - 1].to}, ${minLabel(minutes(x.l))}`))))));
}
