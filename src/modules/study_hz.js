// D-128 („Horyzont”, etap 3): Nauka — MPW, CFA i praca dyplomowa. Nagłówek z panoramą wszystkich bloków do egzaminu, niżej dzień, zaległe, harmonogram, kalendarz, błędy i plan.
// Ten sam adres, dane i zapisy co w stylu „Poprzedni” (study.js); wzór: docs/HORYZONT.md §8.
import { h, add, fmt, pct, plural } from '../ui/dom.js';
import { region } from '../ui/patch.js';
import { sheet } from '../ui/components.js';
import { btn, link, more, roundLink, row, tile } from '../ui/hz.js';
import { head, tabs, watchScene } from '../ui/hz-head.js';
import { legend, panorama, probe } from '../ui/hz-chart.js';
import { addDays, dayName, diffDays, longDate, shortDate } from '../core/dates.js';
import { hhmmNow, minLabel, toMin } from '../core/calc/now.js';
import { realization } from '../core/calc/realization.js';
import { groupByDay, markDay, planDate } from './study_data.js';
import { sizeOf, timer } from './dzis_hz_kit.js';
import { details, modeText, reading } from './dzis_hz_read.js';
import { blockPanel } from './dzis_hz_panel.js';
import { blocksText, dateText, loadText, minutesOf, mute, nearest, ofBlocks, studyModel } from './study_hz_kit.js';
import { calendar, schedule } from './study_hz_plan.js';
import { errorLog, planView } from './study_hz_stats.js';
import { thesisView } from './study_hz_thesis.js';

const cap = t => t && t[0].toUpperCase() + t.slice(1);
export const planTabs = cur => tabs('Plan nauki', [['mpw', 'MPW', '#/mpw'], ['cfa', 'CFA', '#/cfa'], ['thesis', 'Praca dyplomowa', '#/mpw?v=praca']], cur, 'is-big');

export function renderStudyHz(root, ctx, P) {
  root.classList.add('is-hz');
  if (ctx.params.get('v') === 'praca') return thesisView(root, ctx, planTabs('thesis'));
  const s = studyModel(root, ctx, P), v = ctx.params.get('v') || 'dzien', view = VIEWS[v] ? v : 'dzien';
  const views = () => tabs('Widok', [['dzien', 'Dzień', s.url()], ['zalegle', 'Zaległe', s.url({ v: 'zalegle' }), s.late], ['harmonogram', 'Harmonogram', s.url({ v: 'harmonogram' })], ['kalendarz', 'Kalendarz', s.url({ v: 'kalendarz' })],
    ['log', 'Błędy', s.url({ v: 'log' }), (ctx.store?.state?.[P.fields.errors] || []).length], ['plan', 'Plan', s.url({ v: 'plan' })]], view);
  const top = region(() => header(s, view, s.wide ? null : views())), scene = h('div', { class: 'hz-scene is-mod', 'data-domain': P.id }, top.el), body = h('div', { class: `hz-view is-${view}` });
  s.on(() => top.refresh());
  add(root, scene); watchScene(scene);
  if (s.wide) { const nav = region(() => h('div', { class: 'hz-vt' }, views())); s.on(() => nav.refresh()); add(root, nav.el); }
  // U6: zadania bloków nie wczytały się (np. brak połączenia przy pierwszym otwarciu wariantu web) — reszta planu działa
  if (P.tasks && !P.tasksReady()) body.append(h('p', { class: 'banner warn cf-task-na' }, 'Zadania bloków są chwilowo niedostępne. Połącz się z internetem i otwórz moduł ponownie. Harmonogram i odhaczanie działają.'));
  add(root, body); VIEWS[view](body, s);
  // Zegar widoku: nowy blok albo koniec bloku zmienia nagłówek i „Teraz”; w obrębie bloku — tylko minuty
  const at = () => nearest(s)?.nr, start = m => s.D.bloki.some(b => b.data === s.today && (toMin(b.godz.slice(0, 5)) === m || toMin(b.godz.slice(6, 11)) === m));
  let was = at(); ctx.tick?.(() => { const hhmm = hhmmNow(), m = toMin(hhmm); if (m === s.c.now) return; s.c.now = s.c.t = m; s.c.hhmm = hhmm; if (at() !== was || start(m)) { was = at(); ctx.soft(); return; } s.c.ticks.forEach(f => f(m)); });
}

// ---- Nagłówek: dni do egzaminu, panorama planu, na telefonie bieżący blok, fakty
function header(s, view, views) {
  const { P, D, c, today, ctx } = s, E = P.exam, end = E || D.stat.end, toE = diffDays(today, end), toS = diffDays(today, D.stat.start), after = toE < 0, all = D.bloki.length, k = s.done.size, days = x => plural(x, 'dzień', 'dni', 'dni');
  const [num, unit, id] = toS > 0 ? [toS, days(toS), ['Start planu', `${dateText(D.stat.start)}.${D.stat.start.slice(0, 4)}`, blocksText(all)]] : after ? [k, plural(k, 'blok', 'bloki', 'bloków'), ['Po egzaminie', `${dateText(end)}.${end.slice(0, 4)}`]]
    : [toE, days(toE), [toE ? (E ? `Egzamin ${P.name}` : 'Koniec planu') : `Egzamin ${P.name} dziś`, `${dateText(end)}.${end.slice(0, 4)}${P.examTime ? `, ${P.examTime}` : ''}`, P.examNote]];
  const d = ctx.params.get('d'), b = !s.wide && view === 'dzien' && (!d || d === today) && toE >= 0 ? nearest(s) : null, own = b?.data === today, live = own && b.godz.slice(0, 5) <= c.hhmm;
  const when = !b ? null : live ? `Teraz, do ${b.godz.slice(6, 11)}` : own ? `Dziś, ${b.godz.slice(0, 5)}` : `${dateText(b.data)}, ${b.godz.slice(0, 5)}`, ch = chart(s), lateL = s.pace.overdue;
  const real = realization(D.bloki, s.isDone, today), left = all - k;
  const facts = [['Bloki', `${k} z ${all}`], ['Godziny', `${fmt(minutesOf(D.bloki.filter(s.isDone)) / 60, 1)} z ${fmt(D.stat.godziny, 1)} h`], ['Zaległe', String(s.late), s.late ? `${fmt(minutesOf(lateL) / 60, 1)} h` : 'na bieżąco'],
    real.planned ? ['Realizacja, 14 dni', pct(real.pct), ofBlocks(real.done, real.planned)] : left > 0 && !after && toS <= 0 && ['Do końca planu', fmt(s.tm.need, 1), 'bloku dziennie']];
  return head({ domain: P.id, name: `Nauka ${P.name}`, main: planTabs(P.id), views, num, unit, id, chart: ch, light: ch.light, facts, short: view !== 'dzien',
    title: b?.temat, sub: b && [h('b', {}, when), `, blok ${b.blok}, ${[modeText(b), sizeOf(b)].filter(Boolean).join(', ')}`], body: b && reading(c, b, true),
    actions: b && (own ? [btn('Blok wykonany', () => c.toggleBlock(b), { ic: 'check', cls: 'is-main', disabled: c.st ? null : true }), roundLink('focus', 'Tryb skupienia', focusUrl(P, b))] : link(`Zobacz ${dateText(b.data)}`, s.dayUrl(b.data), { ic: 'arrow-right', cls: 'is-main' })),
    extra: b && more('hz-now-det', 'Zadania, wskazówka, kryterium', false, own && blockTimer(c, P, b), details(b)) });
}
const focusUrl = (P, b) => `#/${P.id}?v=fokus&d=${b.data}&b=${b.id}`;
const blockTimer = (c, P, b) => h('p', { class: 'hz-tm' }, timer(c, `study|${P.id}|${b.nr}`, 53, `Blok ${b.blok}: ${b.temat}`));

// Panorama całego planu: każdy dzień od pierwszego bloku do egzaminu to kolumna, każdy blok to komórka; dziś — biała kreska
function chart(s) {
  const { P, D, today } = s, first = D.stat.start, last = P.exam || D.stat.end, len = diffDays(first, last) + 1, L = Array.from({ length: len }, (_, i) => addDays(first, i)), at = diffDays(first, today), now = at >= 0 && at < len ? at : null, mock = new Set(D.mockCFA);
  const pic = panorama(L.map(d => ({ cells: (P.byDay[d] || []).map(b => (s.isDone(b) ? 'on' : d < today ? 'late' : 'plan')), top: mock.has(d), full: d === P.exam })), { now, cell: s.wide ? 13 : 10 });
  const p = probe(pic.svg, { label: `Bloki ${P.name} do egzaminu, dzień po dniu`, n: len, start: Math.max(0, Math.min(len - 1, at)), cls: 'is-pn', onMove: pic.move, onPick: i => { location.hash = s.dayUrl(L[i]); },
    read: i => { const d = L[i], l = P.byDay[d] || []; return [d === today ? `Dziś, ${shortDate(d)}` : dateText(d), d === P.exam ? `egzamin ${P.name}` : l.length ? `${blocksText(l.length)}, wykonane ${s.count(l)}` : 'bez bloków', mock.has(d) && P.mock.short(d)]; } });
  return { ...p, out: h('div', { class: 'hz-pb-o' }, p.out, legend([['is-on', 'wykonane'], ['', 'zaplanowane'], ['is-late', 'zaległe'], ['is-top', 'arkusz']])) };
}

// ---- Dzień: wiersze bloków na wstędze nieba, na szerokim ekranie obok pełny opis wybranego bloku
function day(box, s) {
  const { P, D, c, ctx, today } = s, date = planDate(P, ctx.params, today), l = (P.byDay[date] || []).slice().sort((a, b) => (a.godz < b.godz ? -1 : 1)), live = date === today;
  const cur = () => (live ? l.find(b => !s.isDone(b) && b.godz.slice(6, 11) > c.hhmm) : null), pick = l.find(b => b.id === ctx.params.get('b')), sel = () => pick || cur() || l.find(b => !s.isDone(b)) || l[0], shown = s.wide && l.length ? sel() : null;
  const nextDay = Object.keys(P.byDay).filter(d => d > date).sort()[0], R = P.recall, recall = !!R && R.days().includes(date), isNow = b => live && b.godz.slice(0, 5) <= c.hhmm && b.godz.slice(6, 11) > c.hhmm;
  const all = value => () => { const ev = markDay(P, l, s.done, value); if (ev.length) c.save(ev, value ? 'Cały dzień oznaczony jako wykonany' : 'Odhaczenia dnia wyczyszczone', ev.map(([t, x]) => [t, { ...x, done: !value }])); };
  const sum = region(() => mute(l.length ? `${ofBlocks(s.count(l), l.length)}, ${loadText(l)}` : date > D.stat.start && date < D.stat.end ? 'Dzień bez bloków w tym planie.' : 'Poza planem.', D.mockCFA.includes(date) && `. ${cap(P.mock.day(date))}.`));
  const acts = region(() => { const k = s.count(l); return l.length > 0 && h('div', { class: 'hz-acts' }, k < l.length && btn('Oznacz cały dzień', all(true), { ic: 'check', cls: 'is-small', disabled: c.st ? null : true }), k > 0 && btn('Wyczyść dzień', all(false), { cls: 'is-small' })); });
  const panel = shown && region(() => h('aside', { class: 'hz-scn is-panel', 'data-domain': P.id, 'aria-label': 'Wybrany blok' }, blockPanel(c, shown, { focus: focusUrl(P, shown), timer: live && !s.isDone(shown) ? blockTimer(c, P, shown) : null })));
  s.on(() => { sum.refresh(); acts.refresh(); panel?.refresh(); });
  add(box, h('section', { class: 'hz-list', 'aria-labelledby': 'hz-day-h' },
    h('div', { class: 'hz-dh' }, h('h2', { id: 'hz-day-h' }, live ? 'Dziś' : cap(dayName(date)), ' ', h('span', {}, longDate(date).replace(/ \d{4}$/, ''))), h('nav', { class: 'hz-step-n', 'aria-label': 'Zmiana dnia' }, !live && today >= D.stat.start && today <= D.stat.end && link('Dziś', s.url(), { cls: 'is-small' }),
      date > D.stat.start && roundLink('chevron-left', 'Poprzedni dzień', s.dayUrl(addDays(date, -1))), date < D.stat.end && roundLink('chevron-right', 'Następny dzień', s.dayUrl(addDays(date, 1))))),
    sum.el, l.length > 0 && h('div', { class: 'hz-rows' }, l.map(b => s.row(b, { now: isNow(b), pick: s.wide ? () => { location.hash = s.dayUrl(date, { b: b.id }); } : null, picked: b === shown }))),
    recall && recallRow(s, date), acts.el,
    nextDay && h('section', { class: 'hz-nd' }, h('h3', {}, `Następny dzień z blokami: ${dateText(nextDay)}`), mute(P.byDay[nextDay].map(b => `${b.blok}: ${b.temat}`).join(', ')), link('Otwórz', s.dayUrl(nextDay), { ic: 'arrow-right', cls: 'is-small' }))), panel?.el);
}
// Recall 22:00 (I11): tylko w planach z sesjami recall; zapis jako ustawienie, jak w stylu „Poprzedni”
function recallRow(s, date) {
  const R = s.P.recall, r = region(() => { const on = R.done(s.settings, date), ev = v => ['setting', { key: R.key(date), value: v }];
    return h('div', { class: 'hz-rows' }, row({ key: `recall|${date}`, domain: s.P.id, cls: on ? 'is-done' : '', time: '22:00', sub: '22:53', title: 'Active Recall', value: minLabel(53), tile: tile({ key: `recall|${date}`, on, letter: 'R', domain: s.P.id, disabled: !s.c.st, aria: `Recall 22:00 ${on ? 'wykonany' : 'do wykonania'}`, onclick: () => s.c.save([ev(!on)], on ? 'Odhaczenie cofnięte' : 'Recall wykonany', [ev(on)]) }) })); });
  s.on(() => r.refresh()); return r.el;
}

// ---- Zaległe: od najstarszych, od razu do odhaczenia; „Plan nadrabiania” — to samo w oknie z podziałem na dni
const byDays = (s, l, cls) => groupByDay(l).map(([d, x]) => h('section', { class: cls }, h('h3', {}, h('a', { href: s.dayUrl(d) }, dateText(d)), h('span', {}, blocksText(x.length))), s.rows(x)));
function overdue(box, s) {
  const { tm } = s, own = tm.ok && !tm.finished, open = () => { const l = s.pace.overdue;
    const w = sheet(`Plan nadrabiania: ${blocksText(l.length)}`, h('div', { class: 'hz-sheet' }, mute(`Od najstarszych. Przy obecnym planie ${own ? `i tempie (${fmt(tm.rate, 1)} bloku dziennie) ` : ''}każdy odhaczony blok zmniejsza zaległość.`), byDays(s, l, 'hz-gd'))); w.el.dataset.plan = s.P.id; };
  const list = region(() => { const l = s.pace.overdue; return h('section', { class: 'hz-list', 'aria-labelledby': 'hz-late-h' }, h('h2', { id: 'hz-late-h' }, l.length ? `Do nadrobienia: ${blocksText(l.length)}` : 'Nic zaległego'),
    l.length ? [mute(`${loadText(l)}. Od najstarszych.${own ? ` Twoje tempo z ostatnich ${tm.span} dni to ${fmt(tm.rate, 1)} bloku dziennie, plan wymaga ${fmt(tm.need, 1)}.` : ''}`), h('div', { class: 'hz-acts' }, btn('Plan nadrabiania', open, { ic: 'list-todo', cls: 'is-small' })), byDays(s, l, 'hz-gd')]
      : mute('Wszystkie bloki do wczoraj są wykonane. Tu pojawią się te, których nie odhaczysz w swoim dniu.')); });
  s.on(() => list.refresh()); add(box, list.el);
}

const VIEWS = { dzien: day, zalegle: overdue, harmonogram: schedule, kalendarz: calendar, log: errorLog, plan: planView };
