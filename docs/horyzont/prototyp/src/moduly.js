// Wspólne części modułów: pole koloru na górze, wykres z odczytem pod palcem, paski postępu, pola formularza
import { h, s, znak, fmt, nb } from './kit.js';

export const vh = t => h('h1', { class: 'vh' }, t);
export const lit = l => l.filter(x => x != null && x !== false && x !== '' && x !== 0);
// Nagłówek modułu: niebo (zakładki, największa liczba), wykres stojący na horyzoncie i ziemia (odczyt, bieżąca pozycja, fakty).
// `f` to miejsce światła na wykresie, ułamek szerokości od 0 do 1: dziś, bieżący posiłek, następna dawka.
// `dol` to wysokość podpisów pod horyzontem (w pikselach), które należą do wykresu
export function pole({ dz, nazwa, piv, wid, t, jed, id, tytul, pod, o, a, r, srodek, f = .5, dol = 0, fakty = [], zakl, cls = '' }) {
  const zn = String(t).length, wykres = srodek?._wykres || srodek, odczyt = srodek?._odczyt;
  return h('header', { class: `mp ${cls}`, 'data-dz': dz, style: { '--f': f.toFixed(4), '--pod': `${dol}px` } }, vh(nazwa),
    h('div', { class: 'mp-nb' }, piv && h('div', { class: 'mp-p' }, piv), wid && h('div', { class: 'mp-w' }, wid),
      h('div', { class: 'mp-g' }, h('p', { class: 'pl-t' }, h('b', { class: zn > 4 ? 'is-5' : zn > 3 ? 'is-4' : null }, t), jed && h('span', {}, jed)), id && h('p', { class: 'pl-id' }, id)),
      h('div', { class: `sc${wykres ? '' : ' is-pusta'}` }, wykres)),
    h('div', { class: 'mp-zi' }, odczyt, (tytul || pod || o || a || r) && h('div', { class: 'mp-l' }, tytul && h('h2', { class: String(tytul).length > 56 ? 'is-dlt' : null }, nb(tytul)), pod && h('p', { class: 'pl-p' }, pod), o && h('div', { class: 'mp-o' }, o), a && h('div', { class: 'pl-a' }, a), r),
      lit(fakty).length > 0 && h('dl', { class: 'mp-f' }, lit(fakty).map(([k, v, m]) => h('div', {}, h('dt', {}, k), h('dd', {}, v, m && h('small', {}, m)))))),
    zakl);
}
// Wykres jako suwak: wskaźnik, dotyk albo strzałki wybierają pozycję, odczyt pojawia się pod spodem
export function badacz(svg, { label, n, start = 0, opis, wyb = () => {}, klik, cls = '' }) {
  const txt = h('p', { class: 'bad-t', 'aria-live': 'polite' }), el = h('div', { class: `bad ${cls}`, role: 'slider', tabindex: '0', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': n - 1 }, svg);
  let i = start, f0; const swiatlo = k => { const p = el.closest('.mp,.scn'); if (!p) return; f0 ??= p.style.getPropertyValue('--f'); p.style.setProperty('--f', k == null ? f0 : ((k + .5) / n).toFixed(4)); }; // światło idzie za palcem i wraca do bieżącej chwili
  const ust = k => { i = Math.max(0, Math.min(n - 1, k)); const o = opis(i); el.setAttribute('aria-valuenow', i); el.setAttribute('aria-valuetext', o.join(' ')); txt.replaceChildren(...o.map((x, j) => h(j ? 'span' : 'b', {}, x))); wyb(i); swiatlo(i); };
  const zP = e => { const r = el.getBoundingClientRect(); ust(Math.floor((e.clientX - r.left) / r.width * n)); };
  el.addEventListener('pointerdown', zP); el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) zP(e); }); el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { ust(start); swiatlo(null); } });
  if (klik) el.addEventListener('click', () => klik(i));
  el.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7 }[e.key]; if (k) { e.preventDefault(); ust(i + k); } else if (e.key === 'Enter' && klik) klik(i); });
  ust(start); const cale = h('div', { class: 'bad-o' }, el, txt); cale._wykres = el; cale._odczyt = txt; return cale;
}
// Wykres w treści strony: własne małe niebo, dane na horyzoncie, odczyt i legenda na ziemi
export const okno = (dz, tytul, b, { f = .5, leg, pod, cls = '' } = {}) => h('section', { class: `scn ${cls}`, 'data-dz': dz, style: { '--f': f.toFixed(4) } }, h('h2', {}, tytul), pod && h('p', { class: 'scn-p' }, pod), h('div', { class: 'sc' }, b?._wykres || b), h('div', { class: 'scn-z' }, b?._odczyt, leg));
// Pasek postępu: do 48 pozycji każda jest osobną komórką, dalej jeden pasek z podziałem
export function pasek(n, ok, zal = 0, dz) {
  const opis = `${ok} z ${n}${zal ? `, zaległe ${zal}` : ''}`;
  if (n <= 48) return h('span', { class: 'pask', 'data-dz': dz, role: 'img', 'aria-label': opis }, [...Array(n)].map((_, i) => h('i', { class: i < ok ? 'on' : i < ok + zal ? 'zal' : '' })));
  return h('span', { class: 'pask is-c', 'data-dz': dz, role: 'img', 'aria-label': opis }, ok > 0 && h('i', { class: 'on', style: { flex: ok } }), zal > 0 && h('i', { class: 'zal', style: { flex: zal } }), n - ok - zal > 0 && h('i', { style: { flex: n - ok - zal } }));
}
export const pasekWiersz = ({ dz, tytul, pod, wart, n, ok, zal }) => h('li', { class: 'pw', 'data-dz': dz }, h('p', {}, h('b', {}, nb(tytul)), h('strong', {}, wart ?? `${ok} z ${n}`)), pasek(n, ok, zal, dz), pod && h('small', {}, nb(pod)));
export const szukajka = (label, wart, on, ph) => h('label', { class: 'szuk' }, znak('szukaj', 20), h('input', { type: 'search', 'aria-label': label, placeholder: ph || label, value: wart || '', oninput: e => on(e.target.value) }));
export const wybor = (label, op, wart, on) => h('label', { class: 'pw-s' }, h('span', {}, label), h('select', { 'aria-label': label, onchange: e => on(e.target.value) }, op.map(([k, n]) => h('option', { value: k, selected: k === wart || null }, n))));
export const pole1 = (label, el) => h('label', { class: 'pf' }, h('span', {}, label), el);
export const przel = (label, on, onclick) => h('button', { type: 'button', role: 'switch', 'aria-checked': String(!!on), class: 'prz', onclick }, h('span', {}, label), h('i', {}));
// Plan narastająco jako grzbiet wzgórza: przed Tobą ciemne szkło, za Tobą światło, najjaśniejsze przy dniu dzisiejszym
export function krzywa({ W, H, plan, wyk, dz, dzis }) {
  const mx = plan.at(-1) || 1, n = plan.length, x = i => i / (n - 1) * W, y = v => H - 2 - v / mx * (H - 16), p = l => l.map((v, i) => (v == null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`)).filter(Boolean);
  const w = p(wyk), svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'data-dz': dz, 'aria-hidden': 'true' }, s('defs', {}, s('linearGradient', { id: `kzp-${dz}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, class: 'kz-1' }), s('stop', { offset: 1, class: 'kz-2' })), s('radialGradient', { id: `kzw-${dz}`, gradientUnits: 'userSpaceOnUse', cx: x(dzis ?? n - 1), cy: H, r: Math.max(160, x(dzis ?? n - 1)), gradientTransform: '' }, s('stop', { offset: 0, class: 'kz-3' }), s('stop', { offset: .34, class: 'kz-4' }), s('stop', { offset: 1, class: 'kz-5' }))), s('path', { d: `M0,${H} L${p(plan).join(' L')} L${W},${H} Z`, class: 'kz-p', fill: `url(#kzp-${dz})` }), w.length > 1 && s('path', { d: `M0,${H} L${w.join(' L')} L${x(w.length - 1).toFixed(1)},${H} Z`, class: 'kz-w', fill: `url(#kzw-${dz})` }), s('path', { d: `M${p(plan).join(' L')}`, class: 'kz-l' }), dzis != null && s('rect', { x: x(dzis) - 1, y: 0, width: 2, height: H, class: 'kz-d' }));
  const zn = s('rect', { y: 0, width: 1.5, height: H, class: 'kz-z' }); svg.append(zn); svg._ust = i => zn.setAttribute('x', x(i)); return svg;
}
