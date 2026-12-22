// Rok: godziny tygodnia jako miasto na horyzoncie, egzaminy jako maszty ze światłem. Niebo nad każdym tygodniem jest prawdziwe: o godzinie 17:00.
import { h, s, znak, fmt, nb, ile, dataKrotka } from './kit.js';
import { dzien } from './dzien.js';
import { suma } from './tydzien.js';
import { niebo, slonce, pasNieba } from './horyzont.js';
import { SRC } from '#app/core/data.js';
import { addDays, diffDays, shortDate, dayShort } from '#app/core/dates.js';
import { mondayOf } from '#app/core/calc/week.js';
import { PLAN_START, PLAN_END } from '#app/core/resolver.js';

const KOL = [['mpw', 'MPW'], ['cfa', 'CFA'], ['pra', 'Praca dyplomowa'], ['stu', 'Studia'], ['tre', 'Trening']];
let pam = null;
export function rokDane() {
  if (pam) return pam;
  const T = []; for (let m = mondayOf(PLAN_START); m <= PLAN_END; m = addDays(m, 7)) { const w = { od: m, mpw: 0, cfa: 0, pra: 0, stu: 0, tre: 0, dni: [] }; for (let i = 0; i < 7; i++) { const d = addDays(m, i); if (d < PLAN_START || d > PLAN_END) continue; const x = dzien(d), q = suma(x); for (const [k] of KOL) w[k] += q[k]; w.dni.push(x); } T.push(w); }
  return (pam = T);
}
export function rok(scena, ctx, data, hz, root) {
  const T = rokDane(), W = ctx.szerTresc() - (innerWidth >= 1000 ? 80 : 32), H = W > 760 ? 250 : 196, G = W > 760 ? 76 : 70, mx = Math.max(...T.map(w => KOL.reduce((a, [k]) => a + w[k], 0))), st = W / T.length, iD = T.findIndex(w => ctx.date >= w.od && ctx.date < addDays(w.od, 7));
  const EG = [['MPW', SRC.mpw.exam, 'mpw'], ['CFA', SRC.cfa.exam, 'cfa'], ['Obrona', '2027-06-21', 'pra']], X = d => (diffDays(T[0].od, d) + .5) / (T.length * 7) * W;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H + G}`, width: W, height: H + G, 'aria-hidden': 'true' });
  T.forEach((w, i) => { let y = H + G; for (const [k] of KOL) { const v = w[k] / mx * H; if (v < .5) continue; y -= v; svg.append(s('rect', { x: (i * st + .75).toFixed(2), y: y.toFixed(2), width: Math.max(1, st - 1.5).toFixed(2), height: Math.max(.5, v - 1).toFixed(2), class: 'rk', 'data-dz': k, 'data-st': i < iD ? 'ok' : i === iD ? 'ter' : 'plan' })); } });
  EG.forEach(([n, d, k], i) => { const x = X(d), y = 8 + i * 21; svg.append(s('rect', { x: x - .75, y, width: 1.5, height: H + G - y, class: 'rk-m' }), s('circle', { cx: x, cy: y, r: 4.5, class: 'rk-s' }), s('text', { x: x + 10, y: y + 5, class: 'rk-t' }, `${n} ${shortDate(d)}`)); });
  const x0 = X(ctx.date); svg.append(s('rect', { x: x0 - 1, y: G - 22, width: 2, height: H + 22, class: 'rk-n' })); scena.style.setProperty('--f', ((x0 + (innerWidth >= 1000 ? 40 : 16)) / ctx.szerTresc()).toFixed(4));
  const zn = s('rect', { y: G - 6, width: st, height: H + 6, class: 'rk-z' }); svg.append(zn);
  const os = h('div', { class: 'rok-w', role: 'slider', tabindex: '0', 'aria-label': 'Tydzień', 'aria-valuemin': 0, 'aria-valuemax': T.length - 1 }, svg), opis = h('div', { class: 'rok-o', 'aria-live': 'polite' });
  const mies = h('div', { class: 'rok-m', 'aria-hidden': 'true' }, Array.from({ length: 13 }, (_, i) => `${2026 + Math.floor((11 + i) / 12)}-${String((11 + i) % 12 + 1).padStart(2, '0')}-01`).filter((d, i) => d <= PLAN_END && (W > 500 || i % 2 === 0)).map(d => h('span', { style: { left: `${(diffDays(T[0].od, d) / (T.length * 7) * W).toFixed(1)}px` } }, ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'][+d.slice(5, 7) - 1])));
  const wyb = i => { i = Math.max(0, Math.min(T.length - 1, i)); os._i = i; const w = T[i]; zn.setAttribute('x', i * st); const r = KOL.reduce((a, [k]) => a + w[k], 0); const op = `${shortDate(w.od)}–${shortDate(addDays(w.od, 6))}`; os.setAttribute('aria-valuenow', i); os.setAttribute('aria-valuetext', `Tydzień ${op}: ${KOL.filter(([k]) => w[k]).map(([k, n]) => `${n} ${fmt(w[k] / 60, 1)} h`).join(', ')}`);
    const fak = [...new Set(w.dni.filter(d => d.blocks).map(d => `${dayShort(d.date)} ${d.blocks.short}`))];
    opis.replaceChildren(h('h2', {}, i === iD ? 'Ten tydzień' : 'Tydzień', h('span', {}, op)), h('dl', { class: 'rok-l' }, KOL.map(([k, n]) => h('div', { 'data-dz': k, class: w[k] ? '' : 'is-0' }, h('dt', {}, n), h('dd', {}, `${fmt(w[k] / 60, 1)} h`))), h('div', { class: 'raz' }, h('dt', {}, 'Razem'), h('dd', {}, `${fmt(r / 60, 1)} h`))), fak.length ? h('p', { class: 'cichy' }, nb(fak.join(', '))) : ''); };
  const zPkt = e => wyb(Math.floor((e.clientX - os.getBoundingClientRect().left) / st));
  os.addEventListener('pointerdown', zPkt); os.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) zPkt(e); }); os.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') wyb(iD); });
  os.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (k) { e.preventDefault(); wyb(os._i + k); } });
  const kam = []; for (const [n, d, k] of EG) kam.push([d, k, n === 'Obrona' ? 'Obrona pracy dyplomowej' : `Egzamin ${n}`]);
  const stu = T.flatMap(w => w.dni).filter(d => d.blocks?.kind === 'studia'); const zj = {}; for (const d of stu) (zj[d.blocks.desc] ||= []).push(d.date); for (const [n, l] of Object.entries(zj)) kam.push([l[0], 'stu', `${n.replace('Studia podyplomowe — ', 'Studia: ')}${l.length > 1 ? `, ${l.length} dni` : ''}`]);
  for (const f of (SRC.phases.phases || [])) if (f.from) kam.push([f.from, 'tre', `Trening: faza ${f.phase}`]);
  for (const x of SRC.mpw.D.mockCFA) kam.push([x, 'mpw', `Arkusz MPW z ${SRC.mpw.D.simTest[x]}`]); for (const x of SRC.cfa.D.mockCFA) kam.push([x, 'cfa', 'Arkusz LES 2027']);
  const l = kam.filter(k => k[0] >= ctx.date).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  scena.classList.add('is-cicha'); scena.dataset.dz = 'neu'; hz.querySelector('.nb').replaceChildren(pasNieba(T.map(w => niebo(slonce(addDays(w.od, 3), 1020)))));
  hz.append(h('div', { class: 'rok-c' }, os, mies)); hz.style.setProperty('--os-h', '34px'); scena.append(h('div', { class: 'rok' }, opis, h('p', { class: 'rok-p' }, 'Niebo nad tygodniami: godzina 17:00 w Warszawie, od zimy przez lato do zimy.')));
  root.append(h('section', { class: 'rok is-dol' }, h('section', { class: 'kam' }, h('h2', {}, 'Przed Tobą'), h('ol', {}, l.map(([d, k, n]) => h('li', { 'data-dz': k }, h('time', {}, `${dayShort(d)} ${shortDate(d)}`), h('span', {}, nb(n)), h('b', {}, d === ctx.date ? 'dziś' : `za ${ile(diffDays(ctx.date, d), 'dzień', 'dni', 'dni')}`)))))));
  wyb(iD);
}
