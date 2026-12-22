// Prototyp „Horyzont 2”: ten sam plan i te same obliczenia co w aplikacji 2027, nowa warstwa wyglądu. Dane użytkowania są przykładowe.
import { h, znak, hm, min0, guzik, okragly, zakladki, dataKrotka } from './kit.js';
import { magazyn } from './store.js';
import { dzien, terazPunkt } from './dzien.js';
import { dzis } from './dzis.js';
import { nauka, eksportBlokow } from './nauka.js';
import { trening } from './trening.js';
import { dieta, zakupyPlyta, eksportZapasow } from './dieta.js';
import { wiecej } from './wiecej.js';
import { skupienie } from './skupienie.js';
import { stojak } from './stojak.js';
import { pokaz } from './pokaz.js';
import { rokDane } from './rok.js';
import { nieboTeraz } from './sceny.js';
import { stuk, sygnal, gotowy } from './dzwiek.js';
import { dayName, dayShort, shortDate, today } from '#app/core/dates.js';
import { inPlan, PLAN_START } from '#app/core/resolver.js';

const WID = { dzis, nauka, trening, dieta, wiecej, skupienie, stojak }, PELNE = new Set(['skupienie', 'stojak']);
const SZYNA = [['dzis', 'Dziś', 'dzis', {}], ['nauka', 'Nauka', 'nauka', {}], ['trening', 'Trening', 'trening', {}], ['dieta', 'Dieta', 'dieta', {}], ['dieta', 'Suplementy', 'suplementy', { w: 'suplementy' }], ['dieta', 'Zapasy', 'zapasy', { w: 'zapasy' }], ['dieta', 'Meal prep', 'mealprep', { w: 'mealprep' }], ['wiecej', 'Kalendarz', 'kalendarz', { w: 'kalendarz' }], ['wiecej', 'Pielęgnacja', 'pielegnacja', { w: 'pielegnacja' }], ['wiecej', 'Rekompozycja', 'rekompozycja', { w: 'rekompozycja' }], ['wiecej', 'Bezpieczeństwo', 'bezpieczenstwo', { w: 'bezpieczenstwo' }], ['wiecej', 'Więcej', 'wiecej', {}]];

const root = document.getElementById('ap'), html = document.documentElement;
const ctx = {
  root, store: magazyn(), date: '2027-01-12', t: 1012, hhmm: '16:52', par: {}, mod: 'dzis', otwarte: new Set(), motyw: 'dark', wyborMotywu: null, szer: innerWidth,
  get dzien() { return dzien(this.date); },
  szerTresc() { return Math.max(300, document.getElementById('tresc')?.clientWidth || innerWidth); },
  // Szerokość wykresu w nagłówku modułu: na komputerze obok wykresu stoi liczba (--lw w arkuszu)
  szerWykres() { return this.szerTresc() - (innerWidth >= 1360 ? 480 : innerWidth >= 1000 ? 420 : 32); },
  go(mod, par = {}, miejsce = false, zawsze = false) {
    const czysty = Object.fromEntries(Object.entries(par).filter(([, v]) => v != null && v !== '')), q = new URLSearchParams(czysty).toString(), adres = `#/${mod}${q ? '?' + q : ''}`;
    const nowy = mod !== this.mod, inny = zawsze || nowy || WIDOK.some(k => (czysty[k] || '') !== (this.par[k] || '')), uklad = nowy || ['s', 'w', 'plan', 'v'].some(k => (czysty[k] || '') !== (this.par[k] || '')), rodzaj = uklad || zawsze ? 'widok' : 'dzien'; this.mod = mod; this.par = czysty;
    try { nowy || !miejsce ? history.pushState(null, '', adres) : history.replaceState(null, '', adres); } catch { /* piaskownica bez historii: widok i tak się zmienia */ }
    przejdz(inny ? rodzaj : null, () => rysuj(miejsce ? null : true, inny));
  },
  odswiez() { rysuj(null); },
  flash(txt, cofnij) { const e = document.getElementById('flash'); clearTimeout(this._f); e.replaceChildren(h('span', {}, txt), cofnij ? h('button', { type: 'button', onclick: () => { cofnij(); e.classList.remove('is-on'); } }, 'Cofnij') : ''); e.classList.add('is-on'); this._f = setTimeout(() => e.classList.remove('is-on'), 5000); },
  chwila(date, hhmm, mod = 'dzis', par = {}) { this._film = date === this.date && this.mod === 'dzis' && !this.par.s ? this.t : min0(hhmm) - 170; this.date = date; this.hhmm = hhmm; this.t = min0(hhmm); this.store.ustaw(date, hhmm); this.otwarte.clear(); this.go(mod, par, false, true); },
  praca() { let r = 0, d0 = 0; for (const w of rokDane()) for (const d of w.dni) { if (d.date < '2026-12-19') continue; const m = d.punkty.filter(p => p.dz === 'pra').reduce((a, p) => a + p.m1 - p.m0, 0); r += m; if (d.date <= this.date) d0 += m; } return { razem: r / 60, doDzis: d0 / 60, obrona: '21.06.2027' }; },
  zakupy() { return zakupyPlyta(this); },
  ustawMotyw(m) { this.wyborMotywu = m; motyw(); rysuj(null); },
  // Ustawienia urządzenia; prototyp trzyma je do zamknięcia strony
  ust: { tekst: 'st', gest: 'wy', ruch: 'pe', syg: 1, stuk: 0, start: 'dzis', pasek: ['dieta', 'trening', 'nauka'] },
  ustaw(k, v) { this.ust[k] = v; for (const x of ['tekst', 'gest', 'ruch']) html.dataset[`u${x}`] = this.ust[x]; rysuj(null); },
  syg(koniec) { if (this.ust.syg) (koniec ? sygnal : gotowy)(); },
  get spokojnie() { return bezRuchu.matches || this.ust.ruch === 'og'; },
  moduly: () => SZYNA.filter(x => !['dzis', 'wiecej', 'rekompozycja', 'bezpieczenstwo'].includes(x[2])).map(x => [x[2], x[1]]),
};
// Ruch tylko przy zmianie widoku: stare niebo rozsuwa się od linii horyzontu, a wykres wschodzi. Pierwsze otwarcie, filtry i odhaczanie strony nie ruszają.
const WIDOK = ['s', 'w', 'plan', 'v', 'd', 'b'], bezRuchu = matchMedia('(prefers-reduced-motion: reduce)'), scena = () => document.querySelector('#tresc>:is(.mp,.scena,.sk,.sj)');
function przejdz(rodzaj, f) {
  if (rodzaj !== 'widok' || ctx.spokojnie || document.hidden) return f();
  const st = scena(), dz = st?.dataset.dz, m0 = document.body.dataset.mod, c = getComputedStyle(st || html), v = n => c.getPropertyValue(n).trim(), B = st ? (v('--n1') ? [v('--n0'), v('--n1'), v('--n2')] : [v('--g0'), v('--g1'), v('--g2')]) : null;
  f(); const g = scena(), w = g?.querySelector('.sc,.os-t,.sy'); if (!w || !B || m0 === ctx.mod && dz === g.dataset.dz) return;   // zakładki w obrębie modułu: sam wschód wykresu
  const pod = w.matches('.sc') ? parseFloat(getComputedStyle(w).getPropertyValue('--pod')) || 0 : 0, k = h('div', { class: 'kurt', 'aria-hidden': 'true', style: { '--hy': `${Math.round(w.getBoundingClientRect().bottom - pod - g.getBoundingClientRect().top)}px`, '--k0': B[0], '--k1': B[1], '--k2': B[2] } }, h('i'), h('i'));
  if (getComputedStyle(g).position === 'static') g.style.position = 'relative'; g.append(k); setTimeout(() => k.remove(), 700);
}
// Odhaczony kafel i zapalone okna na wykresie rozbłyskują raz, po ponownym narysowaniu widoku
let klik = null; addEventListener('click', e => { const b = e.target.closest?.('#tresc button'); klik = b ? { l: b.getAttribute('aria-label'), c: b.getAttribute('aria-checked'), okna: okna() } : null; }, true);
const okna = () => [...document.querySelectorAll('#tresc .mp .sc :is(i,rect), #tresc .os-b, #tresc .sk .sc i')].map(e => /\b(on|is-ok)\b/.test(e.getAttribute('class') || ''));
function zaplon(m) {
  if (!klik) return; const { l, c, okna: o0 } = klik; klik = null; if (ctx.ust.stuk && l && c === 'false') stuk(); if (ctx.spokojnie) return;
  if (l && c !== null) { const e = [...m.querySelectorAll('[role=checkbox]')].find(x => x.getAttribute('aria-label') === l); if (e?.getAttribute('aria-checked') === 'true' && c !== 'true') e.classList.add('is-zaplon'); }
  const el = [...m.querySelectorAll('.mp .sc :is(i,rect), .os-b, .sk .sc i')], o1 = okna(); if (o1.length === o0.length) el.forEach((e, i) => { if (o1[i] && !o0[i]) e.classList.add('is-zaplon'); });
}
function motyw() { const w = ctx.wyborMotywu || html.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); ctx.motyw = w === 'light' ? 'light' : 'dark'; html.dataset.motyw = ctx.motyw; document.querySelector('meta[name=theme-color]')?.setAttribute('content', ctx.motyw === 'light' ? '#f5f5f3' : '#060608'); }

const KROTKO = { pra: 'Pisanie', wol: 'Wolne', tre: 'Trening', stu: 'Studia', egz: 'Egzamin', wor: 'Praca', sen: 'Sen', zak: 'Zakupy', dom: 'Dom' };
const krotko = p => p.b ? `${p.b.egzamin === 'MPW' ? 'MPW' : 'CFA'} ${p.b.blok}` : p.dz === 'jed' ? p.prep != null && !p.posilek ? 'Meal prep' : p.nazwa.split(/[ ,]/)[0] : KROTKO[p.dz] || p.nazwa;
const BARWA = { dzis: null, dieta: 'jed', trening: 'tre', nauka: 'mpw', wiecej: 'neu', suplementy: 'daw', zapasy: 'jed', mealprep: 'jed', kalendarz: 'neu', pielegnacja: 'daw', rekompozycja: 'tre', bezpieczenstwo: 'jed' };
const akt = (m, p) => ctx.mod === m && (p.w ? ctx.par.w === p.w : m === 'dieta' ? !['suplementy', 'zapasy', 'mealprep'].includes(ctx.par.w) : m === 'wiecej' ? !ctx.par.w || !SZYNA.some(x => x[0] === 'wiecej' && x[3].w === ctx.par.w) : true);
// Dolny pasek: trzy wybrane moduły i „Więcej”; podwidok otwarty spoza paska podświetla swój moduł nadrzędny
function pasek() { const l = [...ctx.ust.pasek.map(z => SZYNA.find(x => x[2] === z)), SZYNA.at(-1)], dok = l.findIndex(([m, , , q]) => ctx.mod === m && q.w && ctx.par.w === q.w), i = dok >= 0 ? dok : l.findIndex(([m, , , q]) => ctx.mod === m && !q.w); return l.map((x, j) => [...x, i >= 0 ? j === i : j === l.length - 1 && ctx.mod !== 'dzis']); }
function nawigacja() {
  const pasy = ['dok', 'szyna'].map(id => document.getElementById(id)), fok = pasy.map(e => [...e.children].indexOf(document.activeElement));
  const p = terazPunkt(ctx.date, ctx.t), f = p ? (ctx.t - p.m0) / (p.m1 - p.m0) : 0, C = 2 * Math.PI * 15, on = ctx.mod === 'dzis';
  const kr = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); kr.setAttribute('viewBox', '0 0 36 36'); kr.setAttribute('aria-hidden', 'true');
  for (const [k, a] of [['k-t', {}], ['k-w', { 'stroke-dasharray': `${C * f} ${C}`, transform: 'rotate(-90 18 18)' }]]) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); for (const [x, v] of Object.entries({ cx: 18, cy: 18, r: 15, class: k, ...a })) c.setAttribute(x, v); kr.append(c); }
  const krag = () => h('span', { class: 'dok-n', style: nieboTeraz(ctx) }, kr.cloneNode(true));
  const kap = h('button', { type: 'button', class: `dok-k${on ? ' is-on' : ''}`, 'data-dz': p?.dz || 'neu', 'aria-current': on ? 'page' : null, onclick: () => ctx.go('dzis') }, krag(), h('span', {}, h('b', {}, on || !p ? 'Dziś' : krotko(p)), h('span', {}, on || !p ? `${dayShort(ctx.date)} ${shortDate(ctx.date)}` : `do ${p.do}`)));
  document.getElementById('dok').replaceChildren(kap, ...pasek().map(([m, n, z, q, on2]) => h('button', { type: 'button', 'data-dz': BARWA[z], class: on2 ? 'is-on' : '', 'aria-current': on2 ? 'page' : null, onclick: () => ctx.go(m, q) }, znak(z), h('span', {}, n))));
  document.getElementById('szyna').replaceChildren(...SZYNA.map(([m, n, z, q]) => h('button', { type: 'button', 'data-dz': BARWA[z] || p?.dz || 'neu', class: akt(m, q) ? 'is-on' : '', 'aria-current': akt(m, q) ? 'page' : null, onclick: () => ctx.go(m, q) }, z === 'dzis' ? krag() : znak(z), h('span', {}, n))));
  fok.forEach((i, j) => { if (i >= 0) pasy[j].children[i]?.focus({ preventScroll: true }); });
}
let pierwszy = true;
function rysuj(gora, wschod) {
  motyw(); ctx.szer = innerWidth; const m = document.getElementById('tresc'), y = scrollY, wTresci = m.contains(document.activeElement) && document.activeElement !== m, fokus = wTresci ? document.activeElement.getAttribute('aria-label') : null;
  m.classList.toggle('is-wschod', !!wschod && !pierwszy);
  document.body.classList.toggle('is-pelny', PELNE.has(ctx.mod)); document.body.dataset.mod = ctx.mod;
  m.replaceChildren(); ctx.root = m; (WID[ctx.mod] || dzis)(m, ctx); nawigacja(); pokaz(document.getElementById('demo'), ctx);
  for (const b of m.querySelectorAll('.zakl [aria-pressed=true]')) { const z = b.parentElement.scrollWidth > b.parentElement.clientWidth + 2 ? b.parentElement : b.parentElement.parentElement; if (z.scrollWidth > z.clientWidth + 2) { const r = b.getBoundingClientRect(), q = z.getBoundingClientRect(); if (r.right > q.right - 8 || r.left < q.left) z.scrollLeft += r.left - q.left - (q.width - r.width) / 2; } }
  // Szerokie tabele przewija się w bok także z klawiatury
  for (const e of m.querySelectorAll('.tab-o')) if (e.scrollWidth > e.clientWidth + 1 || e.closest('details:not([open])')) { e.tabIndex = 0; e.setAttribute('role', 'region'); e.setAttribute('aria-label', `Tabela: ${e.closest('section,details')?.querySelector('h2,h3,summary')?.textContent || 'przewijanie w bok'}`); }
  if (!gora && !wschod) zaplon(m); klik = null;
  if (gora) { scrollTo(0, 0); if (wTresci) m.focus({ preventScroll: true }); pierwszy = false; } else { scrollTo(0, y); if (fokus) [...m.querySelectorAll('[aria-label]')].find(e => e.getAttribute('aria-label') === fokus)?.focus({ preventScroll: true }); }
}
const zAdresu = () => { const [m, q] = (location.hash.replace(/^#\/?/, '') || 'dzis').split('?'); ctx.mod = WID[m] ? m : 'dzis'; ctx.par = Object.fromEntries(new URLSearchParams(q || '')); };

ctx.store.ustaw(ctx.date, ctx.hhmm);
const s0 = globalThis.claude?.hot?.data; if (s0?.date) { ctx.date = s0.date; ctx.hhmm = s0.hhmm; ctx.t = min0(s0.hhmm); ctx.wyborMotywu = s0.motyw; Object.assign(ctx.ust, s0.ust); for (const x of ['tekst', 'gest', 'ruch']) html.dataset[`u${x}`] = ctx.ust[x]; ctx.store.ustaw(ctx.date, ctx.hhmm); }
zAdresu(); rysuj(true);
addEventListener('popstate', () => { zAdresu(); przejdz('widok', () => rysuj(true, true)); });
addEventListener('hashchange', () => { const [m] = location.hash.replace(/^#\/?/, '').split('?'); if (WID[m] && m !== ctx.mod) { zAdresu(); rysuj(true); } });
let sz = innerWidth, tr; addEventListener('resize', () => { if (innerWidth === sz) return; sz = innerWidth; clearTimeout(tr); tr = setTimeout(() => rysuj(null), 120); });
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => rysuj(null));
new MutationObserver(() => { const p = ctx.motyw; motyw(); if (p !== ctx.motyw) rysuj(null); }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
globalThis.claude?.hot?.snapshot?.(() => ({ date: ctx.date, hhmm: ctx.hhmm, motyw: ctx.wyborMotywu, ust: ctx.ust })); globalThis.claude?.hot?.ready?.();
addEventListener('claude:export', e => { const w = e.detail?.setRows; if (!w) return; if (document.getElementById('harm')) w('#harm', eksportBlokow(ctx)); if (document.getElementById('zap-l')) w('#zap-l', eksportZapasow(ctx)); });
globalThis.__h = ctx;
