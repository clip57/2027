// D-125: niebo „Horyzontu” (src/ui/sky.js) — wysokość słońca dla Warszawy, wschody i zachody, barwy bez skoków, położenie światła;
// wybór wyglądu (src/ui/prefs.js) — D-127: domyślnie „Horyzont”, nieznana wartość = „Horyzont”.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { clearSky, isSummer, light, paintSky, skyColors, sunAlt, sunTimes } from '../../src/ui/sky.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a}, oczekiwane ${b} ± ${tol}`);

test('czas letni: od ostatniej niedzieli marca do ostatniej niedzieli października', () => {
  for (const [d, s] of [['2026-12-22', false], ['2027-03-27', false], ['2027-03-28', true], ['2027-07-01', true], ['2027-10-30', true], ['2027-10-31', false]]) assert.equal(isSummer(d), s, d);
});

test('wysokość słońca w południe słoneczne: przesilenia i równonoc (90° − 52,23° ± deklinacja)', () => {
  const top = d => Math.max(...Array.from({ length: 240 }, (_, i) => sunAlt(d, 600 + i)));
  near(top('2027-06-21'), 61.2, .6, 'przesilenie letnie'); near(top('2026-12-21'), 14.3, .6, 'przesilenie zimowe'); near(top('2027-03-20'), 37.8, 1, 'równonoc');
  assert.ok(sunAlt('2027-01-12', 0) < -50 && sunAlt('2027-06-21', 0) > -18, 'zimą głęboka noc, w czerwcu zmierzch całą noc');
});

test('wschód i zachód w Warszawie (czas urzędowy) — z dokładnością do kilku minut', () => {
  for (const [d, r, s] of [['2026-12-22', [7, 43], [15, 25]], ['2027-06-21', [4, 14], [21, 1]], ['2027-03-20', [5, 40], [17, 48]]]) {
    const t = sunTimes(d); near(t.rise, r[0] * 60 + r[1], 7, `${d} wschód`); near(t.set, s[0] * 60 + s[1], 7, `${d} zachód`);
  }
});

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), L = c => rgb(c).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
test('barwy nieba: cztery poprawne kolory, bez skoków między minutami, ciemne nad ciemnym i jasne nad jasnym motywem', () => {
  for (const pale of [false, true]) {
    let prev = null;
    for (let m = 0; m < 1440; m++) {
      const c = skyColors(sunAlt('2027-03-20', m), pale); assert.ok(c.length === 4 && c.every(x => /^#[0-9a-f]{6}$/.test(x)), String(c));
      if (prev) c.forEach((x, i) => assert.ok(Math.hypot(...rgb(x).map((v, j) => v - rgb(prev[i])[j])) < 14, `skok barwy ${m} min: ${prev[i]} → ${x}`));
      assert.ok(pale ? L(c[0]) > 205 : L(c[0]) < 60, `zenit ${m} min: ${c[0]}`); prev = c;
    }
  }
  assert.deepEqual(skyColors(-90), skyColors(-18)); assert.deepEqual(skyColors(80), skyColors(17));
  assert.ok(rgb(skyColors(-.8)[3])[0] > rgb(skyColors(-.8)[3])[2] + 100, 'wschód i zachód: ciepły horyzont');
});

test('światło na horyzoncie: od lewej rano do prawej w nocy, zawsze w kadrze', () => {
  assert.equal(light(0), .04); assert.equal(light(360), .04); assert.equal(light(900), .5); assert.equal(light(1439), .96);
  for (let m = 361; m < 1440; m++) assert.ok(light(m) >= light(m - 1));
});

test('paintSky ustawia, a clearSky usuwa wszystkie zmienne', () => {
  const set = new Map(), root = { style: { setProperty: (k, v) => set.set(k, v), removeProperty: k => set.delete(k) } };
  paintSky(root, '2027-01-12', 460); assert.deepEqual([...set.keys()].sort(), ['--hf', '--m0', '--m1', '--m2', '--m3', '--n0', '--n1', '--n2', '--n3']); clearSky(root); assert.equal(set.size, 0);
});

test('wybór wyglądu: domyślnie „Horyzont”, nieznana wartość = „Horyzont” (D-127); ten sam warunek w skrypcie startowym', async () => {
  const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
  const p = await import('../../src/ui/prefs.js');
  assert.equal(p.lookPref(), 'horyzont'); assert.equal(p.isHoryzont(), true); mem.set('p2027.look', 'instrument'); assert.equal(p.isHoryzont(), false); mem.set('p2027.look', 'cokolwiek'); assert.equal(p.lookPref(), 'horyzont');
  assert.deepEqual(p.LOOKS.map(l => l[0]), ['horyzont', 'instrument']);
  const html = fs.readFileSync(new URL('../../src/index.html', import.meta.url), 'utf8'); assert.match(html, /g\("look"\)!=="instrument"/); assert.match(html, /"data-look","horyzont"/);
});
