// Stojak: telefon poziomo przy biurku albo na siłowni. Tłem jest niebo całego dnia z zajęciami na horyzoncie, na nim zegar i bieżące zajęcie.
import { h, fmt, nb, okragly, zIlu, czas } from './kit.js';
import { terazPunkt } from './dzien.js';
import { sylwetka } from './sylwetka.js';
import { cz, planOf, nazwaZr, skladnikiTxt } from './czesci.js';
import { nastepna } from './serie.js';
import { spec } from './cwicz.js';
import { prepPunktu } from './kroki.js';
import { cwDnia } from './trening.js';
import { dayName, shortDate } from '#app/core/dates.js';

export function stojak(root, ctx) {
  const d = ctx.dzien, p = terazPunkt(ctx.date, ctx.t), n = d.punkty.find(x => p && x.m0 >= p.m1 && !['dom', 'neu', 'wol', p.dz === 'wor' ? 'wor' : ''].includes(x.dz)), zost = p ? p.m1 - ctx.t : 0; let tyt = p?.nazwa || '', nad = '', szcz = [];
  if (p?.b) { const o = cz(p.b), w = o.wiersze[0]; nad = `${planOf(p.b).nazwa}, blok ${p.b.blok}`; szcz = o.wiersze.slice(0, 3).map(x => [[x.kod, o.wiersze.length > 1 ? null : nazwaZr(x)].filter(Boolean).join(' '), [...x.strony.slice(0, 1).map(([k, v]) => `${k === 'PDF' ? 'PDF' : 'str.'} ${v}`), x.zad && `zad. ${x.zad}`].filter(Boolean).join(', ') || x.zakres[0]]); if (!w && o.pula) szcz = o.pula[0].testy.map(t => [t.k, t.nr]); }
  else if (p?.dz === 'tre') { const m = nastepna(ctx, cwDnia(d)); nad = d.sessionName; if (m && p.klucz === 'main') { const q = spec(m.e); tyt = m.e.name; szcz = [['Seria', `${m.s} z ${m.e.seriesToday}`], ['Plan', `${m.e.seriesToday} × ${q.reps}`], ['Przerwa', q.rest]]; } }
  else if (p?.prep != null) { const q = prepPunktu(ctx, p); nad = `Meal prep, ${q.ok} z ${zIlu(q.n, 'kroku', 'kroków')}`; if (q.nx) { tyt = q.k.tytul; szcz = [[`Krok ${q.i + 1} z ${q.k.kroki.length}`, q.nx.txt]]; } }
  else if (p?.posilek) { nad = `${fmt(p.posilek.total.kcal)} kcal`; szcz = [['Skład', skladnikiTxt(p.posilek)]]; }
  root.append(h('section', { class: 'sj-o' }, h('div', { class: 'sj', 'data-dz': p?.dz || 'neu', role: 'group', 'aria-label': 'Widok na stojak' }, sylwetka(ctx, d), h('div', { class: 'sj-w' },
    h('header', {}, h('p', {}, h('span', {}, `${dayName(ctx.date)} ${shortDate(ctx.date)}`), n && h('b', {}, `potem ${n.od} ${n.b ? `${planOf(n.b).nazwa}, blok ${n.b.blok}` : n.nazwa}`)), okragly('x', 'Zamknij widok na stojak', () => ctx.go('dzis'))),
    h('div', { class: 'sj-c' }, h('p', { class: 'sj-t' }, h('time', {}, ctx.hhmm), p && h('span', {}, `do ${p.do}, zostało ${czas(zost)}`)),
      h('div', {}, nad && h('p', {}, nad), h('h1', { class: tyt.length > 44 ? 'is-dl' : null }, nb(tyt)), h('dl', { class: p?.posilek || p?.prep != null ? 'is-dl' : null }, szcz.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, nb(v || '')))))))))));
}
