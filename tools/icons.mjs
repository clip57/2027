// Generuje src/ui/icons.js z wybranych ikon Lucide (licencja ISC, node_modules/lucide-static).
// Uruchom po zmianie listy: node tools/icons.mjs. Wynik jest wersjonowany — build nie wymaga pakietu.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'node_modules/lucide-static/icons');
export const NAMES = ['sun', 'moon', 'monitor', 'utensils', 'dumbbell', 'graduation-cap', 'ellipsis', 'pill', 'package', 'chef-hat',
  'shield-check', 'target', 'database', 'cloud-upload', 'cloud-download', 'panel-left-close', 'panel-left-open', 'chevron-left',
  'chevron-right', 'chevron-down', 'check', 'x', 'triangle-alert', 'info', 'clock', 'calendar', 'flame', 'timer', 'play', 'pause',
  'plus', 'minus', 'search', 'list-checks', 'book-open', 'refresh-cw', 'circle-check', 'shopping-cart', 'heart-pulse', 'zap',
  'square', 'copy', 'equal', 'printer', 'skip-forward', 'calendar-clock', 'list-todo',
  'undo-2', 'history', 'clipboard-list', 'settings', 'snowflake', 'thermometer', 'refrigerator', 'soup', 'archive', 'map-pin', 'alarm-clock', 'save', 'receipt', 'sliders-horizontal', 'package-check', 'clock-3',
  'cloud', 'cloud-check', 'cloud-off', 'lock', 'log-in', 'log-out',
  'smartphone', 'trash-2', 'download', 'folder-open', 'pencil', 'pen-line', 'calendar-plus', 'calendar-range', 'keyboard', 'activity', 'bell', 'arrow-right',
  'sparkles', 'sun-medium', 'droplets', 'landmark',
  // D-114 (System 4.0): tryb skupienia, ikony zamiast emoji (M4), ustawienia OLED i dźwięków
  'focus', 'trophy', 'bone', 'thermometer-sun', 'lock-keyhole', 'volume-2', 'moon-star', 'bug',
  // D-124: ikony zamiast emoji — Meal Prep (karty), dziennik sesji (basen, rower), Poradnik (nie)
  'leaf', 'leafy-green', 'wheat', 'cup-soda', 'coffee', 'drumstick', 'cooking-pot', 'salad', 'waves', 'bike', 'circle-x',
  // D-126 („Horyzont”, „Dziś” i dolny pasek): praca, dom, linki zewnętrzne, liczby
  'briefcase', 'house', 'arrow-up-right'];
// D-130 („Horyzont”, etap 4): własne znaki modułów. Wszystkie stoją na wspólnej linii horyzontu (LINE), siatka 24, kreska 1,7, zaokrąglone końce.
// Klucz to nazwa ikony Lucide, którą znak zastępuje w stylu „Horyzont” — moduły podają te same nazwy w obu stylach.
const LINE = 'M3 18.5h18';
export const HORIZON = {
  sun: 'M7 18.5a5 5 0 0 1 10 0M12 6.5v3M4.9 10.4l2 2M19.1 10.4l-2 2',
  calendar: 'M6 18.5V12M10 18.5V8M14 18.5v-4M18 18.5V6',
  sparkles: 'M12 5c2.9 3.6 4.7 6 4.7 8.7a4.7 4.7 0 0 1-9.4 0C7.3 11 9.1 8.6 12 5Z',
  utensils: 'M4.5 10h15c0 4.6-3.2 8.5-7.5 8.5S4.500 14.6 4.500 10ZM12 4.500v2.500',
  dumbbell: 'M4.2 11.8v4.2M7.4 8.5v10M16.6 8.5v10M19.8 11.8v4.2M7.4 13.9h9.2',
  'book-open': 'M12 18.5v-10C10 6.6 7 6.2 4 6.8v9.6c3-.5 6-.2 8 2.1 2-2.3 5-2.6 8-2.1V6.8c-3-.6-6-.2-8 1.7',
  'graduation-cap': 'M12 18.5v-10C10 6.6 7 6.2 4 6.8v9.6c3-.5 6-.2 8 2.1 2-2.3 5-2.6 8-2.1V6.8c-3-.6-6-.2-8 1.7',
  landmark: 'M4.500 9.500 12 5l7.500 4.500ZM6.500 12v6.500M10.200 12v6.500M13.800 12v6.500M17.500 12v6.500',
  'pen-line': 'M8 15.300l.8-3.500 7.300-7.300a1.900 1.900 0 0 1 2.700 2.700l-7.300 7.300ZM14.300 6.300 17 9',   // D-132: Praca dyplomowa
  package: 'M4.5 18.5V13h7v5.5M12.5 18.5V13h7v5.5M8.5 13V7.5h7V13',
  'chef-hat': 'M6 18.5v-7h12v7M3.8 11.5h16.4M9.5 8h5',
  pill: 'M8.8 18.5V9.2a3.2 3.2 0 0 1 6.4 0v9.3M8.8 13.2h6.4',
  target: 'M4 14.5c4.5 0 4.5-7.5 8-7.5s3.5 7.5 8 7.5',
  'shield-check': 'M12 18.5c-3.9-1.7-5.5-4.2-5.5-7.2V7L12 4.8 17.5 7v4.3c0 3-1.6 5.5-5.5 7.2Z',
  database: 'M8 15V6.5M5.3 9.2 8 6.5l2.7 2.7M16 6.5V15M13.3 12.3 16 15l2.7-2.7',
  house: 'M6 18.5v-7l6-5 6 5v7',
  briefcase: 'M5 18.5v-9h14v9M9.5 9.5v-3h5v3',
};
const horizon = Object.fromEntries(Object.entries(HORIZON).map(([k, d]) => [k, d.replace(/(\.\d*?[1-9])0+(?=\D|$)/g, '$1') + LINE]));
const out = {};
for (const n of NAMES) {
  const svg = fs.readFileSync(path.join(DIR, `${n}.svg`), 'utf8');
  out[n] = [...svg.matchAll(/<(path|circle|rect|line|polyline|polygon|ellipse)\b([^>]*?)\/?>/g)].map(([, tag, attrs]) =>
    [tag, Object.fromEntries([...attrs.matchAll(/([a-z][a-z0-9-]*)="([^"]*)"/g)].map(m => [m[1], m[2]]))]);
  if (!out[n].length) throw new Error(`Pusta ikona: ${n}`);
}
fs.writeFileSync(path.join(ROOT, 'src/ui/icons.js'), `// Wygenerowane przez tools/icons.mjs — ikony Lucide (ISC, https://lucide.dev). Nie edytuj ręcznie.
const NS = 'http://www.w3.org/2000/svg';
export const ICONS = ${JSON.stringify(out)};
// Znaki modułów stylu „Horyzont” (D-130) — na wspólnej linii; pozostałe ikony wspólne dla obu stylów
export const HORIZON = ${JSON.stringify(horizon)};
// Ikona SVG bez innerHTML. Domyślnie dekoracyjna (aria-hidden); z etykietą — rola img.
export function icon(name, { size = 20, label = null, cls = '' } = {}) {
  const own = document.documentElement.dataset.look === 'horyzont' ? HORIZON[name] : null, svg = document.createElementNS(NS, 'svg');
  const at = { xmlns: NS, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': own ? 1.7 : 2,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: \`ico \${cls}\`.trim(), focusable: 'false' };
  Object.entries(at).forEach(([k, v]) => svg.setAttribute(k, String(v)));
  if (label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); } else svg.setAttribute('aria-hidden', 'true');
  for (const [tag, attrs] of own ? [['path', { d: own }]] : ICONS[name] || []) {
    const el = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    svg.append(el);
  }
  return svg;
}
`);
console.log('icons.js:', NAMES.length, 'ikon,', fs.statSync(path.join(ROOT, 'src/ui/icons.js')).size, 'B');
