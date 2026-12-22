// Pasek i menu prototypu: wybór chwili dnia, motyw, spis informacji. Tej warstwy nie będzie w aplikacji.
import { h, znak, okragly, fmt, min0 } from './kit.js';
import { niebo, slonce } from './horyzont.js';
import { dayShort, shortDate } from '#app/core/dates.js';

export const CHWILE = [
  ['mpw', 'MPW, blok w toku', '2027-01-12', '16:52', 'dzis'], ['cfa', 'CFA, zadania', '2026-12-22', '12:25', 'dzis'], ['tre', 'Trening, seria w toku', '2027-01-12', '18:41', 'dzis'], ['jed', 'Obiad', '2027-01-13', '16:25', 'dzis'],
  ['mpw', 'Arkusz MPW z egzaminów KNF', '2027-02-21', '16:45', 'dzis'], ['cfa', 'Arkusz LES', '2027-05-01', '11:30', 'dzis'], ['cfa', 'CFA po pracy', '2027-04-07', '15:45', 'dzis'], ['stu', 'Sobota ze studiami', '2027-01-09', '10:20', 'dzis'], ['pra', 'Pisanie pracy dyplomowej', '2027-04-10', '08:20', 'dzis'], ['daw', 'Dawki po południu', '2027-01-12', '17:16', 'dzis'], ['mpw', 'Dzień egzaminu MPW', '2027-03-20', '10:15', 'dzis'], ['neu', 'Koniec dnia', '2027-01-12', '22:58', 'dzis'],
];
const nieboO = (d, t) => { const n = niebo(slonce(d, min0(t))); return { '--n0': n[0], '--n1': n[1], '--n2': n[2], '--n3': n[3] }; };
export function pokaz(el, ctx) {
  const zmiany = ctx.store.zmiany;
  el.replaceChildren(h('button', { type: 'button', class: 'demo-b', 'aria-haspopup': 'dialog', onclick: () => otworz(ctx) }, h('b', {}, 'Prototyp'), h('span', {}, `${dayShort(ctx.date)} ${shortDate(ctx.date)}, ${ctx.hhmm}`), h('span', { class: 'demo-c' }, 'Zmień chwilę', znak('dol', 18)))); void zmiany;
}
function otworz(ctx) {
  const teraz = new Date(), iso = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw', dateStyle: 'short', timeStyle: 'short' }).format(teraz).split(' ');
  const D = h('dialog', { class: 'ark-d', 'aria-labelledby': 'ad-h' }), zamk = () => { D.close(); D.remove(); }, idz = (d, t, m, p) => { zamk(); ctx.chwila(d, t, m, p); };
  const poz = (dz, n, d, t, m, p) => h('button', { type: 'button', 'data-dz': dz, style: nieboO(d, t), class: ctx.date === d && ctx.hhmm === t ? 'is-on' : '', onclick: () => idz(d, t, m, p) }, h('b', {}, n), h('span', {}, `${dayShort(d)} ${shortDate(d)}, ${t}`));
  D.append(h('header', {}, h('h2', { id: 'ad-h' }, 'Wybierz chwilę'), okragly('x', 'Zamknij', zamk)), h('p', { class: 'cichy' }, 'Plan jest prawdziwy, z aplikacji. Odhaczenia, ciężary i stany zapasów są przykładowe. Możesz klikać wszystko, nic się nie zapisuje.'),
    h('div', { class: 'ad-l' }, CHWILE.map(c => poz(...c)), poz('neu', 'Teraz naprawdę', iso[0], iso[1], 'dzis')),
    h('div', { class: 'ad-m', role: 'group', 'aria-label': 'Motyw' }, [['dark', 'Ciemny'], ['light', 'Jasny'], [null, 'Jak w systemie']].map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String((ctx.wyborMotywu || null) === k), onclick: () => { ctx.ustawMotyw(k); zamk(); } }, n))),
    h('div', { class: 'ad-s' }, h('button', { type: 'button', class: 'g', onclick: () => { zamk(); ctx.go('wiecej', { w: 'spis' }); } }, h('span', {}, 'Gdzie są informacje z obecnego wyglądu')), ctx.store.zmiany > 0 && h('button', { type: 'button', class: 'g is-cicho', onclick: () => { ctx.store.wyczysc(); zamk(); ctx.odswiez(); } }, h('span', {}, `Cofnij swoje zmiany (${fmt(ctx.store.zmiany)})`))));
  D.addEventListener('click', e => { if (e.target === D) zamk(); }); D.addEventListener('cancel', e => { e.preventDefault(); zamk(); });
  document.body.append(D); D.showModal();
}
