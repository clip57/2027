// Tryb skupienia: blok jest małym dniem. Każda minuta to wieża, a światło idzie nad nimi od początku do końca bloku.
// Nauka: czas, strony, zadania, minutnik. Trening: serie sesji jako wieże, po serii przerwa z tym samym łukiem czasu.
import { h, znak, nb, min0, guzik, okragly, komorki } from './kit.js';
import { czytanie, szczegoly, planOf, zrobiony, przelacz, ileTxt, tryb } from './czesci.js';
import { seriaPole } from './plyta.js';
import { nastepna, zapiszSerie, serie, ostatnio } from './serie.js';
import { spec, uwaga, info } from './cwicz.js';
import { cwDnia, czysc } from './trening.js';
import { biezacy } from './dzien.js';

const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, Math.round(s % 60))).padStart(2, '0')}`;
// Każda cyfra ma stałą szerokość, więc licznik nie drga
const cyfry = (el, t) => { if (el.childNodes.length !== t.length) el.replaceChildren(...[...t].map(c => h('i', { class: c === ':' ? 'is-dk' : null }, c))); else [...t].forEach((c, i) => { if (el.childNodes[i].textContent !== c) el.childNodes[i].textContent = c; }); };
let zeg = null, rysB = null; const Z = { klucz: null, kon: 0, zost: 0, ile: 0 };
const stop = () => { clearInterval(zeg); zeg = null; };
// Odliczanie na żywo: zmienia się tylko tekst i szerokość paska, raz na sekundę, do zera
const minuty = n => h('div', { class: 'mn', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('i', { style: { height: `${(16 + 84 * Math.sin(Math.PI * (i + .5) / n)).toFixed(1)}%` } })));
// Zapala minione wieże i przesuwa światło; reszta strony się nie zmienia
const zapal = (el, m) => { const k = Math.floor(m), n = el.children.length; if (el._k === k) return; el._k = k; [...el.children].forEach((e, i) => { e.className = i < k ? 'on' : i === k ? 'nx' : ''; }); el.closest('.sk')?.style.setProperty('--f', ((Math.min(n - 1, k) + .5) / n).toFixed(4)); };
function odliczanie(klucz, sek, el, pas, naKon) {
  const moj = () => Z.klucz === klucz, rys = () => { const bieg = zeg && moj(), z = bieg ? Math.max(0, (Z.kon - Date.now()) / 1000) : moj() ? Z.zost : sek; cyfry(el, mmss(z)); pas?.(z); if (bieg && z <= 0) { stop(); Z.klucz = null; naKon?.(); } };
  if (zeg && moj()) rysB = rys;   // widok narysowany ponownie: ten sam licznik idzie dalej w nowym elemencie; po wyjściu z widoku dobiega do końca
  return { start: () => { stop(); rysB = rys; const z = Z.klucz === klucz && Z.zost > 0 ? Z.zost : sek; if (Z.klucz !== klucz) Z.ile = sek; Object.assign(Z, { klucz, kon: Date.now() + z * 1000, zost: 0 }); zeg = setInterval(() => rysB(), 1000); rys(); }, pauza: () => { Z.zost = Math.max(0, (Z.kon - Date.now()) / 1000); stop(); rys(); }, trwa: () => !!zeg && Z.klucz === klucz, rys };
}
const gora = (ctx, tyt, pod) => h('header', { class: 'sk-g' }, okragly('x', 'Zamknij skupienie', () => ctx.go('dzis')), h('p', {}, h('b', {}, tyt), pod && h('span', {}, pod)), okragly('obrot', 'Widok na stojak', () => ctx.go('stojak')));
export function skupienie(root, ctx) {
  const d = ctx.dzien, i = biezacy(d.punkty, ctx.t), p = d.punkty[i];
  if (ctx.par.t || (!ctx.par.b && p?.dz === 'tre')) return trening(root, ctx, p);
  const b = d.bloki.find(x => x.id === ctx.par.b) || p?.b || d.bloki.find(x => !zrobiony(ctx, x)); if (!b) { root.append(h('section', { class: 'sk', 'data-dz': 'neu' }, gora(ctx, 'Skupienie'), h('h1', {}, 'Dziś nie ma już bloków nauki'))); return; }
  const P = planOf(b), ok = zrobiony(ctx, b), trwa = p?.b === b, dl = min0(b.godz.slice(6, 11)) - min0(b.godz.slice(0, 5)), zost = trwa ? p.m1 - ctx.t : dl, kl = `b:${b.id}`, cyf = h('b', {}, '53:00'), luk = minuty(dl), O = odliczanie(kl, zost * 60, cyf, z => zapal(luk, ok && !trwa ? dl : dl - z / 60), () => { ctx.syg(1); ctx.flash(`Koniec bloku ${b.blok}`); if (ctx.mod === 'skupienie') ctx.odswiez(); }), nast = d.bloki.find(x => x.godz > b.godz && !zrobiony(ctx, x));
  const przyc = guzik('', null, { cls: 'is-cicho' }), ust = () => { przyc.replaceChildren(znak(O.trwa() ? 'pauza' : 'graj', 22), h('span', {}, O.trwa() ? 'Pauza' : Z.klucz === kl && Z.zost ? 'Wznów' : `Start ${zost} min`)); }; przyc.onclick = () => { if (O.trwa()) O.pauza(); else { ctx.syg(); O.start(); } ust(); };
  root.append(h('section', { class: `sk${ok ? ' is-ok' : ''}`, 'data-dz': P.id, 'aria-labelledby': 'sk-h' }, gora(ctx, `${P.nazwa}, blok ${b.blok}`, trwa ? 'w toku' : ok ? 'wykonany' : b.data === ctx.date && b.godz.slice(0, 5) > ctx.hhmm ? 'dziś, później' : 'do zrobienia'),
    h('p', { class: 'sk-t', role: 'timer' }, cyf), h('div', { class: 'sc' }, luk), h('p', { class: 'sk-os', 'aria-hidden': 'true' }, h('span', {}, b.godz.slice(0, 5)), h('span', {}, b.godz.slice(6, 11))),
    h('div', { class: 'sk-u' }, h('div', { class: 'sk-l' }, h('h1', { id: 'sk-h' }, nb(b.temat)), h('div', { class: 'pl-a' }, guzik(ok ? 'Wykonany, cofnij' : 'Blok wykonany', () => przelacz(ctx, b), { zn: ok ? 'cofnij' : 'ptaszek' }), przyc)),
      h('div', { class: 'sk-r' }, h('p', { class: 'pl-ile' }, h('span', {}, tryb(b)), ileTxt(b) && h('b', {}, ileTxt(b))), czytanie(b, ctx, { duze: true }), b.zadania && h('div', { class: 'pl-zad' }, h('h2', {}, 'Zadania'), h('p', {}, nb(b.zadania))), szczegoly(b, ctx, { zadania: false }))),
    h('footer', { class: 'sk-d' }, d.bloki.map(x => h('span', { class: `${zrobiony(ctx, x) ? 'on' : ''}${x === b ? ' is-ter' : ''}` }, h('i', {}), h('b', {}, x.blok), h('small', {}, x.godz.slice(0, 5)))), nast && h('p', {}, 'Potem ', h('b', {}, `${nast.blok}: ${nast.temat}`)))));
  O.rys(); ust();
}
const sekPrz = t => { const m = String(t || '').match(/(\d+)(?:[–-](\d+))?\s*(min|s)/); return m ? +m[1] * (m[3] === 'min' ? 60 : 1) : 90; };
let przerwa = null; // po odhaczeniu serii: { do, ile, tekst }
function trening(root, ctx, p) {
  const d = ctx.dzien, l = cwDnia(d), n = nastepna(ctx, l), wsz = l.reduce((a, e) => a + e.seriesToday, 0), zr = l.reduce((a, e) => a + serie(ctx, e).filter(s => s.done).length, 0), plan = h('ol', { class: 'pl-cw' }, l.map(x => { const k = spec(x); return h('li', { class: x === n?.e ? 'is-ter' : '' }, komorki(x.seriesToday, serie(ctx, x).filter(z => z.done).length, 'tre'), h('span', {}, x.name), h('b', {}, `${x.seriesToday} × ${k.reps}`), h('small', {}, [k.rir !== '—' && `RIR ${k.rir}`, k.rest].filter(Boolean).join(', '))); }));
  if (!n) { root.append(h('section', { class: 'sk is-ok', 'data-dz': 'tre' }, gora(ctx, l.length ? d.sessionName : 'Trening', `${zr} z ${wsz} serii`), h('div', { class: 'sk-u' }, h('div', { class: 'sk-l' }, h('h1', {}, l.length ? 'Wszystkie serie wykonane' : 'Dziś bez ćwiczeń siłowych')), h('div', { class: 'sk-r' }, plan)))); return; }
  const { e, s } = n, q = spec(e), i = l.indexOf(e), I = info(e.name), os = ostatnio(ctx, e), P = przerwa && przerwa.kon > Date.now() ? przerwa : null, cyf = h('b', {}, ''), nP = P && Math.max(12, Math.min(60, Math.round(P.ile / 5))), luk = P && minuty(nP), kl = P ? `p:${P.kon}` : '', O = P && odliczanie(kl, (P.kon - Date.now()) / 1000, cyf, z => zapal(luk, (1 - z / P.ile) * nP), () => { przerwa = null; ctx.syg(1); ctx.flash('Koniec przerwy'); ctx.odswiez(); });
  const zrob = () => { ctx.syg(); zapiszSerie(ctx, e, s); przerwa = { kon: Date.now() + sekPrz(q.rest) * 1000, ile: sekPrz(q.rest), t: q.rest }; ctx.odswiez(); };
  // Sesja jako panorama: ćwiczenie to wieża, seria to piętro
  const panorama = h('div', { class: 'ss', role: 'img', 'aria-label': `${zr} z ${wsz} serii sesji` }, l.map(x => { const w = serie(ctx, x); return h('i', { class: x === e ? 'is-ter' : '' }, w.map((y, k) => h('u', { class: y.done ? 'on' : x === e && k === s - 1 ? 'nx' : '' })).reverse()); }));
  root.append(h('section', { class: 'sk is-tre', 'data-dz': 'tre', style: { '--f': ((i + .5) / l.length).toFixed(4) }, 'aria-labelledby': 'sk-h' }, gora(ctx, d.sessionName, `${zr} z ${wsz} serii${p?.m1 > ctx.t && p.dz === 'tre' ? `, do ${p.do}` : ''}`),
    P && h('p', { class: 'sk-t is-m', role: 'timer' }, cyf, h('span', {}, `przerwy z ${P.t}`)), h('div', { class: 'sc' }, P ? luk : panorama),
    h('div', { class: 'sk-u' }, h('div', { class: 'sk-l' }, h('h1', { id: 'sk-h' }, e.name), h('p', { class: 'sk-s' }, h('b', {}, `Seria ${s} z ${e.seriesToday}`), h('span', {}, `ćwiczenie ${i + 1} z ${l.length}`)), seriaPole(ctx, e, s),
      h('div', { class: 'pl-a' }, guzik('Seria wykonana', zrob, { zn: 'ptaszek' }), P && guzik('Pomiń przerwę', () => { przerwa = null; stop(); Z.klucz = null; ctx.odswiez(); }, { cls: 'is-cicho' }))),
      h('div', { class: 'sk-r' }, h('dl', { class: 'par' }, [['Plan', `${e.seriesToday} × ${q.reps}`], ['RIR', q.rir], ['Przerwa', q.rest], q.range && ['Zakres ruchu', q.range]].filter(Boolean).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))), (q.prog || uwaga(e)) && h('p', { class: 'pl-p' }, nb(czysc([q.prog, uwaga(e)].filter(Boolean).join('. ')))),
        I?.cues?.length > 0 && h('div', {}, h('h2', {}, 'Technika'), h('ul', { class: 'pkt' }, I.cues.slice(0, 5).map(x => h('li', {}, nb(czysc(x)))))), plan))));
  if (O) { if (zeg && Z.klucz === kl) O.rys(); else O.start(); }
}
