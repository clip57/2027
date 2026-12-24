// D-124: jeden zapis liczb, procentów, dat i odmiany w całym interfejsie (src/ui/text.js, src/ui/dom.js, src/core/dates.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plain, macroText, ratio, kgReps, rich, gen, daysText, knfText } from '../../src/ui/text.js';
import { pct, plural } from '../../src/ui/dom.js';
import { headDate, listDate, spanDate } from '../../src/core/dates.js';
import { SRC } from '../../src/core/data.js';

test('plain(): kropka dziesiętna przed jednostką → przecinek, procent bez odstępu', () => {
  assert.equal(plain('0.5 g/kg'), '0,5 g/kg');
  assert.equal(plain('1.5–2.5 g'), '1,5–2,5 g');
  assert.equal(plain('62.5kg'), '62,5kg');
  assert.equal(plain('0.75 łyżeczki'), '0,75 łyżeczki');
  assert.equal(plain('35 % B, 40\u00a0% W'), '35% B, 40% W');
});

test('plain(): numery, godziny i adresy bez zmian', () => {
  for (const t of ['KNF 3.10 godzin', 'rozdz. 2.4 Ryzyko', '10.1093/ajcn/nqac123', '1.2.3 g', '20.12.2026', '15:30–16:23', 'art. 5.2 ustawy', 'wersja 4.0', '12.45 minut']) assert.equal(plain(t), t);
});

test('macroText(), ratio(), kgReps(), pct(): przecinek dziesiętny i stałe odstępy', () => {
  assert.equal(macroText({ p: 31, c: 66.5, f: 27.4 }), 'B 31 · W 66,5 · T 27,4 g');
  assert.equal(macroText({ p: 180.4, c: 330.6, f: 80.2 }, 0), 'B 180 · W 331 · T 80 g');
  assert.equal(ratio(4, 6), '4 / 6');
  assert.equal(kgReps({ kg: 52.5, reps: 11 }), '52,5 kg × 11');
  assert.equal(kgReps({ kg: 0, reps: 12 }), '0 kg × 12');
  assert.equal(kgReps({ kg: null, reps: undefined }), '– kg × –');
  assert.equal(pct(28), '28%'); assert.equal(pct(2.45, 1), '2,5%'); assert.equal(pct(0), '0%');
});

test('plural(): liczba pojedyncza tylko dla 1', () => {
  const f = n => plural(n, 'strona', 'strony', 'stron');
  assert.deepEqual([0, 1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 102, 112, 121].map(f),
    ['stron', 'strona', 'strony', 'strony', 'stron', 'stron', 'stron', 'stron', 'stron', 'strony', 'stron', 'stron', 'strony', 'stron', 'stron']);
});

test('gen(): rzeczownik po „z N” i „k / N”; daysText(): dni całe i z ułamkiem', () => {
  assert.deepEqual([0, 1, 2, 5, 21, 22].map(n => gen(n, 'bloku', 'bloków')), ['bloków', 'bloku', 'bloków', 'bloków', 'bloków', 'bloków']);
  assert.deepEqual([0, 1, 4, 4.5, 4.04, 22, 23.96].map(daysText), ['0 dni', '1 dzień', '4 dni', '4,5 dnia', '4 dni', '22 dni', '24 dni']);
});

test('daty: nagłówek, lista i zakres tygodnia', () => {
  assert.equal(headDate('2027-01-12'), 'wtorek, 12 stycznia 2027');
  assert.equal(listDate('2027-01-12'), 'wt 12.01');
  assert.equal(spanDate('2027-01-11', '2027-01-17'), '11–17 stycznia 2027');
  assert.equal(spanDate('2027-01-25', '2027-01-31'), '25–31 stycznia 2027');
  assert.equal(spanDate('2027-02-22', '2027-03-07'), '22 lutego – 7 marca 2027');
  assert.equal(spanDate('2026-12-28', '2027-01-03'), '28 grudnia 2026 – 3 stycznia 2027');
});

test('rich(): tekst bez emoji zostaje jednym fragmentem w zapisie interfejsu', () => {
  assert.deepEqual(rich('1.5 g'), ['1,5 g']);
  assert.deepEqual(rich(''), []);
});

test('zapisy ze źródeł planu: po plain() żadna liczba przy jednostce nie ma kropki dziesiętnej', () => {
  const bad = [], RE = /(?:^|[^\d.])\d+\.\d+(?=[ \u00a0]?(?:kg|mg|µg|g|ml|l|cm|mm|min)(?![a-ząćęłńóśźż]))/;
  const walk = (v, at) => {
    if (typeof v === 'string') { const t = plain(v); if (RE.test(t) || /\d[ \u00a0]+%/.test(t)) bad.push(`${at}: ${t.slice(0, 80)}`); }
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`);
  };
  for (const k of ['diet', 'supplements', 'training', 'recipes']) if (SRC[k]) walk(SRC[k], k);
  assert.deepEqual(bad.slice(0, 5), []);
});

test('D-132: punkty zakresu KNF — bez powtórzeń i kresek „|” z planu', () => {
  assert.equal(knfText('4.3.1 | 4.3.1'), '4.3.1');
  assert.equal(knfText('KNF 4.1.1 | KNF 4.1.1–3'), '4.1.1; 4.1.1–3');
  assert.equal(knfText('2.2 / 2.7 | 2.5 / 2.7'), '2.2 / 2.7; 2.5 / 2.7');
  assert.equal(knfText('9.1.12'), '9.1.12');
});
