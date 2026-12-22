// Odczyt bloku nauki: pole „do_przeczytania” rozłożone na wiersze (co, gdzie, ile, zakres). Nic nie jest dopowiadane:
// każdy fragment pochodzi z planu, a czego nie da się rozłożyć, zostaje w całości w `zakres`.
const RX = { prawo: /^(A\d+) PDF (.+?)(?: \((\d+) s\.\))?$/, tom: /^T(\d+) LM(\d+)$/, schweser: /^B(\d)$/, pdf: /^PDF (.+?)(?: \((\d+) s\.\))?$/, druk: /^druk (.+?)(?: \((\d+) s\.\))?$/, spis: /^spis PDF (.+)$/, zad: /^zad\. (.+)$/, r: /^R\d+(, R\d+)*$/, les: /^R(\d+) × (\d+)$/ };
const TOMY = { 1: 'Quantitative Methods', 2: 'Economics', 3: 'Corporate Finance', 4: 'Financial Statement Analysis', 5: 'Equities', 6: 'Fixed Income', 7: 'Derivatives', 8: 'Alternative Investments', 9: 'Portfolio Management', 10: 'Ethical and Professional Standards' };
const KSIAZKI = { 1: 'Quantitative Methods, Economics, Corporate Finance', 2: 'Financial Statement Analysis, Equities', 3: 'Fixed Income, Derivatives', 4: 'Alternative Investments, Portfolio Construction, Ethics' };
// Tytuł książki z nazwy pliku źródłowego (pierwsza część „zrodlo” to autor)
const TYTULY = { Sobczyk: 'Matematyka finansowa', 'Dębski': 'Rynek finansowy i jego mechanizmy', 'Szablewski i Tuzimek': 'Wycena i zarządzanie wartością firmy', Hull: 'Kontrakty terminowe i opcje', 'Reilly i Brown': 'Analiza inwestycji i zarządzanie portfelem', 'Gajdka i Walińska I': 'Zarządzanie finansowe, tom I', 'Gajdka i Walińska II': 'Zarządzanie finansowe, tom II', Fabozzi: 'Rynki obligacji' };
const SESJE = { A: '27.03.2022', B: '9.10.2022', C: '19.03.2023', D: '15.10.2023' };
const n1 = (n, a, b, c) => { const x = Math.abs(n) % 100, y = x % 10; return x === 1 ? a : y > 1 && y < 5 && (x < 12 || x > 14) ? b : c; };
export const stron = n => `${n} ${n1(n, 'strona', 'strony', 'stron')}`;
export const pytan = n => `${n} ${n1(n, 'pytanie', 'pytania', 'pytań')}`;
const nazwaAktu = (zrodlo, kod) => (String(zrodlo).split(' | ').find(x => x.startsWith(kod + ' ')) || '').slice(kod.length + 1).trim();

// Zakresy: powtórzona nazwa aktu dzieli listę na kolejne zakresy
function zakresy(tok) {
  if (!tok.length) return { nazwa: '', zakres: [] };
  const [nazwa, ...r] = tok, out = [[]];
  for (const t of r) t === nazwa ? out.push([]) : /^[A-ZŁŚŻ]{3} art\./.test(t) ? out.push([t]) : out.at(-1).push(t); // „CIT art. 7” to osobny akt
  return { nazwa, zakres: out.filter(x => x.length).map(x => x.join(', ')) };
}

/** @returns {{ rodzaj: string, wiersze: { kod?: string, co: string, strony: [string, string][], ile?: string, zakres: string[], klucz?: string }[], ile: string, razem?: string, pula?: any[] }} */
// Liczba stron z zakresu („32–37, 39–40” to 8), gdy plan nie podaje jej przy wierszu
export const zZakresu = t => [...String(t).matchAll(/(\d+)(?:–(\d+))?/g)].reduce((a, [, x, y]) => a + (y ? +y - +x + 1 : 1), 0);
export function odczyt(b) {
  const s = String(b.do_przeczytania || ''), cz = s.split(' | ').map(x => x.split(' / ').map(t => t.trim())), W = [];
  const zb = Object.fromEntries(String(b.strony_zbioru || '').split(' | ').filter(Boolean).map(x => { const m = x.match(/^(A\d+) (.+)$/); return m ? [m[1], m[2]] : ['', x]; }));
  const kl = Object.fromEntries([...String(b.klucz || '').matchAll(/(T\d+ LM\d+) od PDF (\d+)/g)].map(m => [m[1], m[2]]));
  const lm = String(b.lm_2027 || '').split(' | ').filter(Boolean), les = [];
  let pula = null;
  for (const t of cz) {
    let m;
    if (RX.prawo.test(t[0])) { // jeden albo kilka plików pod rząd („A38 PDF 21–24 / A40 PDF 5–6”): każdy to osobny wiersz ze swoimi stronami
      const P = []; while ((m = t[P.length]?.match(RX.prawo))) P.push(m);
      const z = zakresy(t.slice(P.length)), wz = P.length > 1 ? [...new Set(z.zakres.map(x => `${z.nazwa}: ${x}`))] : z.zakres;
      P.forEach((q, i) => { const pel = nazwaAktu(b.zrodlo, q[1]); W.push({ kod: q[1], co: pel || z.nazwa, pelna: pel, strony: [['PDF', q[2]], zb[q[1]] && ['zbiór', zb[q[1]]]].filter(Boolean), ile: P.length > 1 ? stron(zZakresu(q[2])) : q[3] ? stron(+q[3]) : '', zakres: i === P.length - 1 ? wz : [] }); }); continue;
    }
    if (/^KNF [ABCD] \d/.test(t[0])) { // pula zadań z dawnych egzaminów: A, B, C, D i ewentualnie książka
      const p = { testy: [], zakres: [] };
      t.forEach((x, i) => { const y = i ? x : x.slice(4), q = y.match(/^([ABCD]) (.+)$/); q ? p.testy.push({ k: q[1], sesja: SESJE[q[1]], nr: q[2] }) : p.zakres.push(x); });
      (pula ||= []).push(p); continue;
    }
    if (/^LES 2027$/.test(t[0])) { const l = (t[1] || '').split(', ').map(x => x.match(RX.les)).filter(Boolean); l.forEach((q, i) => les.push({ r: 'R' + q[1], n: +q[2], lm: lm.length === l.length ? lm[i] : '' })); if (!l.length) W.push({ co: 'LES 2027', strony: [], zakres: t.slice(1) }); continue; }
    if (/^CFA Institute LES/.test(t[0])) { W.push({ co: 'CFA Institute LES 2027', strony: [], zakres: t.slice(1) }); continue; }
    if (/^Arkusz/.test(t[0])) { W.push({ co: t[0], strony: [], zakres: t.slice(1) }); continue; }
    // kolejne grupy: T1 LM3 / PDF … / zad. …;  B1 / PDF … / R1;  Autor / druk … / PDF … / zakres
    let w = null;
    for (const x of t) {
      if ((m = x.match(RX.tom))) { w = { kod: `T${m[1]} LM${m[2]}`, co: `CFA Institute, tom ${m[1]}: ${TOMY[m[1]]}`, strony: [], zakres: [], klucz: kl[x] }; W.push(w); }
      else if ((m = x.match(RX.schweser))) { w = { kod: `B${m[1]}`, co: `Schweser, tom ${m[1]}: ${KSIAZKI[m[1]]}`, strony: [], zakres: [] }; W.push(w); }
      else if (w && (m = x.match(RX.druk))) { w.strony.push(['druk', m[1]]); if (m[2]) w.ile = stron(+m[2]); }
      else if (w && (m = x.match(RX.spis))) w.strony.push(['spis treści PDF', m[1]]);
      else if (w && (m = x.match(RX.pdf))) { w.strony.push(['PDF', m[1]]); if (m[2]) w.ile = stron(+m[2]); }
      else if (w && (m = x.match(RX.zad))) w.zad = m[1];
      else if (w) w.zakres.push(x);
      else { w = { co: x, tytul: TYTULY[x] || '', strony: [], zakres: [] }; W.push(w); }
    }
  }
  if (les.length) W.push({ co: 'LES 2027, pytania z modułów', strony: [], zakres: [], les });
  if (b.strony_drukowane) W.forEach((w, i) => { const d = String(b.strony_drukowane).split(' | ')[i]; if (d && !w.strony.some(x => x[0] === 'druk')) w.strony.push(['druk', d]); });
  const pages = +b.liczba_stron || 0, q = +b.liczba_pytan || 0;
  const ile = pages ? stron(pages) : q ? pytan(q) : /str\.|pyta/.test(b.objetosc_zrodla || '') ? b.objetosc_zrodla : '';
  return { wiersze: W, pula, ile, minEgz: +b.minuty_egzaminacyjne || 0 };
}
// Jedna linia do list: „PDF 32–37, 39–40” albo „zad. 1–10”, bez dopowiadania
export function skrot(b, o = odczyt(b)) {
  if (o.pula) return o.pula.map(p => p.testy.map(t => `${t.k} ${t.nr}`).join(', ')).join(' | ');
  const w = o.wiersze[0]; if (!w) return '';
  if (w.les) return w.les.map(x => `${x.r} × ${x.n}`).join(', ');
  return o.wiersze.map(x => [x.strony[0] && `${x.strony[0][0]} ${x.strony[0][1]}`, x.zad && `zad. ${x.zad}`].filter(Boolean).join(', ') || x.zakres.join(', ') || x.co).join(' | ');
}
