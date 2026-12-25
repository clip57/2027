// D-129 („Horyzont”, etap 3): Trening — tydzień na horyzoncie, następna seria, ćwiczenia, czas, mięśnie, zasady i dziennik sesji.
// Ten sam adres, plan i dziennik co w stylu „Poprzedni” (trening.js); wzór: docs/HORYZONT.md §9.
import { add, fmt, h, numberOf } from '../ui/dom.js';
import { region } from '../ui/patch.js';
import { rich } from '../ui/text.js';
import { bodyMap, MUSCLE_PL } from '../ui/bodymap.js';
import { icon } from '../ui/icons.js';
import { sleepHint } from './poranek.js';
import { btn, link, more, nb, roundBtn, roundLink } from '../ui/hz.js';
import { head, tabs, watchScene } from '../ui/hz-head.js';
import { dials, setsGauge } from '../ui/gauges.js';
import { restNow } from '../ui/live.js';
import { sessions } from '../core/calc/training.js';
import { dayPoints } from '../core/calc/day-points.js';
import { addDays, dayName, dayShort, shortDate, weekday } from '../core/dates.js';
import { PLAN_END, PLAN_START } from '../core/resolver.js';
import { previousSession, restDayText, sessionClock, sessionPlan, spec, T } from './trening_data.js';
import { restBar, sessionMuscles } from './trening_parts.js';
import { sheetBody } from './trening_sheets.js';
import { sessionLog } from './trening_log.js';
import { exerciseList } from './trening_hz_ex.js';
import { historyView, statsView } from './trening_hz_stats.js';
import { count, dateText, list, mute, planText, setsOn, setsText, setsWord, trainModel } from './trening_hz_kit.js';

const SHORT = { 'Rower + ABS': 'Rower, ABS', 'Bez treningu, 2 × sauna': 'Sauna ×2', 'Bez treningu': 'Wolne', 'Poza planem': '' };
const SAUNA = T.sheetsData?.find(x => x.id === 'sauna'), rule = k => SAUNA?.summary?.find(x => x.label === k);
const shortNight = (store, date) => { const t = sleepHint(store?.state?.settings, date); return t && h('p', { class: 'mat-hint', role: 'note' }, icon('info', { size: 18 }), h('span', {}, nb(t))); };   // D-134
const mondayOf = d => addDays(d, 1 - weekday(d));

export function renderTreningHz(root, ctx, view) {
  root.classList.add('is-hz');
  const nav = tabs('Widok', [['sesja', 'Trening', '#/trening'], ['stat', 'Statystyki', '#/trening?v=stat'], ['historia', 'Historia', '#/trening?v=historia']], view, 'is-big');
  if (view === 'stat') return statsView(root, ctx, nav);
  if (view === 'historia') return historyView(root, ctx, nav);
  const s = trainModel(root, ctx), top = region(() => header(s, nav)), scene = h('div', { class: 'hz-scene is-mod', 'data-domain': 'train' }, top.el), body = h('div', { class: 'hz-view is-trening' });
  s.on((id, mode) => { if (mode === 'point') top.refresh(); });
  add(root, scene, body); watchScene(scene); session(body, s);
}

// ---- Tydzień: kolumna to dzień, rząd to ćwiczenie, komórka to seria; rower, basen i sauna jako pole z minutami
function week(s) {
  const mon = mondayOf(s.date), det = s.store?.state?.trainDetails || {}, wrote = (d, k) => Object.keys(det[d]?.[k] || {}).length > 0;
  return h('nav', { class: 'hz-wt', 'aria-label': 'Dni tygodnia' }, Array.from({ length: 7 }, (_, i) => {
    const d = addDays(mon, i), { r, plan } = sessionPlan(d), l = plan.filter(x => x.n > 0).map(x => setsOn(s.log, d, x.e, x.n)), n = l.flat().length, k = l.flat().filter(x => x.done).length, past = d < s.today;
    const extra = r.outside ? [] : [r.dayType === 'cardio_sauna' && ['55′', 2, wrote(d, 'bike')], r.dayType === 'swim' && ['55′', 3, wrote(d, 'swim')], ...Array.from({ length: r.sauna || 0 }, () => ['20′', 1, wrote(d, 'sauna')])].filter(Boolean);
    return h('a', { class: `hz-wt-d${d === s.today ? ' is-today' : ''}`, href: d === s.today ? '#/trening' : `#/trening?d=${d}`, 'aria-current': d === s.date ? 'date' : null, 'aria-label': `${dayName(d)} ${shortDate(d)}, ${r.sessionLabel}${n ? `, ${k} z ${n} serii` : ''}` },
      h('span', { class: `hz-wt-s${extra.length || l.length ? '' : ' is-0'}`, 'aria-hidden': 'true' }, extra.map(([t, w, on]) => h('em', { class: on ? 'is-on' : null, style: { '--w': String(w) } }, t)), l.slice().reverse().map(x => h('span', {}, x.map(y => h('i', { class: y.done ? 'is-on' : past ? 'is-late' : null }))))),
      h('span', { class: 'hz-wt-p' }, h('b', {}, dayShort(d)), h('span', {}, SHORT[r.sessionName] ?? r.sessionName)));
  }));
}

function header(s, nav) {
  const { r, date, nx, total, done, active } = s, P = dayPoints(r).filter(p => p.kind === 'train'), min = r.dayType === 'swim' ? 55 : (r.sauna || 0) * 20, all = sessions(s.log, s.store?.state?.trainSessions || {}), prev = total > 0 && previousSession(all, r.session, date);
  const [num, unit] = total ? (done === total ? [total, 'serii, komplet'] : done ? [done, `z ${total} serii`] : [total, setsWord(total).replace(/^\d+ /, '')]) : min && !r.outside ? [min, 'min'] : [0, 'serii'];
  const o = nx && next(s), sum = s.sum, temp = rule('Temperatura'), end = rule('Koniec');
  return head({ domain: 'train', name: `Trening: ${r.sessionLabel}`, main: nav, num, unit, id: [r.sessionName, list(dateText(date), P[0] && `${P[0].from}–${P[P.length - 1].to}`), r.outside || r.zero ? null : `Faza ${s.phase}`], chart: { el: week(s) }, under: 58, light: (weekday(date) - .5) / 7,
    ...(o || (total && { title: 'Sesja ukończona', sub: nb(list(setsWord(sum.sets), `${fmt(Math.round(sum.volume))} kg objętości`, `${fmt(sum.reps)} powt.`, sum.minutes ? `${sum.minutes} min` : 'czas nie zapisany')) })),
    facts: [total > 0 && ['Ćwiczenia', String(active.length)], prev && ['Poprzednio', prev.volume > 0 ? nb(`${fmt(Math.round(prev.volume))} kg`) : setsWord(prev.sets), list(dateText(prev.date), prev.volume > 0 && setsWord(prev.sets), prev.minutes && `${prev.minutes} min`)],
      r.sauna > 0 && ['Sauna', nb(`${r.sauna > 1 ? `${r.sauna} × ` : ''}20 min`), temp?.value], !total && r.sauna > 0 && end && ['Koniec', nb(end.value), nb(end.note.toLowerCase())]] });
}
// Następna seria: przyrządy, ostatni wynik, objaśnienie gwiazdki z planu
function next(s) {
  const { e, set, of } = s.nx, q = spec(e), last = s.last(e), star = /\*/.test(`${q.reps}${q.rir}`) && /^\*/.test(q.prog || '');
  return { title: e.name, sub: [h('b', {}, `Seria ${set} z ${of}`), `, ${nb(planText(e, of))}`],
    body: [h('div', { class: 'hz-ex-i' }, setsGauge(q.reps, s.sets(e, of), last?.sets, { big: true, now: set }), dials(q)), last && h('p', { class: 'hz-num-o' }, `Ostatnio ${dateText(last.date)} `, h('b', {}, setsText(e, last.sets))), star && h('p', { class: 'hz-num-o' }, nb(q.prog.replace(/^\*/, '* ')))],
    actions: [s.date <= s.today && btn('Seria wykonana', () => s.toggle(e, of, set), { ic: 'check', cls: 'is-main', disabled: s.store ? null : true }), s.date > s.today ? link('Tryb skupienia', `#/trening?v=fokus&d=${s.date}`, { ic: 'focus' }) : roundLink('focus', 'Tryb skupienia', `#/trening?v=fokus&d=${s.date}`),
      roundBtn('chevron-down', `Przejdź do ćwiczenia: ${e.name}`, () => document.getElementById(`ex-${e.id}`)?.scrollIntoView({ block: 'start' }))] };
}

// ---- Treść: po lewej rozgrzewka, ćwiczenia, schłodzenie; po prawej notatka, czas, mięśnie, zasady, dziennik (na telefonie niżej)
function session(body, s) {
  const { r, date, today, ctx, store } = s, mon = mondayOf(date), msg = h('div', { role: 'status', 'aria-live': 'polite' }), wk = n => `#/trening?d=${addDays(date, 7 * n)}`;
  const nav = h('div', { class: 'hz-dh' }, h('h2', {}, s.live ? 'Dziś' : dayName(date)[0].toUpperCase() + dayName(date).slice(1), h('span', {}, ` ${s.live ? r.sessionLabel : `${shortDate(date)}, ${r.sessionLabel}`}`)),
    h('div', { class: 'hz-step-n' }, mon > mondayOf(PLAN_START) && roundLink('chevron-left', 'Poprzedni tydzień', wk(-1)), addDays(mon, 7) <= PLAN_END && roundLink('chevron-right', 'Następny tydzień', wk(1))));
  const phase = (kind, name, open) => { const p = T[`${kind}Data`]?.[r.session]; return p && more(`tr-${kind}`, `${p.title || name}: ${p.minutes} min, ${count(p.items.length, 'krok', 'kroki', 'kroków')}`, open, h('ol', { class: 'hz-stp' }, p.items.map(x => h('li', {}, h('span', {}, h('span', {}, nb(x.name)), x.en && h('small', {}, x.en)), x.dose && h('b', {}, rich(x.dose)))))); };
  const rest = region(() => (restNow()?.date === date ? restBar() : null)); s.on(() => { if ((restNow()?.date === date) !== !!rest.node?.isConnected || rest.node) rest.refresh(); });
  add(body, h('section', { class: 'hz-tr-l', 'aria-label': 'Sesja' }, nav, mon !== mondayOf(today) && h('div', { class: 'hz-acts' }, link('Ten tydzień', '#/trening', { cls: 'is-quiet' })), r.note && mute(r.note), s.plan.length > 0 && shortNight(store, date), msg, phase('warmup', 'Rozgrzewka', s.date === today && s.done === 0),
    s.plan.length ? exerciseList(s) : mute(restDayText(r, date)), phase('cooldown', 'Schłodzenie', false), rest.el),
  h('div', { class: 'hz-tr-r' }, dayNote(r), !r.outside && store && clock(s), s.total > 0 && muscles(sessionMuscles(s.plan)), rules(), sessionLog(store, date, r, ctx, msg)));
}
function dayNote(r) {
  const x = T.dayNotes?.[r.session]; if (!x?.label) return null;
  return h('section', { class: 'hz-nt' }, h('h2', {}, x.label), x.device && mute(x.device), x.note && h('p', {}, rich(x.note)), x.phases && h('ol', { class: 'hz-stp' }, x.phases.map(f => h('li', {}, h('span', {}, h('span', {}, f.name), h('small', {}, nb(f.text))), h('b', {}, nb(`${f.minutes} min`))))));
}
export const muscleFacts = m => h('dl', { class: 'hz-dl' }, [['Główne', m.primary], ['Pomocnicze', m.secondary]].map(([k, l]) => l.length > 0 && h('div', {}, h('dt', {}, k), h('dd', {}, l.map(x => MUSCLE_PL[x] || x).join(', ')))));
const muscles = m => m.primary.length > 0 && h('section', { class: 'hz-ms', 'data-domain': 'train' }, h('h2', {}, 'Mięśnie sesji'), h('div', { class: 'hz-ms-m' }, bodyMap(m, { size: 'md', title: 'Mięśnie w tej sesji' }), muscleFacts(m)));
const rules = () => h('section', { class: 'hz-rul' }, h('h2', {}, 'Zasady'), T.sheetsData.map(x => more(`tr-${x.id}`, x.id === 'sauna' ? 'Sauna: protokół' : `${x.title}: trzy poziomy`, false, ...sheetBody(x))));

// ---- Czas treningu: stoper albo wpis ręczny (±1 min, pole); wpis ręczny kończy też działający stoper
function clock(s) {
  const box = region(() => {
    const c = sessionClock(s.store, s.date, { after: note => { box.refresh(); s.touch(); if (note) s.ctx.flash(note, 'info'); }, fail: s.fail }), m = c.cur.minutes, live = c.running && h('p', { class: 'hz-tm-c' });
    if (live) { const say = () => { const t = Math.max(0, (Date.now() - Date.parse(c.cur.start)) / 1000), z = x => String(Math.floor(x)).padStart(2, '0'); live.textContent = `Stoper ${Math.floor(t / 3600)}:${z(t / 60 % 60)}:${z(t % 60)}, od ${new Date(c.cur.start).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`; }; say(); const id = setInterval(() => (live.isConnected ? say() : clearInterval(id)), 1000); }
    const input = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', value: m ?? '', placeholder: '–', 'aria-label': 'Czas treningu w minutach', onfocus: e => e.target.select(), onchange: e => s.field(e.target, m, x => { if (x == null || x <= 600) c.setMinutes(x); else { e.target.value = m ?? ''; s.ctx.flash('Czas treningu: od 0 do 600 min.', 'err'); } }, true) });
    const move = d => { const v = numberOf(input), x = Number.isFinite(v) && v != null ? v : m; c.setMinutes(Math.min(600, Math.max(0, (x ?? 60 - d) + d))); };
    return h('section', { class: 'hz-tmr' }, h('h2', {}, 'Czas treningu'), live, h('div', { class: 'hz-tmr-r' }, h('label', {}, input, h('span', {}, 'min')), roundBtn('minus', 'Minuta mniej', () => move(-1)), roundBtn('plus', 'Minuta więcej', () => move(1))),
      h('div', { class: 'hz-acts' }, c.running ? btn('Zakończ trening', c.stop, { ic: 'square' }) : btn(m ? 'Uruchom ponownie' : 'Rozpocznij trening', c.start, { ic: 'play', cls: 'is-quiet' })));
  });
  return box.el;
}
