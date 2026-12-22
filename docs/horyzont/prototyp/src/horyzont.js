// Niebo nad Warszawą i linia dnia. Położenie słońca liczone dla daty, kolory nieba z wysokości słońca nad horyzontem.
import { h, znak, hm } from './kit.js';

const R = Math.PI / 180;
const letni = d => (d >= '2026-03-29' && d < '2026-10-25') || (d >= '2027-03-28' && d < '2027-10-31');
const doy = d => Math.round((Date.parse(d + 'T00:00Z') - Date.parse(d.slice(0, 4) + '-01-01T00:00Z')) / 864e5) + 1;
export const slonce = (d, m) => { const n = doy(d), B = 2 * Math.PI * (n - 81) / 364, E = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = -23.44 * Math.cos(2 * Math.PI * (n + 10) / 365) * R, H = (m - (letni(d) ? 60 : 0) + 4 * (21.01 - 15) + E - 720) / 4 * R, f = 52.23 * R; return Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H)) / R; };
const pam = new Map();
export function wschodZachod(d) { if (pam.has(d)) return pam.get(d); const pol = letni(d) ? 780 : 720, z = (a, b) => { for (let i = 0; i < 24; i++) { const c = (a + b) / 2; slonce(d, c) > -.833 ? (b = c) : (a = c); } return Math.round(b); }; const w = [z(120, pol), z(1430, pol)]; pam.set(d, w); return w; }

// Wysokość słońca → cztery barwy od zenitu do horyzontu. Jedno, głębokie niebo w obu motywach.
const NIEBO = [[-18, '#02030d', '#060a26', '#0f1650', '#232a7d'], [-11, '#04061c', '#11145a', '#4b1f94', '#b02a86'], [-6, '#070b38', '#2a1c8c', '#b8248a', '#ff6a3a'], [-.8, '#0b1766', '#4a2bbd', '#ea3d72', '#ffa62c'], [6, '#041d74', '#1150c2', '#4a90ea', '#ffcf86'], [17, '#002e88', '#0a57c8', '#3a90ea', '#b9e0ff']];
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export const niebo = al => { const K = NIEBO, a = Math.max(K[0][0], Math.min(K.at(-1)[0], al)); let i = 0; while (i < K.length - 2 && a > K[i + 1][0]) i++; const k = (a - K[i][0]) / (K[i + 1][0] - K[i][0]); return [1, 2, 3, 4].map(j => mix(K[i][j], K[i + 1][j], k)); };
const lin = v => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), lum = c => [1, 3, 5].reduce((s, i, j) => s + lin(parseInt(c.slice(i, i + 2), 16)) * [.2126, .7152, .0722][j], 0);
export const atrament = c => { const l = lum(c); return 1.05 / (l + .05) > (l + .05) / .05 ? '#fff' : '#000'; };
const kontrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
// Pas nieba: barwy kolejnych chwil w prawo (dzień, rok) albo w dół (lista planu). Trzy warstwy: środek, horyzont i zenit.
export const nieba = (d, a, b, n) => Array.from({ length: n + 1 }, (_, k) => niebo(slonce(d, Math.round(a + (b - a) * k / n))));
export const pasNieba = kol => { const g = i => `linear-gradient(90deg in oklab,${kol.map(k => k[i]).join(',')})`; return h('div', { class: 'nbp', 'aria-hidden': 'true' }, [1, 3, 0].map(i => h('i', { style: { background: g(i) } }))); };
// Otwarte niebo dla chwil bez zajęć (dom, czas własny, praca): dwa górne odcienie nieba, tak dobrane, by tekst miał co najmniej 5:1
export function otwarte(d, m, mo) { const n = niebo(slonce(d, m)), i = atrament(n[0]), I = i === '#fff' ? '#ffffff' : '#000000', dob = (a, b) => { for (let k = 1; k > 0; k -= .04) { const c = mix(a, b, k); if (kontrast(c, I) >= 5) return c; } return a; }, g = kontrast(n[0], I) >= 5 ? n[0] : dob(mix(n[0], i === '#fff' ? '#000000' : '#ffffff', .22), n[0]); return { g, d: dob(g, n[1]), i }; }

export const TORY = ['Nauka i praca', 'Trening', 'Posiłki', 'Dawki', 'Dom i czas własny'];
const NAZ = { mpw: 'MPW', cfa: 'CFA', pra: 'praca', stu: 'studia', egz: 'egzamin' };

/**
 * Linia dnia. `o`: { d (dzień z dzien.js), t (oglądana minuta), teraz (minuta bieżąca albo null), skala 'teraz' | 'dzien', stan(p), wziete(dawka), motyw, onT(min), info(tor) }
 */
export function horyzont(o) {
  const { d, skala, motyw } = o, P = d.punkty, dz = d.date;
  let W = o.szer, t = o.t;
  const gl = skala === 'teraz', szeroko = W >= 760;
  const okno = () => (gl ? (W >= 1000 ? [t - 250, t + 450] : szeroko ? [t - 180, t + 320] : [t - 118, t + 206]) : [szeroko ? 400 : 405, 1440]);
  const L = 0, PR = 0, WW = szeroko ? 148 : gl ? 96 : 104, OS = szeroko ? 40 : gl ? 34 : 62, HP = WW + OS; // wieże dnia i podziałka pod horyzontem
  const okna = p => (p.b ? +p.b.liczba_stron || +p.b.liczba_pytan || 0 : p.dz === 'tre' && p.klucz === 'main' ? (d.training || []).reduce((a, e) => a + (e.seriesToday || 0), 0) : 0); // okna wieży: strony, pytania albo serie
  const X = m => { const [a, b] = okno(); return L + (m - a) / (b - a) * (W - L - PR); };

  const luk = h('div', { class: 'nb-luk' }), sl = h('i', { class: 'nb-sl' }), wiazka = h('i', { class: 'nb-w' }), sky = h('div', { class: 'nb', 'aria-hidden': 'true' }, !gl && pasNieba(nieba(dz, ...okno(), 46)), luk, wiazka, sl), igla = h('i', { class: 'os-n' });
  const bl = P.map(p => { const st = o.stan(p), lit = p.b ? p.b.blok : null, e = h('div', { class: `os-b is-${st}`, 'data-dz': p.dz }); e._p = p; e._lit = lit; e._st = st; const n = Math.min(48, okna(p)); if (n) e._okna = h('span', { class: 'os-o', 'aria-hidden': 'true' }, Array.from({ length: n }, () => h('i', {}))); return e; });
  const reszta = h('div', { class: 'os-r' }), tasma = h('div', { class: 'os-t' }, bl);
  const os = h('div', { class: 'os', style: { height: `${HP}px` }, role: 'slider', tabindex: '0', 'aria-label': 'Punkt dnia', 'aria-valuemin': 420, 'aria-valuemax': 1439, 'aria-orientation': 'horizontal' }, tasma, igla, reszta);
  const el = h('div', { class: `hz-os is-${skala}`, style: { '--os-h': `${OS}px`, '--ww': `${WW}px` } }, sky, os);

  const mie = (s, ik) => [...s].length * (szeroko ? 8.2 : 7) + (ik ? 28 : 0) + 10; // przybliżona szerokość podpisu; ucięty zastępuje sama ikona
  // Podpis, który mimo szacunku nie mieści się w całości, znika; zostaje litera albo ikona (pomiar dopiero w dokumencie)
  const dopasuj = () => {
    if (!el.isConnected) return;
    const zle = bl.filter(e => !e.hidden).map(e => [e, e.querySelector('span')]).filter(([e, s]) => s && s.offsetLeft + s.offsetWidth > e._gr - 2);
    for (const [e, s] of zle) { s.remove(); e.classList.toggle('is-pusty', !e.childNodes.length); e.classList.toggle('is-ik', e.childNodes.length === 1 && e.firstChild.tagName.toLowerCase() === 'svg'); }
  };
  const skrot = n => (/saun/i.test(n) ? 'Sauna' : n.split(' ')[0]);
  function rysuj() {
    const [a, b] = okno(), al = slonce(dz, t), nb = niebo(al), ink = atrament(mix(nb[2], nb[3], .72));
    sky.style.setProperty('--zar', al > 3 ? mix(nb[3], '#ffffff', .4) : al > -8 ? '#fff0c8' : mix(nb[3], '#dfe6ff', .55));
    el.style.setProperty('--sky-i', ink); o.onNiebo?.(nb, X(t) / W);
    const x = X(t), dzien = al > -.833;
    // Łuk słońca: kropki co 15 minut, z przerwą na podpisy godzin
    const co = gl ? 60 : szeroko ? 60 : 180, wEt = q => q > Math.max(12, L - 1) && q < W - Math.max(12, PR - 1), ety = []; for (let m = Math.ceil(a / co) * co; m <= b; m += co) { const q = X(m); if (wEt(q)) ety.push(q); }
    const [ws, za] = wschodZachod(dz), K = szeroko ? 6.4 : 5.4, wys = szeroko ? 190 : 132, y = m => wys * (1 - Math.exp(-Math.max(0, slonce(dz, m)) * K / wys)); // wysokość słońca ściśnięta tak, by nie wchodziło na nagłówek
    luk.replaceChildren(...Array.from({ length: Math.ceil((za - ws) / 15) }, (_, i) => ws + i * 15).filter(m => m > a && m < b && !(y(m) < 32 && ety.some(q => Math.abs(q - X(m)) < 13))).map(m => h('i', { style: { left: `${X(m).toFixed(1)}px`, bottom: `${y(m).toFixed(1)}px` } })));
    sl.hidden = !dzien; sl.style.left = `${x}px`; sl.style.bottom = `${y(t)}px`;
    wiazka.style.left = igla.style.left = `${x}px`; igla.hidden = !gl && o.bezTeraz; wiazka.classList.toggle('is-dzien', dzien);
    for (const e of bl) {
      const p = e._p, x0 = Math.max(gl ? -60 : L, X(p.m0)), x1 = Math.min(gl ? W + 60 : W - PR, X(Math.min(p.m1, gl ? 1920 : 1440))), w = x1 - x0 - 2, ter = p.m0 <= t && t < p.m1;
      e.hidden = w <= 0 || x1 < (gl ? 0 : L) || x0 > W; if (e.hidden) continue;
      e.classList.toggle('is-ter', ter);
      e.style.left = `${x0}px`; e.style.width = `${Math.max(2, w)}px`; e.style.setProperty('--od', Math.min(1, Math.abs((x0 + x1) / 2 - x) / W).toFixed(2));
      let lewo = Math.max(0, -x0); // podpis zostaje w kadrze, gdy blok wystaje z lewej
      if (gl && ter) { const q = x - x0; if (q < w * .55) lewo = Math.max(lewo, q + 4); }
      const wid = (gl && ter && x - x0 >= w * .55 ? x - x0 - 4 : w) - lewo, tr = [];
      {
        const lt = gl || szeroko ? 24 : 12;   // w skali dnia wąska wieża mieści samą literę
        if (p.b && wid > lt) tr.push(h('b', {}, p.b.blok), wid > 24 + mie(NAZ[p.dz]) && h('span', {}, NAZ[p.dz]));
        else if (!p.b && ['pra', 'stu', 'egz'].includes(p.dz) && wid > lt) tr.push(znak(p.dz === 'pra' ? 'pisanie' : 'studia', Math.min(20, wid - 2)), wid > mie(NAZ[p.dz], 1) && h('span', {}, NAZ[p.dz]));
        else if (p.dz === 'tre' && wid > lt) tr.push(znak('trening', Math.min(20, wid - 2)), wid > mie(p.nazwa, 1) ? h('span', {}, p.nazwa) : wid > mie(skrot(p.nazwa), 1) && h('span', {}, skrot(p.nazwa)));
        else if (p.dz === 'jed' && wid > 15) tr.push(znak(p.prep != null ? 'mealprep' : 'dieta', Math.min(20, wid - 2)), wid > mie(p.nazwa, 1) && h('span', {}, p.nazwa));
        else if (p.dz === 'zak' && wid > 24) tr.push(znak('zakupy', 20), wid > mie('zakupy', 1) && h('span', {}, 'zakupy'));
        else if (wid > mie(p.dz === 'sen' ? 'Sen' : p.nazwa)) tr.push(h('span', {}, p.dz === 'sen' ? 'Sen' : p.nazwa));
        if (e._st === 'ok' && p.b && wid > (szeroko ? 92 : 80)) tr.push(h('em', {}, znak('ptaszek', 16)));
      }
      e.style.setProperty('--min', `${ter ? Math.max(0, Math.min(1, (x - x0) / w)) * 100 : 0}%`); e._gr = gl && ter && x - x0 >= w * .55 ? x - x0 - 5 : w; e.style.setProperty('--lewo', `${lewo}px`);
      const n = tr.filter(Boolean); e.replaceChildren(...n); if (e._okna && w > 15) e.append(e._okna); e.classList.toggle('is-pusty', !n.length); e.classList.toggle('is-ik', n.length === 1 && n[0].tagName.toLowerCase() === 'svg');
    }
    dopasuj();
    // Godziny nad linią, dawki jako punkty nad horyzontem
    const N = [];
    for (let m = Math.ceil(a / co) * co; m <= b; m += co) { const q = X(m); if (wEt(q) && !(!igla.hidden && Math.abs(q - x) < 34)) N.push(h('time', { style: { left: `${q}px` } }, String(m / 60 % 24))); }
    if (!igla.hidden) N.push(h('time', { class: 'is-ter', style: { left: `${x}px` } }, hm(t)));
    const grupy = {}; for (const w of d.doses || []) (grupy[w.time] ||= []).push(w);
    for (const [g, l] of Object.entries(grupy)) { const m = +g.slice(0, 2) * 60 + +g.slice(3), q = X(m); if (q < L || q > W - PR) continue;
      N.push(h('span', { class: 'dw', 'data-dz': 'daw', style: { left: `${q}px` } }, l.map(w => h('i', { class: o.wziete(w) ? 'on' : '' })))); }
    for (const [m, n] of [[ws, 'wschód'], [za, 'zachód']]) { const q = X(m); if (q > 0 && q < W && Math.abs(q - x) > 60) N.push(h('span', { class: 'wz', style: { left: `${Math.max(66, Math.min(W - 62, q))}px` } }, `${n} ${hm(m)}`)); }
    reszta.replaceChildren(...N);
    const c = P.find(p => p.m0 <= t && t < p.m1);
    os.setAttribute('aria-valuenow', String(Math.round(t % 1440))); os.setAttribute('aria-valuetext', c ? `${c.od}–${c.do}, ${c.b ? `${NAZ[c.dz]} blok ${c.b.blok}: ` : ''}${c.nazwa}` : hm(t));
  }
  // Przeciąganie i strzałki zmieniają oglądany punkt; bieżąca chwila wraca przyciskiem
  let st = null;
  const min = Math.min(P[0].m0, o.t), max = 1439;
  const ustaw = m => { t = Math.max(min, Math.min(max, Math.round(m))); rysuj(); };
  // Przewinięcie do wybranej chwili: pasek jedzie, a niebo zmienia się po drodze według położenia słońca
  const przewin = (z, d0) => { const od = d0 + Math.max(-300, Math.min(300, z - d0)), ile = 520 + Math.min(700, Math.abs(od - d0) * 4), t0 = performance.now(); let trwa = true; const stop = () => { trwa = false; }; os.addEventListener('pointerdown', stop, { once: true });
    const klatka = n => { if (!trwa || !el.isConnected) return; const k = Math.min(1, Math.max(0, n - t0) / ile); ustaw(d0 + (od - d0) * (1 - k) ** 3); if (k < 1) requestAnimationFrame(klatka); }; ustaw(od); requestAnimationFrame(klatka); };
  os.addEventListener('pointerdown', e => { if (e.button) return; st = { x: e.clientX, t, ruch: false, okno: okno() }; os.setPointerCapture?.(e.pointerId); });
  os.addEventListener('pointermove', e => { if (!st) return; const dx = e.clientX - st.x; if (!st.ruch && Math.abs(dx) < 5) return; st.ruch = true; const sk = (st.okno[1] - st.okno[0]) / (W - L - PR); ustaw(st.t + (gl ? -dx : dx) * sk); });
  const koniec = e => { if (!st) return; const s0 = st; st = null; if (e.type === 'pointercancel') { t = s0.t; rysuj(); return; } if (!s0.ruch) { const q = e.clientX - os.getBoundingClientRect().left, m = s0.okno[0] + (q - L) / (W - L - PR) * (s0.okno[1] - s0.okno[0]), p = P.find(x => x.m0 <= m && m < x.m1); if (!p) return; t = p.m0 <= o.teraz && o.teraz < p.m1 ? o.teraz : p.m0; } o.onT(t, false, s0.t); };
  os.addEventListener('pointerup', koniec); os.addEventListener('pointercancel', koniec);
  os.addEventListener('keydown', e => { const i = P.findIndex(p => p.m0 <= t && t < p.m1), n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: P.length - 1 }[e.key]; if (n == null || !P[n]) return; e.preventDefault(); o.onT(P[n].m0, true, t); });
  rysuj();
  return { el, dopasuj, szer: w => { if (Math.abs(w - W) < 1) return; o.szer = w; }, ustaw, przewin };
}
