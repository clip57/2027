// D-134: Poranek — średnia z 7 dni, tempo, sen, obwody i zapis przez `setting`. Wyłącznie wartości umowne.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../../src/core/calc/body.js';
import { addDays } from '../../src/core/dates.js';
import { validateEvent } from '../../src/core/storage/validate.js';

const T = '2027-01-31', fill = (n, f) => Object.fromEntries([...Array(n)].map((_, i) => [B.bodyKey('kg', addDays(T, -i)), f(i)]));

test('średnia: od trzech pomiarów w 7 dniach, bez brakujących dni', () => {
  assert.equal(B.mean7(fill(2, () => 80), T), null);
  assert.deepEqual(B.mean7(fill(3, i => 80 + i), T), { v: 81, n: 3 });
  assert.equal(B.mean7(fill(9, i => (i < 7 ? 80 : 200)), T).v, 80, 'ósmy dzień wstecz poza średnią');
});
test('tempo: progi z planu od −0,3 do −0,5% tygodniowo włącznie', () => {
  const at = p => { const s = fill(14, i => (i < 7 ? 80 * (1 + p / 100) : 80)); return B.tempo(s, T); };
  assert.deepEqual([-.6, -.5, -.4, -.3, -.2, 0, .4].map(p => at(p).code), ['fast', 'in', 'in', 'in', 'slow', 'flat', 'up']);
  assert.equal(B.tempo(fill(7, () => 80), T), null, 'jeden tydzień — bez tempa');
  assert.equal(B.dataDays(fill(7, () => 80), T), 7); assert.equal(B.dataDays({}, T), 0);
});
test('sen: długość przez północ, okno 23:00 ± 30 min', () => {
  assert.equal(B.sleepMin('23:00', '07:00'), 480); assert.equal(B.sleepMin('00:40', '07:00'), 380); assert.equal(B.sleepMin('23:00', null), null);
  assert.deepEqual(['22:29', '22:30', '23:30', '23:31', '00:10'].map(B.inWindow), [false, true, true, false, false]);
  assert.deepEqual(B.nights({ [B.bodyKey('bed', T)]: '23:00', [B.bodyKey('bed', addDays(T, -1))]: '00:30', [B.bodyKey('bed', addDays(T, -7))]: '23:00' }, T), { n: 2, ok: 1 });
});
test('obwody: talia i pas co 7 dni, wszystkie co 28; dzień z wpisem nie prosi ponownie', () => {
  assert.deepEqual(B.girthsDue({}, T), { all: true, waist: true });
  const s = d => ({ [B.bodyKey('talia', addDays(T, -d))]: 90, [B.bodyKey('biodra', addDays(T, -d))]: 100 });
  assert.deepEqual(B.girthsDue(s(0), T), { all: false, waist: false }); assert.deepEqual(B.girthsDue(s(7), T), { all: false, waist: true }); assert.deepEqual(B.girthsDue(s(28), T), { all: true, waist: true });
  assert.equal(B.whtr({ ...s(0), [B.HEIGHT_KEY]: 180 }, T).v, .5); assert.equal(B.whtr(s(0), T), null, 'bez wzrostu — bez wskaźnika');
});
test('kontrola wpisu i zdarzenia: tylko zmienione pola, puste pole usuwa wartość, zdarzenia przechodzą walidację', () => {
  assert.equal(B.check({ kg: 80, sys: 120, dia: 80, bed: '23:00', up: '07:00' }), null); assert.equal(B.check({ kg: null }), null);
  for (const [v, f] of [[{ kg: NaN }, 'kg'], [{ kg: 8 }, 'kg'], [{ sys: 120 }, 'dia'], [{ sys: 80, dia: 120 }, 'sys'], [{ bed: '23:00', up: null }, 'up'], [{ talia: 900 }, 'talia'], [{ height: 1.8 }, 'height']]) assert.equal(B.check(v)?.field, f, JSON.stringify(v));
  const s = { [B.bodyKey('kg', T)]: 80 }, ev = B.bodyEvents(s, T, { kg: 80, sys: 120, dia: null });
  assert.deepEqual(ev, [['setting', { key: `body.sys:${T}`, value: 120 }]]); assert.deepEqual(B.bodyEvents(s, T, { kg: null }), [['setting', { key: `body.kg:${T}`, value: null }]]);
  for (const [t, d] of ev) assert.equal(validateEvent({ id: 'x:1', hlc: '1790000000000:0000:dtest', dev: 'dtest', t, d }), null, 'poprawne zdarzenie');
});
