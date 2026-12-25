// D-134: Sprawy — własne terminy i zegary planu (core/calc/matters.js) w „Dziś”, w widoku #/dzis?v=sprawy i w „Roku”. Zapis wyłącznie przez `setting`.
import { h, add, clear, plural } from '../ui/dom.js';
import { sheet } from '../ui/components.js';
import { icon } from '../ui/icons.js';
import { btn, link, nb } from '../ui/hz.js';
import { flat } from '../ui/hz-head.js';
import { checkBtn, markToggled } from '../ui/check.js';
import { sfx } from '../ui/signal.js';
import { hiddenCards, isHoryzont } from '../ui/prefs.js';
import { diffDays, isValidDay, listDate } from '../core/dates.js';
import { board, clash, near, OWN } from '../core/calc/matters.js';
import { poranekSheet } from './poranek.js';

const days = n => `${n} ${plural(n, 'dzień', 'dni', 'dni')}`;
/** Kiedy: „dziś, 15:00”, „do pt 05.03, za 70 dni”, „termin minął 3 dni temu”. @param {import('../core/calc/matters.js').Matter} x */
export function whenText(x, today) {
  const d = diffDays(today, x.date), rel = d < 0 ? `${days(-d)} po terminie` : d === 0 ? 'dziś' : d === 1 ? 'jutro' : `za ${days(d)}`;
  return `${x.own ? '' : x.from > today ? `od ${listDate(x.from)} ` : ''}${x.own ? '' : 'do '}${listDate(x.date)}${x.time ? `, ${x.time}` : ''}, ${rel}`;
}
const save = async (ctx, key, value) => { try { await ctx.store.record('setting', { key, value }); } catch (e) { ctx.flash(e.message || String(e)); return false; } ctx.rerender(); return true; };
/** Odhaczenie z „Cofnij”; zegar powtarzalny zapamiętuje dzień wykonania i przechodzi na następny termin. */
export async function toggleMatter(ctx, x) {
  const prev = ctx.store.state.settings[x.key] ?? null, on = !x.done; markToggled(x.key); if (on) sfx('check');
  if (await save(ctx, x.key, x.mark)) ctx.flash(`${x.brief || x.title}: ${on ? 'zrobione' : 'do zrobienia'}`, 'ok', { action: { label: 'Cofnij', icon: 'undo-2', aria: `Cofnij: ${x.brief || x.title}`, run: () => save(ctx, x.key, prev) } });
}

/** Okno sprawy: nowa albo edycja. @param {import('../core/types').Ctx} ctx @param {import('../core/calc/matters.js').Matter | null} edit */
export function sprawaSheet(ctx, edit = null, text = '') {
  const field = (label, el) => h('label', { class: 'field' }, h('span', {}, label), el), input = o => /** @type {HTMLInputElement} */ (h('input', o));
  const t = input({ value: edit?.title || text || null, maxlength: '200', autocomplete: 'off' }), d = input({ type: 'date', value: edit?.date || ctx.today }), g = input({ type: 'time', value: edit?.time || null }), note = input({ value: edit?.note || null, maxlength: '500', autocomplete: 'off' });
  const m = /** @type {HTMLSelectElement} */ (h('select', {}, [[30, '30 min'], [60, '1 h'], [90, '1 h 30 min'], [120, '2 h'], [180, '3 h'], [240, '4 h']].map(([v, l]) => h('option', { value: String(v), selected: v === (edit?.min || 60) || null }, l))));
  const info = h('p', { class: 'mat-hint', role: 'status', hidden: true });
  const look = () => { const l = clash(d.value, g.value, Number(m.value)); clear(info); info.hidden = !l.length; if (l.length) add(info, icon('info', { size: 18 }), h('span', {}, nb(`O tej porze w planie: ${l.slice(0, 3).map(p => `${p.from}–${p.to} ${p.b ? `blok ${p.b.blok}` : p.name}`).join(', ')}${l.length > 3 ? ` i ${l.length - 3} więcej` : ''}.`))); };
  for (const el of [d, g, m]) el.addEventListener('change', look);
  const dlg = sheet(edit ? 'Edytuj sprawę' : 'Nowa sprawa', field('Co', t), h('div', { class: 'mat-g' }, field('Dzień', d), field('Godzina (opcjonalnie)', g), h('div', { class: 'mat-wide' }, field('Czas trwania', m))), info, field('Notatka (opcjonalnie)', note),
    h('div', { class: 'row' }, h('button', { class: 'primary', type: 'button', onclick: async () => {
      if (!t.value.trim()) { dlg.error(new Error('Wpisz, co jest do zrobienia.')); t.focus(); return; }
      if (!isValidDay(d.value)) { dlg.error(new Error('Podaj dzień.')); d.focus(); return; }
      const key = edit?.key || `${OWN}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const value = { text: t.value.trim(), date: d.value, time: g.value || null, min: Number(m.value), note: note.value.trim(), done: edit?.done || false };
      if (await save(ctx, key, value)) { dlg.close(); ctx.flash(edit ? 'Zapisano zmiany.' : `Dodano sprawę: ${value.text}, ${listDate(value.date)}.`, 'ok'); }
    } }, edit ? 'Zapisz zmiany' : 'Dodaj sprawę'),
    edit && h('button', { type: 'button', onclick: async () => { const prev = ctx.store.state.settings[edit.key]; if (await save(ctx, edit.key, null)) { dlg.close(); ctx.flash(`Usunięto: ${edit.title}`, 'ok', { action: { label: 'Cofnij', icon: 'undo-2', aria: 'Cofnij usunięcie sprawy', run: () => save(ctx, edit.key, prev) } }); } } }, icon('trash-2', { size: 18 }), 'Usuń')));
  look(); t.focus();
}

/** Wiersze spraw. `brief` — krótka nazwa w „Dziś” (bez nazw dawek, D-041). */
function list(ctx, l, brief = false) {
  return h('ul', { class: 'mat-l is-todo' }, l.map(x => { const name = (brief && x.brief) || x.title, late = !x.done && x.date < ctx.today;
    return h('li', { class: `${x.done ? 'is-done' : ''}${late ? ' is-late' : ''}`.trim() || null }, x.act ? h('span', { class: 'mat-ic' }, icon('activity', { size: 20 })) : checkBtn({ key: x.key, on: x.done, aria: `${name}: ${x.done ? 'zrobione' : 'do zrobienia'}`, onclick: () => toggleMatter(ctx, x), disabled: !ctx.store }),
      h('div', {}, h('p', { class: 'mat-t' }, nb(name)), !x.done && h('p', { class: 'mat-w' }, nb(whenText(x, ctx.today))), !brief && x.note && h('p', { class: 'mat-n' }, nb(x.note))),
      x.own ? h('button', { class: 'mat-e', 'aria-label': `Edytuj: ${name}`, onclick: () => sprawaSheet(ctx, x) }, icon('pencil', { size: 18 })) : x.act ? h('button', { class: 'mat-e', 'aria-label': `Wpisz: ${name}`, onclick: () => poranekSheet(ctx) }, icon('pencil', { size: 18 }))
        : x.href && h('a', { class: 'mat-e', href: x.href, 'aria-label': `Otwórz: ${name}`, ...(x.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }, icon(x.href.startsWith('http') ? 'arrow-up-right' : 'chevron-right', { size: 18 }))); }));
}

/** Karta w „Dziś” (dzień bieżący). */
export function sprawyBox(ctx) {
  const s = ctx.store?.state?.settings; if (!s || hiddenCards().has('todo')) return null;
  const l = near(s, ctx.today), hz = isHoryzont(), body = l.length ? list(ctx, l.slice(0, 5), true) : h('p', { class: hz ? 'hz-mute' : 'muted' }, 'Nic w najbliższych 7 dniach.'), more = l.length > 5 ? `Wszystkie, ${l.length}` : 'Wszystkie';
  return hz ? h('section', { class: 'hz-box mat-todo', 'aria-labelledby': 'hz-todo-h' }, h('h2', { id: 'hz-todo-h' }, 'Sprawy'), body, h('div', { class: 'hz-attn-a' }, btn('Dodaj', () => sprawaSheet(ctx), { ic: 'plus', cls: 'is-small', 'aria-label': 'Dodaj sprawę' }), link(more, '#/dzis?v=sprawy', { cls: 'is-small', 'aria-label': 'Wszystkie sprawy' })))
    : h('section', { class: 'dz-card' }, h('div', { class: 'dz-card-h' }, h('span', { class: 'dz-ic' }, icon('list-todo', { size: 18 })), h('h2', {}, 'Sprawy'), h('a', { class: 'dz-more', href: '#/dzis?v=sprawy', 'aria-label': 'Sprawy — otwórz' }, icon('chevron-right', { size: 18 }))), body, h('button', { onclick: () => sprawaSheet(ctx) }, 'Dodaj sprawę'));
}

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderSprawy(root, ctx) {
  const b = board(ctx.store?.state?.settings || {}, ctx.today), hz = isHoryzont(), part = (name, l) => l.length > 0 && h('section', { class: hz ? null : 'panel' }, h('h2', {}, name), list(ctx, l));
  const parts = [part('Po terminie', b.late), part('Teraz', b.now), part('Później', b.later), b.done.length > 0 && h('details', { class: 'mat-more' }, h('summary', {}, `Zrobione, ${b.done.length}`), list(ctx, b.done))];
  const intro = 'Terminy z planu i egzaminów wypełniają się same. Obok są Twoje sprawy.';
  if (!hz) { add(root, h('h1', {}, 'Sprawy'), h('p', { class: 'muted' }, intro), h('div', { class: 'row mat-top' }, h('button', { class: 'primary', onclick: () => sprawaSheet(ctx) }, 'Dodaj sprawę'), h('a', { class: 'btn', href: '#/dzis' }, 'Dziś')), parts); return; }
  flat(root); add(root, h('header', { class: 'hz-fh' }, h('div', { class: 'hz-head-d' }, h('h1', {}, 'Sprawy'), btn('Dodaj', () => sprawaSheet(ctx), { ic: 'plus', cls: 'is-main is-small', 'aria-label': 'Dodaj sprawę' })), h('p', { class: 'hz-mute' }, intro)), h('div', { class: 'hz-view is-sprawy' }, parts));
}

/** Polecenia z adresu: #/dzis?a=poranek (Skrót na iPhonie, kalendarz) i #/dzis?a=sprawa&t=… (wyszukiwarka). */
export function openFromAddress(ctx) {
  const p = new URLSearchParams(ctx.params), a = p.get('a'), t = p.get('t') || ''; if (a !== 'poranek' && a !== 'sprawa') return;
  p.delete('a'); p.delete('t'); ctx.params.delete('a'); ctx.params.delete('t'); history.replaceState(history.state, '', `#/dzis${p.size ? `?${p}` : ''}`);
  if (ctx.store) setTimeout(() => { if (!document.querySelector('dialog[open]')) { if (a === 'poranek') poranekSheet(ctx); else sprawaSheet(ctx, null, t); } }, 0);
}
