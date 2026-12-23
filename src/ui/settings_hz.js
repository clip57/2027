// D-131 („Horyzont”, etap 5): Ustawienia tego urządzenia — każda opcja od razu pokazuje skutek, a motyw ma podgląd z sylwetką dzisiejszego dnia. Klucze i wartości wspólne z settings.js.
import { add, h } from './dom.js';
import { btn, choose, link } from './hz.js';
import { flat } from './hz-head.js';
import { silhouette } from './skyline.js';
import { checkInput } from './check.js';
import { sfx, signal, unlockAudio } from './signal.js';
import { DENSITIES, DZ_CARDS, hiddenCards, LOOKS, lookPref, MOTIONS, motionPref, oledOn, setHiddenCards, setLook, setMotion, setOled, setSfx, setSound, setStartPref, setTabsPref, setUiPref, sfxOn, soundOn, startPref, tabsPref, TEXT_SIZES, THEMES, themePref, uiPref } from './prefs.js';
import { dayPoints } from '../core/calc/day-points.js';
import { resolveDay } from '../core/resolver.js';

const seg = (label, opts, value, on, cls = '') => h('div', { class: `hz-sg ${cls}`.trim(), role: 'group', 'aria-label': label }, opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => on(v) }, t)));
const row = (title, hint, ...control) => h('div', { class: 'hz-us' }, h('div', {}, h('h3', {}, title), hint && h('p', {}, hint)), h('div', { class: 'hz-us-c' }, control)), ONOFF = [[true, 'Włączony'], [false, 'Wyłączony']];

/** @param {HTMLElement} root @param {any} ctx */
export function renderSettingsHz(root, ctx) {
  flat(root); const set = fn => v => { fn(v); ctx.rerender(); }, ids = ctx.allModules.map(m => m.id), tabs = tabsPref(ids) || ctx.defaultTabs, own = !!tabsPref(ids), hid = hiddenCards(), P = dayPoints(resolveDay(ctx.today)), name = Object.fromEntries(ctx.allModules.map(m => [m.id, m.name]));
  // Dolny pasek: „Dziś” jest kapsułą, więc wybór dotyczy trzech miejsc; własny pasek bez „Dziś” (z wcześniejszego wyglądu) ma cztery
  const slots = tabs.map((id, i) => ({ id, i })).filter(x => x.id !== 'dzis'), pickTab = (i, id) => { const next = [...tabs], j = next.indexOf(id); if (j >= 0) next[j] = next[i]; next[i] = id; setTabsPref(next.join(',') === ctx.defaultTabs.join(',') ? null : next); ctx.rerender(); };
  const theme = ([k, label]) => h('button', { type: 'button', class: `hz-th is-${k}`, 'aria-pressed': String(themePref() === k), onclick: e => ctx.setTheme(k, e.currentTarget) }, h('span', { 'aria-hidden': 'true' }, silhouette(ctx.today, P, () => 'next', { from: 435, to: 1350 }), h('i', {}), h('i', {}), h('i', {})), h('b', {}, label));
  add(root, h('header', { class: 'hz-fh' }, h('h1', {}, 'Ustawienia'), h('p', { class: 'hz-mute' }, 'Dotyczą tylko tego urządzenia i nie są synchronizowane.')), h('div', { class: 'hz-view is-duo is-ust' },
    h('section', { 'aria-labelledby': 'set-look' }, h('h2', { id: 'set-look' }, 'Wygląd'), h('div', { class: 'hz-ths', role: 'group', 'aria-label': 'Motyw' }, THEMES.map(theme)),
      row('Styl', '„Poprzedni” to wcześniejszy wygląd. Dane są te same, w każdej chwili można zmienić.', seg('Styl', LOOKS, lookPref(), set(setLook))),
      row('Rozmiar tekstu', 'Większy powiększa cały interfejs o około 6%.', seg('Rozmiar tekstu', TEXT_SIZES, uiPref('text'), set(v => setUiPref('text', v)), 'is-size')),
      row('Odstępy', 'Zwarte mieszczą więcej treści na ekranie.', seg('Odstępy', [[DENSITIES[0][0], 'Wygodne'], [DENSITIES[1][0], 'Zwarte']], uiPref('density'), set(v => setUiPref('density', v)), 'is-dens')),
      row('Ruch', 'Spokojny wyłącza przejścia i rozbłyski. Ograniczenie ruchu w systemie działa niezależnie.', seg('Ruch', MOTIONS, motionPref(), set(setMotion))),
      row('Głęboka czerń (OLED)', 'W ciemnym motywie tło jest całkowicie czarne.', seg('Głęboka czerń', [[true, 'Włączona'], [false, 'Wyłączona']], oledOn(), set(setOled)))),
    h('section', { 'aria-labelledby': 'set-beh' }, h('h2', { id: 'set-beh' }, 'Zachowanie'),
      row('Sygnał minutników', 'Koniec przerwy w treningu, minutnika meal prep i odczekania w pielęgnacji.', seg('Sygnał minutników', ONOFF, soundOn(), set(setSound)), btn('Sprawdź', () => { unlockAudio(); setTimeout(() => signal(), 60); }, { ic: 'bell', cls: 'is-quiet', 'aria-label': 'Sprawdź sygnał minutników', disabled: !soundOn() || null })),
      row('Dźwięk odhaczania', 'Krótki dźwięk przy odhaczeniu i po ukończonej sesji.', seg('Dźwięk odhaczania', ONOFF, sfxOn(), set(setSfx)), btn('Sprawdź', () => { sfx('check'); setTimeout(() => sfx('done'), 260); }, { ic: 'volume-2', cls: 'is-quiet', 'aria-label': 'Sprawdź dźwięk odhaczania', disabled: !sfxOn() || null })),
      row('Ekran startowy', 'Moduł otwierany przy uruchomieniu aplikacji.', choose('Moduł', ctx.modules.map(m => [m.id, m.name]), startPref(), v => { setStartPref(v); ctx.flash('Zapisano ekran startowy.', 'info'); })),
      row('Dolny pasek', slots.length === 3 ? 'Trzy miejsca między „Dziś” a „Więcej” na telefonie. Zmiana widoczna od razu.' : 'Cztery moduły na telefonie, pozostałe w „Więcej”.', h('div', { class: `hz-us-p is-${slots.length}` }, slots.map(({ id, i }, k) => choose(`Miejsce ${k + 1}`, ids.filter(x => slots.length > 3 || x !== 'dzis').map(x => [x, name[x]]), id, v => pickTab(i, v)))), own && btn('Domyślne', () => { setTabsPref(null); ctx.rerender(); }, { ic: 'undo-2', cls: 'is-quiet' })),
      row('Karty w „Dziś”', 'Które podsumowania widać obok planu dnia.', h('div', { class: 'hz-us-k', role: 'group', 'aria-label': 'Karty w „Dziś”' }, DZ_CARDS.map(([id, label]) => h('label', {}, checkInput(h('input', { type: 'checkbox', checked: !hid.has(id) || null, onchange: e => { const s = hiddenCards(); if (e.target.checked) s.delete(id); else s.add(id); setHiddenCards(s); } })), h('span', {}, label)))))),
    h('section', { class: 'is-all' }, h('h2', {}, 'Dane i wersja'), h('p', { class: 'hz-mute' }, 'Kopie, plik i synchronizacja są w module Dane.'), h('dl', { class: 'hz-dl' }, h('div', {}, h('dt', {}, 'Wersja'), h('dd', { title: ctx.version[1] }, ctx.version[0]))), h('div', { class: 'hz-acts' }, link('Dane i synchronizacja', '#/dane', { ic: 'database', cls: 'is-quiet' }), link('Widok na stojak', '#/stojak', { ic: 'monitor', cls: 'is-quiet' })))));
}
