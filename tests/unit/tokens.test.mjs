// Tokeny wyglądu (src/ui/tokens.css): spójność motywu ciemnego i kontrast WCAG par używanych w interfejsie.
// Uzupełnia axe-core, który nie widzi stanów (odhaczone serie, zwinięte sekcje) ani tła z color-mix().
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../../src/ui/tokens.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const block = (start) => { const i = css.indexOf(start); assert.ok(i >= 0, `brak bloku ${start}`); const a = css.indexOf('{', i + start.length - 1); return css.slice(a + 1, css.indexOf('}', a)); };
const vars = (body) => Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const light = vars(block(':root {'));
const dark = vars(block(':root[data-theme="dark"] {'));
const darkSystem = vars(block(':root:not([data-theme]) {'));

// D-114: kolory zapisane w OKLCH (oklch(L C H)) albo szesnastkowo — przeliczenie na sRGB (OKLab, B. Ottosson; poza gamutem — przycięcie)
const gam = v => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export const rgbOf = (c) => {
  const m = String(c).trim().match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*\)$/);
  if (m) {
    const L = Number(m[1]) / (m[2] ? 100 : 1), C = Number(m[3]), H = (Number(m[4]) * Math.PI) / 180, a = C * Math.cos(H), b = C * Math.sin(H);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s]
      .map(v => Math.round(Math.min(1, Math.max(0, gam(v))) * 255) / 255);
  }
  assert.match(String(c), /^#[0-9a-f]{3,8}$/i, `nieznany zapis koloru: ${c}`);
  const n = c.replace('#', ''), full = n.length === 3 ? [...n].map(x => x + x).join('') : n;
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) / 255);
};
const lum = (c) => {
  const [r, g, b] = rgbOf(c).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('motyw ciemny: blok ręczny i systemowy są identyczne', () => {
  assert.deepEqual(darkSystem, dark);
});

test('motyw ciemny nadpisuje każdy kolor motywu jasnego', () => {
  const colors = Object.keys(light).filter(k => /^(#[0-9a-f]{3,8}|oklch\()/i.test(light[k]));
  assert.deepEqual(colors.filter(k => !(k in dark)), []);
});

// [tekst/element, tło, minimalny kontrast] — tekst 4,5:1, elementy interfejsu 3:1 (WCAG 1.4.3, 1.4.11)
const PAIRS = [
  ['--text', '--bg', 4.5], ['--text', '--surface', 4.5], ['--text', '--surface-2', 4.5], ['--text', '--sunken', 4.5],
  ['--text-2', '--surface', 4.5], ['--text-2', '--sunken', 4.5], ['--muted', '--surface', 4.5], ['--muted', '--bg', 4.5],
  ['--accent', '--surface', 4.5], ['--accent-ink', '--accent', 4.5],
  ['--on-success', '--success', 4.5],                                      // odhaczona seria / blok CFA
  ['--success', '--surface', 4.5], ['--warning', '--surface', 4.5], ['--danger', '--surface', 4.5],
  ['--cfa', '--surface', 4.5], ['--train', '--surface', 4.5], ['--regen', '--surface', 4.5], ['--care', '--surface', 4.5], ['--care', '--bg', 4.5], // tekst w kolorze domeny (plakietki, opisy)
  ['--p-col', '--surface', 4.5], ['--c-col', '--surface', 4.5], ['--f-col', '--surface', 4.5], ['--org', '--surface', 4.5],
  ['--warn-ink', '--warn-bg', 4.5], ['--ok-ink', '--surface', 4.5],
  ['--border-strong', '--surface', 3],
  // System 2.0 (D-110): przycisk domyślny (--btn), górny kraniec gradientu przycisku głównego (--accent-hi), aktywna zakładka (--accent-soft)
  ['--text', '--btn', 4.5], ['--text-2', '--btn', 4.5], ['--muted', '--btn', 4.5], ['--danger', '--btn', 4.5],
  ['--accent-ink', '--accent-hi', 4.5], ['--accent', '--accent-soft', 4.5], ['--text-2', '--bg', 4.5],
  // D-124: osobny kolor MPW, błękit poza nauką i kolory planów na tle strony (nagłówki modułów, legenda Kalendarza, „Dziś”)
  ['--mpw', '--surface', 4.5], ['--mpw', '--bg', 4.5], ['--cfa', '--bg', 4.5], ['--blue', '--surface', 4.5], ['--blue', '--bg', 4.5],
];
const lab = (c) => {   // OKLab z sRGB (B. Ottosson)
  const [r, g, b] = rgbOf(c).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const deltaE = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i])) * 100;

for (const [name, theme] of [['jasny', light], ['ciemny', { ...light, ...dark }]]) {
  test(`kontrast par tokenów — motyw ${name}`, () => {
    const bad = PAIRS.map(([f, b, min]) => [f, b, min, ratio(theme[f], theme[b])]).filter(([, , min, r]) => r < min)
      .map(([f, b, min, r]) => `${f} na ${b}: ${r.toFixed(2)} < ${min}`);
    assert.deepEqual(bad, []);
  });
}

// D-124: CFA i MPW stoją obok siebie w „Dziś”, Tygodniu i Kalendarzu — kolory muszą się wyraźnie różnić (OKLab × 100)
for (const [name, theme] of [['jasny', light], ['ciemny', { ...light, ...dark }]]) {
  test(`kolory planów nauki rozróżnialne — motyw ${name}`, () => {
    const d = [['--mpw', '--cfa'], ['--mpw', '--regen'], ['--mpw', '--train'], ['--cfa', '--regen']].map(([a, b]) => [`${a} / ${b}`, Math.round(deltaE(theme[a], theme[b]) * 10) / 10]);
    assert.deepEqual(d.filter(([, v]) => v < 12), []);
  });
}

// D-113: akcenty z Ustawień (data-accent) — kontrast par akcentu w obu motywach; blok systemowy ciemny = ręczny ciemny
const ACCENT_PAIRS = [['--accent', '--surface', 4.5], ['--accent', '--bg', 4.5], ['--accent-ink', '--accent', 4.5], ['--accent-ink', '--accent-hi', 4.5], ['--accent', '--accent-soft', 4.5]];
for (const name of ['teal', 'amber']) {
  const l = vars(block(`:root[data-accent="${name}"] {`)), d = vars(block(`:root[data-theme="dark"][data-accent="${name}"] {`));
  const ds = vars(block(`:root:not([data-theme])[data-accent="${name}"] {`));
  test(`akcent ${name}: blok systemowy ciemny = ręczny ciemny`, () => assert.deepEqual(ds, d));
  for (const [tn, theme] of [['jasny', { ...light, ...l }], ['ciemny', { ...light, ...dark, ...d }]]) {
    test(`akcent ${name} — kontrast par (${tn})`, () => {
      const bad = ACCENT_PAIRS.map(([f, b, min]) => [f, b, min, ratio(theme[f], theme[b])]).filter(([, , min, r]) => r < min).map(([f, b, min, r]) => `${f} na ${b}: ${r.toFixed(2)} < ${min}`);
      assert.deepEqual(bad, []);
    });
  }
}

// D-114: głęboka czerń (OLED) — tylko w motywie ciemnym; blok systemowy = ręczny, te same pary kontrastu na czarnym tle i uniesionych powierzchniach
const oled = vars(block(':root[data-oled][data-theme="dark"] {'));
const oledSystem = vars(block(':root[data-oled]:not([data-theme]) {'));
test('OLED: blok systemowy ciemny = ręczny ciemny', () => assert.deepEqual(oledSystem, oled));
test('kontrast par tokenów — motyw ciemny OLED', () => {
  const theme = { ...light, ...dark, ...oled };
  const bad = PAIRS.map(([f, b, min]) => [f, b, min, ratio(theme[f], theme[b])]).filter(([, , min, r]) => r < min).map(([f, b, min, r]) => `${f} na ${b}: ${r.toFixed(2)} < ${min}`);
  assert.deepEqual(bad, []);
});
// D-114: kolory zapisane w OKLCH mieszczą się w gamucie sRGB — tolerancja 3/255 (zaokrąglenie zapisu kolorów na granicy gamutu, np. kanał 0 lub 255);
// kolor dalej poza gamutem byłby na ekranie przycięty i różniłby się od projektu
test('kolory OKLCH w gamucie sRGB', () => {
  const out = [];
  for (const [name, t] of [['jasny', light], ['ciemny', dark], ['OLED', oled]]) for (const [k, v] of Object.entries(t)) {
    const m = String(v).match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/);
    if (!m) continue;
    const L = +m[1], C = +m[2], H = (+m[3] * Math.PI) / 180, a = C * Math.cos(H), b = C * Math.sin(H);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const lin = [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s];
    if (lin.some(x => x < -3 / 255 || x > 1 + 3 / 255)) out.push(`${name} ${k}: ${v}`);
  }
  assert.deepEqual(out, []);
});

// ==========================================================================
// D-125: wygląd „Horyzont” (data-look="horyzont") — te same nazwy tokenów i te same wymagania co w obecnym wyglądzie
// ==========================================================================
const HZ = ':root[data-look="horyzont"]';
const hLight = vars(block(`${HZ} {`)), hDark = vars(block(`${HZ}[data-theme="dark"] {`)), hDarkSystem = vars(block(`${HZ}:not([data-theme]) {`));
const hOled = vars(block(`${HZ}[data-oled][data-theme="dark"] {`)), hOledSystem = vars(block(`${HZ}[data-oled]:not([data-theme]) {`));
const HTHEMES = [['jasny', { ...light, ...hLight }], ['ciemny', { ...light, ...dark, ...hLight, ...hDark }], ['OLED', { ...light, ...dark, ...oled, ...hLight, ...hDark, ...hOled }]];

test('Horyzont: blok systemowy ciemny = ręczny ciemny (także OLED)', () => { assert.deepEqual(hDarkSystem, hDark); assert.deepEqual(hOledSystem, hOled); });

test('Horyzont: każdy kolor obecnego wyglądu ma odpowiednik w obu motywach', () => {
  const colors = Object.keys(light).filter(k => /^(#[0-9a-f]{3,8}|oklch\()/i.test(light[k]) && !/^--(blue|p-col)$/.test(k));
  assert.deepEqual(colors.filter(k => !(k in hLight)), [], 'motyw jasny'); assert.deepEqual(colors.filter(k => !(k in hDark)), [], 'motyw ciemny');
});

for (const [name, theme] of HTHEMES) {
  test(`Horyzont: kontrast par tokenów — ${name}`, () => {
    const bad = PAIRS.map(([f, b, min]) => [f, b, min, ratio(theme[f], theme[b])]).filter(([, , min, r]) => r < min).map(([f, b, min, r]) => `${f} na ${b}: ${r.toFixed(2)} < ${min}`);
    assert.deepEqual(bad, []);
  });
  test(`Horyzont: kolory danych rozróżnialne — ${name}`, () => {
    const d = [['--mpw', '--cfa'], ['--mpw', '--regen'], ['--mpw', '--train'], ['--cfa', '--regen'], ['--train', '--care'], ['--success', '--warning'], ['--p-col', '--c-col'], ['--c-col', '--f-col'], ['--success', '--danger']]
      .map(([a, b]) => [`${a} / ${b}`, Math.round(deltaE(theme[a], theme[b]) * 10) / 10]);
    assert.deepEqual(d.filter(([, v]) => v < 12), []);
  });
}

// Gamut: poza `@media (color-gamut: p3)` barwy mieszczą się w sRGB, w środku — w Display P3 (inaczej ekran przycina je do innego odcienia)
const linear = (v, m) => { const [L, C, H] = v, h = (H * Math.PI) / 180, a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s];
  return m ? m.map(r => r.reduce((x, k, i) => x + k * rgb[i], 0)) : rgb; };
const TO_P3 = [[0.8224621, 0.1775380, 0], [0.0331941, 0.9668058, 0], [0.0170827, 0.0723974, 0.9105199]];   // liniowe sRGB → liniowe Display P3 (D65)
test('Horyzont: kolory w gamucie sRGB, a w bloku szerokiej gamy — w Display P3', () => {
  const at = css.indexOf('@media (color-gamut: p3)'), from = css.indexOf(`${HZ} {`), end = css.indexOf('@supports (transition-timing-function', at), out = [];
  assert.ok(from > 0 && at > from && end > at);
  for (const [name, part, m] of [['sRGB', css.slice(from, at), null], ['P3', css.slice(at, end), TO_P3]]) {
    const all = [...part.matchAll(/(--[\w-]+):\s*oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/g)]; assert.ok(all.length > 60, `${name}: ${all.length} kolorów`);
    for (const [, k, L, C, H] of all) if (linear([+L, +C, +H], m).some(x => x < -4 / 255 || x > 1 + 4 / 255)) out.push(`${name} ${k}: oklch(${L} ${C} ${H})`);
  }
  assert.deepEqual(out, []);
});

test('Horyzont: rampa każdej dziedziny rośnie od nocy do żaru i jest wspólna dla sRGB i P3', () => {
  const rows = [...css.matchAll(/:root\[data-look="horyzont"\](\[data-(?:domain|mod)="\w+"\])[^{]*\{([^}]*--g0:[^}]*)\}/g)].map(m => [m[1], vars(m[2])]);
  const names = rows.map(r => r[0]); assert.equal(rows.length, 22, names.join(' ')); assert.deepEqual(names.slice(0, 11), names.slice(11), 'te same dziedziny w obu gamach');
  for (const [n, v] of rows) { const L = ['--g0', '--g1', '--g2', '--g3', '--g4'].map(k => Number(v[k].match(/oklch\(([\d.]+)/)[1])); assert.ok(L.every((x, i) => !i || x > L[i - 1] + .07), `${n}: ${L}`); }
  // tekst na niebie: nadtytuł i nazwa na najciemniejszych stopniach (kontrast na gotowym obrazie mierzy tests/e2e/horyzont.py)
  for (const [n, v] of rows.slice(0, 11)) assert.ok(ratio(hDark['--text'], v['--g1']) >= 7 && ratio(v['--g4'], v['--g1']) >= 7, `${n}: tekst na niebie`);
});
