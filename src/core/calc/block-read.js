// D-126: odczyt bloku nauki — pole „do_przeczytania” (oraz „zrodlo”, „klucz”) rozłożone na wiersze: co, które strony, ile, jaki zakres, zadania i klucz.
// Wyłącznie pola obecne w pakiecie (bez listy DROP z plan-split.js). Nic nie jest dopowiadane: czego nie da się rozłożyć, zostaje w całości w `scope`.

const RX = { law: /^(A\d+) PDF (.+?)(?: \((\d+) s\.\))?$/, vol: /^T(\d+) LM(\d+)$/, schweser: /^B(\d)$/, pdf: /^PDF (.+?)(?: \((\d+) s\.\))?$/, print: /^druk (.+?)(?: \((\d+) s\.\))?$/, toc: /^spis PDF (.+)$/, task: /^zad\. (.+)$/, les: /^R(\d+) × (\d+)$/, q: /^pytania (\d+–\d+)$/ };
const VOLS = { 1: 'Quantitative Methods', 2: 'Economics', 3: 'Corporate Finance', 4: 'Financial Statement Analysis', 5: 'Equities', 6: 'Fixed Income', 7: 'Derivatives', 8: 'Alternative Investments', 9: 'Portfolio Management', 10: 'Ethical and Professional Standards' };
const BOOKS = { 1: 'Quantitative Methods, Economics, Corporate Finance', 2: 'Financial Statement Analysis, Equities', 3: 'Fixed Income, Derivatives', 4: 'Alternative Investments, Portfolio Construction, Ethics' };

/** Liczba pozycji w zakresie: „32–37, 39–40” → 8. */
export const rangeCount = t => [...String(t).matchAll(/(\d+)(?:–(\d+))?/g)].reduce((a, [, x, y]) => a + (y ? Math.max(0, Number(y) - Number(x)) + 1 : 1), 0);
const actName = (src, code) => (String(src).split(' | ').find(x => x.startsWith(`${code} `)) || '').slice(code.length + 1).trim();

// Zakresy aktu: powtórzona nazwa dzieli listę na kolejne zakresy, „CIT art. 7” to osobny akt
function scopes(tok) {
  if (!tok.length) return { name: '', scope: [] };
  const [name, ...rest] = tok, out = [[]];
  for (const t of rest) { if (t === name) out.push([]); else if (/^[A-ZŁŚŻ]{3} art\./.test(t)) out.push([t]); else out[out.length - 1].push(t); }
  return { name, scope: out.filter(x => x.length).map(x => x.join(', ')) };
}

/** @typedef {{ code?:string, what:string, alt?:string, pages:[string,string][], n:number, scope:string[], tasks?:string, key?:string, les?:{ r:string, n:number }[] }} ReadRow
 *  @typedef {{ tests:{ k:string, nr:string, n:number }[], scope:string[] }} PoolRow */
/** Odczyt bloku. @returns {{ rows:ReadRow[], pool:PoolRow[]|null, pages:number, questions:number }} */
export function readBlock(b) {
  const parts = String(b.do_przeczytania || '').split(' | ').map(x => x.split(' / ').map(t => t.trim()).filter(Boolean)).filter(x => x.length);
  const keys = Object.fromEntries([...String(b.klucz || '').matchAll(/(T\d+ LM\d+) od PDF (\d+)/g)].map(m => [m[1], m[2]]));
  /** @type {ReadRow[]} */ const rows = []; /** @type {PoolRow[]|null} */ let pool = null; let questions = 0;
  for (const t of parts) {
    let m;
    if (RX.law.test(t[0])) {   // jeden akt albo kilka plików pod rząd („A38 PDF 21–24 / A40 PDF 5–6”) — każdy to osobny wiersz ze swoimi stronami
      const P = []; while (t[P.length] && (m = t[P.length].match(RX.law))) P.push(m);
      const z = scopes(t.slice(P.length)), whole = z.name && !z.scope.length;   // sam opis bez artykułów to zakres, nie nazwa aktu
      const joint = whole ? (P.length > 1 || z.name !== actName(b.zrodlo, P[0][1]) ? [z.name] : []) : P.length > 1 ? [...new Set(z.scope.map(x => `${z.name}: ${x}`))] : z.scope;
      P.forEach((q, i) => {
        const act = actName(b.zrodlo, q[1]), alt = act && P.length === 1 && !whole && /\d/.test(z.name) && !act.includes(z.name) ? z.name : '';   // numer aktu, którego nie ma w nazwie („UE 2017/1129”)
        rows.push({ code: q[1], what: act || z.name, ...(alt ? { alt } : {}), pages: [['PDF', q[2]]], n: P.length === 1 && q[3] ? Number(q[3]) : rangeCount(q[2]), scope: i === P.length - 1 ? joint : [] });
      });
      continue;
    }
    if (/^KNF [ABCD] \d/.test(t[0])) {   // pula zadań z dawnych egzaminów: A, B, C, D i ewentualnie książka
      const p = { tests: [], scope: [] };
      t.forEach((x, i) => { const q = (i ? x : x.slice(4)).match(/^([ABCD]) (.+)$/); if (q) { p.tests.push({ k: q[1], nr: q[2], n: rangeCount(q[2]) }); questions += rangeCount(q[2]); } else p.scope.push(x); });
      (pool ||= []).push(p); continue;
    }
    if (t[0] === 'LES 2027') {
      const les = (t[1] || '').split(', ').map(x => x.match(RX.les)).filter(Boolean).map(q => ({ r: `R${q[1]}`, n: Number(q[2]) }));
      questions += les.reduce((a, x) => a + x.n, 0);
      rows.push(les.length ? { what: 'LES 2027, pytania z modułów', pages: [], n: 0, scope: [], les } : { what: t[0], pages: [], n: 0, scope: t.slice(1) }); continue;
    }
    if (/^(CFA Institute LES|Arkusz)/.test(t[0])) {   // arkusz: numery pytań na osobnym miejscu, reszta (część, klucz) w zakresie
      const q = t.slice(1).find(x => RX.q.test(x)), nr = q?.match(RX.q)?.[1]; if (nr) questions += rangeCount(nr);
      rows.push({ what: t[0], pages: [], n: 0, scope: t.slice(1).filter(x => x !== q), ...(nr ? { tasks: nr } : {}) }); continue;
    }
    // kolejne grupy: „T1 LM3 / PDF … / zad. …”, „B1 / PDF … / R1”, „Autor / druk … / PDF … / zakres”
    /** @type {ReadRow | null} */ let w = null;
    for (const x of t) {
      if ((m = x.match(RX.vol))) { w = { code: x, what: `CFA Institute, tom ${m[1]}: ${VOLS[m[1]]}`, pages: [], n: 0, scope: [], ...(keys[x] ? { key: keys[x] } : {}) }; rows.push(w); }
      else if ((m = x.match(RX.schweser))) { w = { code: x, what: `Schweser, tom ${m[1]}: ${BOOKS[m[1]]}`, pages: [], n: 0, scope: [] }; rows.push(w); }
      else if (!w) { w = { what: x, pages: [], n: 0, scope: [] }; rows.push(w); }
      else if ((m = x.match(RX.print))) { w.pages.push(['druk', m[1]]); w.n = m[2] ? Number(m[2]) : w.n || rangeCount(m[1]); }
      else if ((m = x.match(RX.toc))) w.pages.push(['spis treści, PDF', m[1]]);
      else if ((m = x.match(RX.pdf))) { w.pages.push(['PDF', m[1]]); if (m[2]) w.n = Number(m[2]); else if (!w.n) w.n = rangeCount(m[1]); }
      else if ((m = x.match(RX.task))) { w.tasks = m[1]; questions += rangeCount(m[1]); }
      else w.scope.push(x);
    }
  }
  const pages = rows.reduce((a, w) => a + (w.tasks ? 0 : w.n), 0);
  return { rows, pool, pages, questions };
}

/** Jedna linia do list: „PDF 32–37, 39–40”, „zad. 1–10”, „A 50, 98; B 2, 77” — bez dopowiadania. */
export function shortRead(b, o = readBlock(b)) {
  if (o.pool) return o.pool.map(p => p.tests.map(t => `${t.k} ${t.nr}`).join('; ')).join(' | ');
  return o.rows.map(x => (x.les ? x.les.map(q => `${q.r} × ${q.n}`).join(', ')
    : [x.code, x.pages[0] && `${x.pages[0][0]} ${x.pages[0][1]}`, x.tasks && `${/^(CFA Institute LES|Arkusz)/.test(x.what) ? 'pytania' : 'zad.'} ${x.tasks}`].filter(Boolean).join(', ') || x.scope.join(', ') || x.what)).join(' | ');
}

const MODES = { LEKTURA: 'lektura', PRAKTYKA: 'praktyka', PYTANIA: 'pytania', ARKUSZ: 'arkusz', 'OMÓWIENIE': 'omówienie' };
/** Tryb bloku małymi literami; nieznany — jak w planie. */
export const modeText = b => MODES[b.tryb] || String(b.tryb || '').toLowerCase();
