// D-131 („Horyzont”, etap 5): Pielęgnacja — kolumna to pora dnia, światło to krok; niżej pory z krokami, tydzień, produkty i plan z edycją.
// Treść planu wyłącznie z danych użytkownika (D-094). Zapisy, okna edycji i eksport wspólne ze stylem „Poprzedni” (pielegnacja_edit.js); minutnik globalny (signal.js), wspólny z trybem rutyny i „Dziś”.
import { add, h, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { region } from '../ui/patch.js';
import { btn, choose, link, nb, roundBtn, roundLink } from '../ui/hz.js';
import { head, tabs } from '../ui/hz-head.js';
import { timerChip } from '../ui/components.js';
import { markToggled } from '../ui/check.js';
import { sfx } from '../ui/signal.js';
import { AREAS, byPora, careModel, DAY_SHORT, isDone, productUse, progress, ruleText, STATUS, stepsFor, upcomingChanges, weekGrid } from '../core/calc/care.js';
import { inPlan, PLAN_END, PLAN_START } from '../core/resolver.js';
import { addDays, dayShort, diffDays, longDate, shortDate, spanDate, weekday } from '../core/dates.js';
import { checkRow } from './dzis_hz_kit.js';
import { count, dateText, dayHead, frame } from './dieta_hz_kit.js';
import { renderCareFocusHz } from './pielegnacja_focus_hz.js';
import { careEditor } from './pielegnacja_edit.js';
import { slotLabel, usage } from './pielegnacja_data.js';

const NAME = Object.fromEntries(STATUS), steps = n => count(n, 'krok', 'kroki', 'kroków'), ofSteps = n => `z ${n} ${plural(n, 'kroku', 'kroków', 'kroków')}`, req = l => l.filter(s => !s.asNeeded);
const rule = s => nb(ruleText(s).replace(/ · /g, ', '));
const views = cur => tabs('Pielęgnacja', [['dzien', 'Dzień', '#/pielegnacja'], ['tydzien', 'Tydzień', '#/pielegnacja?v=tydzien'], ['produkty', 'Produkty', '#/pielegnacja?v=produkty'], ['plan', 'Plan', '#/pielegnacja?v=plan']], cur, 'is-big is-4');
const poraNow = () => { const g = new Date().getHours(); return g < 12 ? 'rano' : g < 18 ? 'dzien' : 'wieczor'; };

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderCareHz(root, ctx) {
  root.classList.add('is-hz'); const { store, today, params } = ctx, view = params.get('v') || 'dzien', date = params.get('d') || today;
  const page = (o, cls, ...body) => add(root, frame('care', head({ domain: 'care', name: 'Pielęgnacja', main: views(view), under: 0, ...o }), cls, body));
  if (!store) { page({ num: '–', title: 'Baza danych jest niedostępna' }, ''); return; }
  let model = careModel(store.state.careDefs || []), done = store.state.careDone || {}; const derive = () => { model = careModel(store.state.careDefs || []); done = store.state.careDone || {}; }, edit = careEditor(ctx, () => model);
  const io = [link('Importuj w Danych', '#/dane', { ic: 'folder-open', cls: model.empty && view !== 'plan' ? 'is-main' : 'is-quiet' })];
  if (model.empty && view !== 'plan') { page({ num: 0, unit: 'kroków', title: 'Brak planu pielęgnacji', sub: 'Plan jest wyłącznie w Twoich danych, nie ma go w kodzie aplikacji. Wczytaj plik planu w Danych albo dodaj kroki ręcznie.', actions: [io, link('Dodaj kroki ręcznie', '#/pielegnacja?v=plan', { ic: 'plus' })] }, ''); return; }
  if (view === 'fokus') return renderCareFocusHz(root, ctx, date);
  if (view === 'tydzien') return week(); if (view === 'produkty') return products(); if (view === 'plan') return plan(); return day();

  function day() {
    const at = d => (d === today ? '#/pielegnacja' : inPlan(d) ? `#/pielegnacja?d=${d}` : null), P = byPora(inPlan(date) ? stepsFor(model, date) : []), own = date === today, now = own ? poraNow() : null, regions = new Map();
    if (!inPlan(date)) { page({ num: '–', id: [dateText(date)], title: 'Poza planem', sub: date > PLAN_END ? `Plan zakończył się ${longDate(PLAN_END)}.` : `Plan zaczyna się ${longDate(PLAN_START)}.`, actions: link('Dziś', '#/pielegnacja', { cls: 'is-main' }) }, ''); return; }
    const on = s => isDone(done, date, s.id), pr = l => progress(l, done, date), open = p => req(p.steps).find(s => !on(s)), next = () => { const p = P.find(open); return p && { p, s: open(p) }; };
    const save = async (l, v) => { if (v) sfx('check'); markToggled(...l.map(s => `care|${s.id}`)); const ev = l.map(s => ['care.done', { date, step: s.id, done: v }]);
      try { if (ev.length === 1) await store.record('care.done', ev[0][1]); else await store.recordMany(ev); } catch (e) { ctx.flash(e.message || String(e), 'err'); return; } derive(); top.refresh(); const n = next()?.p.id; for (const [k, r] of regions) if (l.some(s => s.pora === k) || (r.was === k) !== (n === k)) r.box.refresh(); };
    const wait = s => s.wait > 0 && timerChip(`care|${date}|${s.id}`, s.wait, `Odczekaj po: ${s.text}`, ctx.flash, { startLabel: `Odczekaj ${s.wait} min` });
    const top = region(() => { const all = P.flatMap(p => p.steps), x = pr(all), n = next(), i = n ? P.indexOf(n.p) : P.findIndex(p => p.id === now), prod = n?.s.product && model.product[n.s.product];
      const chart = h('div', { class: 'hz-mw is-care' }, P.map(p => { const y = pr(p.steps); return h('a', { href: `#pg-${p.id}`, class: n?.p === p ? 'is-now' : null, 'aria-label': `${p.label}, ${y.done} ${ofSteps(y.total)}`, onclick: e => { e.preventDefault(); document.getElementById(`pg-${p.id}`)?.scrollIntoView({ block: 'start' }); } }, h('span', {}, req(p.steps).map(s => h('i', { class: on(s) ? 'is-on' : null }))), h('b', { 'aria-hidden': 'true' }, p.label)); }));
      return head({ domain: 'care', name: 'Pielęgnacja', main: views('dzien'), num: x.done, unit: ofSteps(x.total), under: P.length ? 30 : 0, light: i < 0 ? .97 : (i + .5) / P.length, chart: P.length ? { el: chart } : null, id: [dateText(date), P.length > 0 && count(P.length, 'pora dnia', 'pory dnia', 'pór dnia')],
        title: n ? n.s.text : x.total ? 'Wszystkie kroki wykonane' : 'Bez kroków tego dnia', sub: n && [h('b', {}, n.p.label), nb([n.s.group && `, ${n.s.group}`, prod && `, ${prod.name}`].filter(Boolean).join(''))], actions: n && [btn('Krok wykonany', () => save([n.s], true), { ic: 'check', cls: 'is-main' }), wait(n.s), roundLink('focus', `Tryb rutyny: ${n.p.label}`, `#/pielegnacja?v=fokus&d=${date}&p=${n.p.id}`)] }); });
    const row = s => { const v = on(s), prod = s.product && model.product[s.product], part = s.days?.length > 0 && s.days.length < 7;
      return checkRow({ open: true }, { key: `care|${s.id}`, on: v, ic: 'sparkles', domain: 'care', aria: `${s.text}: ${v ? 'wykonane' : 'do wykonania'}`, onclick: () => save([s], !v) }, v ? 'is-done' : null, [h('div', {}, h('b', {}, nb(s.text)), prod && h('span', {}, `${prod.name}${prod.status && prod.status !== 'uzywany' ? `, ${NAME[prod.status].toLowerCase()}` : ''}`),
        !/^(codziennie|doraźnie)$/.test(ruleText(s)) && h('span', {}, part && !s.cycle && dots(s, date), rule(s)), s.note && h('span', {}, nb(s.note)), s.warn && h('p', { class: 'hz-warn' }, icon('triangle-alert', { size: 18 }), h('span', {}, nb(s.warn)))), wait(s)]); };
    const group = p => { const r = /** @type {any} */ ({ was: null }); r.box = region(() => { const x = pr(p.steps), l = req(p.steps), opt = p.steps.filter(s => s.asNeeded), full = x.total > 0 && x.done === x.total, first = next()?.p === p; r.was = first ? p.id : null;
      return h('article', { class: `hz-mp is-care${first ? ' is-now' : ''}${full ? ' is-done' : ''}`, id: `pg-${p.id}`, 'data-domain': 'care' }, h('header', {}, icon(p.icon, { size: 26 }), h('h3', {}, p.label), h('p', {}, x.total ? `${x.done} z ${x.total}` : 'tylko doraźnie')),
        p.groups.map(g => { const s = req(g.steps); return s.length > 0 && [g.name && h('h4', {}, nb(g.name)), h('ul', { class: 'hz-doses' }, s.map(row))]; }), opt.length > 0 && [h('h4', {}, 'Doraźnie'), h('ul', { class: 'hz-doses' }, opt.map(row))],
        l.length > 0 && h('div', { class: 'hz-acts' }, l.length > 1 && btn(full ? 'Cofnij całą porę' : 'Odhacz całą porę', () => save(full ? l : l.filter(s => !on(s)), !full), { ic: full ? 'undo-2' : 'list-checks', cls: 'is-quiet' }), !full && roundLink('focus', `Tryb rutyny: ${p.label}`, `#/pielegnacja?v=fokus&d=${date}&p=${p.id}`))); }); regions.set(p.id, r); return r.box.el; };
    const used = model.products.filter(p => (p.status || 'uzywany') === 'uzywany' && productUse(model, p.id).length);
    add(root, frame('care', top.el, 'is-duo is-pieleg', h('section', { class: 'hz-mp-l', 'aria-label': 'Pory dnia' }, dayHead(date, today, null, at), P.map(group)), h('div', { class: 'hz-side2' }, changes(), used.length > 0 && h('section', {}, h('h2', {}, 'Produkty w użyciu'), h('ul', { class: 'hz-lk' }, used.map(p => h('li', {}, h('b', {}, nb(p.name)), h('small', {}, uses(p)))))))));
  }
  function uses(p) { return nb(productUse(model, p.id).map(u => `${u.pora.toLowerCase()}, ${u.rule.replace(/ · /g, ', ')}`).filter((x, i, a) => a.indexOf(x) === i).join('; ')); }
  function changes() { const l = upcomingChanges(model, today); return l.length > 0 && h('section', {}, h('h2', {}, 'Zmiany w planie, 14 dni'), h('ul', { class: 'hz-lk' }, l.map(x => h('li', {}, h('b', {}, nb(x.step.text)), h('strong', {}, dateText(x.date)), h('small', {}, x.kind === 'start' ? `od tego dnia: ${ruleText({ ...x.step, from: null, until: null })}` : 'krok już nie obowiązuje'))))); }

  // Tydzień: krok w wierszu, dzień w kolumnie; świeci wykonany, obrys — do wykonania, kreska — niewykonany
  function week() {
    const mon = addDays(date, 1 - weekday(date)), G = weekGrid(model, done, mon), W = G.map(d => new Set(inPlan(d.date) ? stepsFor(model, d.date).map(s => s.id) : [])), rows = byPora(req(model.steps).filter(s => W.some(x => x.has(s.id)))), sum = k => G.reduce((a, d, i) => a + (W[i].size ? d[k] : 0), 0), t = G.findIndex(d => d.date === today);
    const st = (s, d, i) => (!W[i].has(s.id) ? ['', 'nie w planie'] : isDone(done, d.date, s.id) ? ['is-on', 'wykonany'] : d.date < today ? ['is-miss', 'niewykonany'] : ['is-due', 'do wykonania']), at = d => `#/pielegnacja?v=tydzien&d=${d}`;
    const chart = h('div', { class: 'hz-mw is-week' }, G.map((d, i) => h('a', { href: d.date === today ? '#/pielegnacja' : `#/pielegnacja?d=${d.date}`, class: i === t ? 'is-now' : null, 'aria-label': `${DAY_SHORT[i]} ${shortDate(d.date)}: ${inPlan(d.date) ? `${d.done} ${ofSteps(d.total)}` : 'poza planem'}` }, h('span', {}, Array.from({ length: d.total }, (_, j) => h('i', { class: j < d.done ? 'is-on' : null }))), h('b', { 'aria-hidden': 'true' }, dayShort(d.date)))));
    page({ num: sum('done'), unit: ofSteps(sum('total')), under: 30, light: t < 0 ? .5 : (t + .5) / 7, chart: { el: chart }, id: [spanDate(mon, addDays(mon, 6))] }, 'is-tydzien', h('section', {}, h('div', { class: 'hz-dh' }, h('h2', {}, 'Tydzień ', h('span', {}, `${shortDate(mon)}–${shortDate(addDays(mon, 6))}`)), h('nav', { class: 'hz-step-n', 'aria-label': 'Zmiana tygodnia' }, t < 0 && link('Dziś', '#/pielegnacja?v=tydzien', { cls: 'is-quiet' }), mon > PLAN_START && roundLink('chevron-left', 'Poprzedni tydzień', at(addDays(mon, -7))), addDays(mon, 7) <= PLAN_END && roundLink('chevron-right', 'Następny tydzień', at(addDays(mon, 7))))),
      !rows.length ? h('p', { class: 'hz-mute' }, 'Brak kroków w tym tygodniu.') : [h('div', { class: 'hz-cg-h', 'aria-hidden': 'true' }, h('span', {}), G.map((d, i) => h('span', { class: i === t ? 'is-now' : null }, dayShort(d.date), h('b', {}, String(Number(d.date.slice(8))))))),
        rows.map(p => h('section', { class: 'hz-cg', 'data-domain': 'care' }, h('h3', {}, p.label), h('ul', {}, p.steps.map(s => h('li', {}, h('span', {}, nb(s.text)), h('span', { class: 'hz-cg-c', role: 'img', 'aria-label': `${s.text}: ${G.map((d, i) => `${DAY_SHORT[i]} ${st(s, d, i)[1]}`).join(', ')}` }, G.map((d, i) => h('i', { class: st(s, d, i)[0] || null })))))))),
        h('p', { class: 'hz-rg-l hz-cg-l', 'data-domain': 'care' }, h('span', {}, h('i', { class: 'is-on' }), 'wykonany'), h('span', {}, h('i', { class: 'is-due' }), 'do wykonania'), h('span', {}, h('i', { class: 'is-miss' }), 'niewykonany'))]));
  }

  // Produkty: w których krokach i ile razy użyte (z odhaczeń); „na ile wystarczy” wymagałoby nowego typu danych
  function products() {
    const f = params.get('s') || '', L = model.products.filter(p => !f || (p.status || 'uzywany') === f), used = model.products.filter(p => (p.status || 'uzywany') === 'uzywany').length;
    const item = p => { const s = p.status || 'uzywany', u = usage(model, done, p.id), k = productUse(model, p.id); return h('li', { id: `pg-p-${p.id}` }, h('div', {}, h('h3', {}, nb(p.name)), h('p', { class: 'hz-cp-s' }, h('b', { class: `is-${s}` }, NAME[s] || s), p.opened && h('span', {}, `otwarty ${longDate(p.opened)}`), h('span', {}, u.n ? `użyty ${u.n}\u00a0×, ostatnio ${dateText(u.last)}` : 'jeszcze bez odhaczeń')), p.note && h('p', {}, nb(p.note)),
      k.length ? h('ul', {}, k.map(x => h('li', {}, h('b', {}, `${x.pora}: `), nb(`${x.step.text}, ${x.rule.replace(/ · /g, ', ')}`)))) : h('p', { class: 'hz-mute' }, 'Nieprzypisany do żadnego kroku.')), roundBtn('pencil', `Edytuj produkt: ${p.name}`, () => edit.productDialog(p))); };
    page({ num: used, unit: `${plural(used, 'produkt', 'produkty', 'produktów')} w użyciu`, id: STATUS.slice(1).map(([k, t]) => `${t.toLowerCase()}: ${model.products.filter(p => p.status === k).length}`), light: .86 }, 'is-produkty', h('div', { class: 'hz-cp-t' }, choose('Status', [['', 'Wszystkie'], .../** @type {[string, string][]} */ (STATUS)], f, v => { location.hash = `#/pielegnacja?v=produkty${v ? `&s=${v}` : ''}`; }), btn('Dodaj produkt', () => edit.productDialog(), { ic: 'plus' })),
      AREAS.map(([a, t]) => { const l = L.filter(p => (p.area || 'detale') === a); return l.length > 0 && h('section', { class: 'hz-cp' }, h('h2', {}, t), h('ul', {}, l.map(item))); }), !L.length && h('p', { class: 'hz-mute' }, 'Brak produktów o tym statusie.'));
  }

  function plan() {
    const n = model.steps.length, st = s => h('li', {}, h('div', {}, h('h3', {}, nb(s.text)), h('p', {}, nb([s.product && model.product[s.product]?.name, ruleText(s).replace(/ · /g, ', '), s.wait > 0 && `odczekaj ${s.wait} min`].filter(Boolean).join(', '))), s.slot && h('p', {}, nb(`Plan dnia: ${slotLabel(s.slot).replace(' · ', ' ')}`)), s.warn && h('p', { class: 'hz-warn' }, icon('triangle-alert', { size: 18 }), h('span', {}, nb(s.warn)))), roundBtn('pencil', `Edytuj krok: ${s.text}`, () => edit.stepDialog(s)));
    page({ num: n, unit: `${plural(n, 'krok', 'kroki', 'kroków')} w planie`, id: [count(model.products.length, 'produkt', 'produkty', 'produktów')], light: .86, under: 0, title: model.empty ? 'Dodaj pierwszy krok' : null, actions: btn('Dodaj krok', () => edit.stepDialog(), { ic: 'plus', cls: 'is-main' }) }, 'is-duo is-planp',
      h('div', { class: 'hz-mp-l' }, byPora(model.steps).map(p => h('section', { class: 'hz-cp' }, h('h2', {}, p.label, ' ', h('span', {}, steps(p.steps.length))), p.groups.map(g => [g.name && h('h4', {}, nb(g.name)), h('ul', {}, g.steps.map(st))])))),
      h('div', { class: 'hz-side2' }, h('section', {}, h('h2', {}, 'Plik i produkty'), h('p', { class: 'hz-mute' }, 'Plan jest tylko w Twoich danych: na urządzeniu, w pliku synchronizacji i w zaszyfrowanej chmurze.'), h('div', { class: 'hz-acts' }, btn('Dodaj produkt', () => edit.productDialog(), { ic: 'plus', cls: 'is-quiet' }), !model.empty && btn('Eksport planu (.json)', edit.exportPlan, { ic: 'download', cls: 'is-quiet' }), io)), changes(), periods()));
  }
  // Okresy kroków: odcinek od daty „od” do „do”, linia — dziś
  function periods() {
    const l = model.steps.filter(s => s.from || s.until); if (!l.length) return null; const a = addDays([today, ...l.map(s => s.from).filter(Boolean)].sort()[0], -7), z = addDays([addDays(today, 14), ...l.map(s => s.until).filter(Boolean)].sort().at(-1), 7), pos = d => `${(diffDays(a, d) / Math.max(1, diffDays(a, z)) * 100).toFixed(2)}%`;
    return h('section', { class: 'hz-okr', 'data-domain': 'care' }, h('h2', {}, 'Okresy kroków'), h('ul', {}, l.map(s => h('li', {}, h('b', {}, nb(s.text)), h('small', {}, [s.from && `od ${shortDate(s.from)}`, s.until && `do ${shortDate(s.until)}`].filter(Boolean).join(' ')), h('span', { 'aria-hidden': 'true' }, h('i', { style: { left: pos(s.from || a), right: `calc(100% - ${pos(s.until || z)})` } }), h('u', { style: { left: pos(today) } }))))), h('p', { class: 'hz-mute' }, `${shortDate(a)}–${shortDate(z)}. Pionowa linia to dziś, odcinek do krawędzi to krok bez daty początku albo końca.`));
  }
}
// Dni tygodnia kroku: siedem kropek, wypełnione — krok w tym dniu
const dots = (s, date) => h('span', { class: 'hz-7', 'aria-hidden': 'true' }, DAY_SHORT.map((_, i) => h('i', { class: `${s.days.includes(i + 1) ? 'is-on' : ''}${i + 1 === weekday(date) ? ' is-now' : ''}`.trim() || null })));
