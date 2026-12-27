// D-132: Praca dyplomowa — własny moduł (wcześniej widok `#/mpw?v=praca`, D-128). Tylko odczyt planu pisania z planu dnia: zdarzeń wykonania pisania
// nie ma, więc liczby to godziny w planie. „Horyzont”: study_hz_thesis.js; „Poprzedni”: ten sam plan z istniejących części.
import { h, add, fmt, plural } from '../ui/dom.js';
import { section, stat, statGrid } from '../ui/components.js';
import { isHoryzont } from '../ui/prefs.js';
import { dayShort, diffDays, shortDate } from '../core/dates.js';
import { minLabel } from '../core/calc/now.js';
import { thesisInfo } from '../core/resolver.js';
import { minutes, nextDue, thesisPlan } from './dzis_hz_panel.js';
import { stagesOf } from './praca_data.js';
import { monthName } from './study_hz_plan.js';
import { planTabs } from './study_hz.js';
import { thesisView } from './study_hz_thesis.js';

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderPraca(root, ctx) {
  if (isHoryzont()) { root.classList.add('is-hz'); thesisView(root, ctx, planTabs('thesis')); return; }
  const T = thesisPlan(), N = nextDue(ctx.today), I = thesisInfo(), sum = l => l.reduce((a, x) => a + minutes(x.l), 0), past = T.filter(x => x.d < ctx.today), toN = N ? diffDays(ctx.today, N.date) : -1;
  /** @type {Record<string, any[]>} */ const M = {}; for (const x of T) (M[x.d.slice(0, 7)] ||= []).push(x);
  add(root, h('h1', {}, 'Praca dyplomowa'),
    statGrid(stat('W planie', minLabel(sum(T)), `${T.length} dni pisania`), stat('Za Tobą', minLabel(sum(past)), 'godziny w planie'),
      Object.entries(I.parts).map(([k, v]) => stat(v.short, minLabel(sum(T.filter(x => x.l[0].sl.thesis === k))), `termin ${shortDate(I.deadlines.filter(x => x.part === k).at(-1).date)}`)),
      N && stat(N.text, `${shortDate(N.date)}.${N.date.slice(0, 4)}`, toN > 0 ? `za ${toN} ${plural(toN, 'dzień', 'dni', 'dni')}` : 'dziś')),
    Object.entries(M).map(([k, l]) => section(`th-${k}`, `${monthName(k)}, ${fmt(sum(l) / 60, 1)} h`, h('ul', { class: 'tech-list th-list' }, l.map(x => h('li', { class: x.d < ctx.today ? 'muted' : null },
      h('a', { href: `#/dzis?d=${x.d}` }, `${dayShort(x.d)} ${shortDate(x.d)}`), ` ${x.l[0].from}–${x.l[x.l.length - 1].to}, ${minLabel(minutes(x.l))}. ${stagesOf(x)}`))))));
}
