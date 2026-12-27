// Pielęgnacja: okna edycji planu i eksport — wspólne dla obu stylów (D-131; treść z D-094, D-097). Plan jest wyłącznie w danych użytkownika.
import { h, plural } from '../ui/dom.js';
import { checkInput } from '../ui/check.js';
import { sheet } from '../ui/components.js';
import { AREAS, DAY_SHORT, PORY, productUse, STATUS } from '../core/calc/care.js';
import { SLOTS, slotLabel } from './pielegnacja_data.js';

/** @param {import('../core/types').Ctx} ctx @param {() => any} get bieżący model planu */
export function careEditor(ctx, get) {
  const { store, today } = ctx;
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'x';
  const newId = (p, name) => `${p}.${slug(name)}-${Date.now().toString(36)}`;
  const field = (label, el) => h('label', { class: 'field' }, h('span', {}, label), el);
  const opts = (list, cur) => list.map(([v, l]) => h('option', { value: v, selected: v === (cur ?? '') || null }, l));

  async function exportPlan() {
    const model = get(), strip = ({ kind, ...x }) => x;
    const obj = { format: '2027-care', schema: 1, created: today, products: model.products.map(strip), steps: model.steps.map(strip) };
    const file = new File([JSON.stringify(obj, null, 1)], `2027-pielegnacja-${today}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = h('a', { href: URL.createObjectURL(file), download: file.name }); document.body.append(a); a.click(); a.remove();
    ctx.flash('Zapisano plik planu pielęgnacji (tylko na tym urządzeniu).', 'info');
  }

  // ---------------- Okna edycji (sheet): produkt i krok; zapis = nowa wersja definicji (care.def), usunięcie = `deleted`
  function productDialog(p = null) {
    const model = get(), f = {
      name: h('input', { value: p?.name || '', placeholder: 'Nazwa produktu' }),
      area: h('select', {}, opts(AREAS, p?.area || 'twarz')),
      status: h('select', {}, opts(STATUS, p?.status || 'uzywany')),
      opened: h('input', { type: 'date', value: p?.opened || '' }),
      note: h('input', { value: p?.note || '', placeholder: 'np. strefa T, po goleniu' }),
    };
    const use = p ? productUse(model, p.id).length : 0;
    const dlg = sheet(p ? `Edytuj produkt: ${p.name}` : 'Nowy produkt',
      field('Nazwa', f.name), field('Obszar', f.area), field('Status', f.status), field('Data otwarcia (opcjonalnie)', f.opened), field('Notatka', f.note),
      h('div', { class: 'row' },
        h('button', { class: 'primary', onclick: async () => {
          const name = f.name.value.trim();
          if (!name) { dlg.error(new Error('Podaj nazwę produktu.')); f.name.focus(); return; }
          const data = { name, area: f.area.value, status: f.status.value };
          if (f.opened.value) data.opened = f.opened.value;
          if (f.note.value.trim()) data.note = f.note.value.trim();
          if (p?.order != null) data.order = p.order;
          try { await store.record('care.def', { id: p?.id || newId('p', name), kind: 'product', data }); dlg.close(); ctx.flash(p ? `Zapisano: ${name}.` : `Dodano produkt: ${name}.`, 'info'); ctx.rerender(); }
          catch (e) { dlg.error(e); }
        } }, p ? 'Zapisz zmiany' : 'Dodaj produkt'),
        p && h('button', { class: 'danger', onclick: async () => {
          if (!confirm(`Usunąć produkt „${p.name}”?${use ? ` Jest przypisany do ${use} ${plural(use, 'kroku', 'kroków', 'kroków')} — kroki zostaną bez produktu.` : ''}`)) return;
          try { await store.record('care.def', { id: p.id, kind: 'product', data: {}, deleted: true }); dlg.close(); ctx.flash(`Usunięto: ${p.name}.`, 'info'); ctx.rerender(); }
          catch (e) { dlg.error(e); }
        } }, 'Usuń produkt')));
  }

  function stepDialog(s = null) {
    const model = get(), days = new Set(s?.days?.length ? s.days : [1, 2, 3, 4, 5, 6, 7]);
    const groups = [...new Set(model.steps.map(x => x.group).filter(Boolean))];
    const f = {
      text: h('input', { value: s?.text || '', placeholder: 'np. Mycie twarzy' }),
      pora: h('select', {}, opts(PORY.map(p => [p.id, p.label]), s?.pora || 'rano')),
      group: h('input', { value: s?.group || '', list: 'pg-groups', placeholder: 'np. Twarz' }),
      order: h('input', { type: 'number', step: '1', value: s?.order ?? (model.steps.length + 1) }),
      product: h('select', {}, opts([['', '— bez produktu —'], ...model.products.map(p => [p.id, p.name])], s?.product || '')),
      from: h('input', { type: 'date', value: s?.from || '' }),
      until: h('input', { type: 'date', value: s?.until || '' }),
      // Cykl (D-097): N dni kroku, M dni przerwy — liczony od daty „od”
      cycOn: h('input', { type: 'number', min: '0', step: '1', value: s?.cycle?.on || '', placeholder: 'dni' }),
      cycOff: h('input', { type: 'number', min: '0', step: '1', value: s?.cycle?.off ?? '', placeholder: 'dni' }),
      asNeeded: checkInput(h('input', { type: 'checkbox', checked: s?.asNeeded || null })),
      warn: h('input', { value: s?.warn || '', placeholder: 'np. Nie płucz po szczotkowaniu' }),
      wait: h('input', { type: 'number', min: '0', step: '1', value: s?.wait || '', placeholder: 'min' }),
      remind: h('input', { type: 'time', value: s?.remind || '' }),   // D-137: godzina alarmu w pliku .ics
      note: h('input', { value: s?.note || '' }),
      // dotychczasowe powiązanie zostaje na liście także wtedy, gdy slotu nie ma już w planie (zapis nie może go po cichu usunąć)
      slot: h('select', {}, opts([['', '— bez powiązania —'], ...SLOTS(), ...(s?.slot && !SLOTS().some(x => x[0] === s.slot) ? [[s.slot, slotLabel(s.slot)]] : [])], s?.slot || '')),
    };
    const dayBoxes = DAY_SHORT.map((l, i) => h('label', { class: 'chk pg-day' },
      checkInput(h('input', { type: 'checkbox', checked: days.has(i + 1) || null, onchange: e => (e.target.checked ? days.add(i + 1) : days.delete(i + 1)) })), ` ${l}`));
    const dlg = sheet(s ? 'Edytuj krok' : 'Nowy krok',
      field('Czynność', f.text), field('Pora dnia', f.pora), field('Grupa', f.group),
      h('datalist', { id: 'pg-groups' }, groups.map(g => h('option', { value: g }))),
      field('Kolejność', f.order), field('Produkt', f.product),
      h('fieldset', { class: 'pg-days' }, h('legend', {}, 'Dni tygodnia'), dayBoxes),
      h('div', { class: 'row' }, field('Od (opcjonalnie)', f.from), field('Do (opcjonalnie)', f.until)),
      h('div', { class: 'row' }, field('Cykl: dni kroku (opcjonalnie)', f.cycOn), field('Cykl: dni przerwy', f.cycOff)),
      h('label', { class: 'chk' }, f.asNeeded, ' Doraźnie (nie liczy się do postępu dnia)'),
      field('Ostrzeżenie', f.warn), field('Odczekaj po kroku (min)', f.wait), field('Przypomnienie w kalendarzu (opcjonalnie)', f.remind), field('Notatka', f.note), field('Powiązanie z planem dnia', f.slot),
      h('div', { class: 'row' },
        h('button', { class: 'primary', onclick: async () => {
          const text = f.text.value.trim();
          if (!text) { dlg.error(new Error('Podaj czynność.')); f.text.focus(); return; }
          if (!days.size) { dlg.error(new Error('Wybierz co najmniej jeden dzień tygodnia.')); return; }
          if (f.from.value && f.until.value && f.until.value < f.from.value) { dlg.error(new Error('Data „do” jest wcześniejsza niż „od”.')); return; }
          const cOn = Number(f.cycOn.value) || 0, cOff = Number(f.cycOff.value) || 0;
          if (cOn > 0 && !f.from.value) { dlg.error(new Error('Cykl liczony jest od daty „od” — podaj ją.')); f.from.focus(); return; }
          const data = { pora: f.pora.value, group: f.group.value.trim(), order: Number(f.order.value) || 0, text };
          if (days.size < 7) data.days = [...days].sort((a, b) => a - b);
          for (const k of ['product', 'from', 'until', 'slot', 'remind']) if (f[k].value) data[k] = f[k].value;
          if (cOn > 0) data.cycle = { on: cOn, off: cOff };
          if (f.asNeeded.checked) data.asNeeded = true;
          if (f.warn.value.trim()) data.warn = f.warn.value.trim();
          if (Number(f.wait.value) > 0) data.wait = Number(f.wait.value);
          if (f.note.value.trim()) data.note = f.note.value.trim();
          try { await store.record('care.def', { id: s?.id || newId('s', text), kind: 'step', data }); dlg.close(); ctx.flash(s ? 'Zapisano krok.' : 'Dodano krok.', 'info'); ctx.rerender(); }
          catch (e) { dlg.error(e); }
        } }, s ? 'Zapisz zmiany' : 'Dodaj krok'),
        s && h('button', { class: 'danger', onclick: async () => {
          if (!confirm(`Usunąć krok „${s.text}”? Historia odhaczeń zostaje w danych.`)) return;
          try { await store.record('care.def', { id: s.id, kind: 'step', data: {}, deleted: true }); dlg.close(); ctx.flash('Usunięto krok.', 'info'); ctx.rerender(); }
          catch (e) { dlg.error(e); }
        } }, 'Usuń krok')));
  }
  return { exportPlan, productDialog, stepDialog };
}
