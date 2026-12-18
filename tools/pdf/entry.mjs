// Dokumenty planu (PDF) budowane w przeglądarce z danych aplikacji 2027 — ten sam język wizualny, bez dat kalendarza (wzorzec tygodniowy).
// Komponenty aplikacji: h() (bez innerHTML), ikony Lucide, mapa mięśni. Dane: src/data (tylko odczyt). Plan pielęgnacji — z pliku użytkownika (payload).
import { h, add, fmt, plural } from '../../src/ui/dom.js';
import { icon } from '../../src/ui/icons.js';
import { bodyMap, MUSCLE_PL } from '../../src/ui/bodymap.js';
import { SRC, plan, catalogById } from '../../src/core/data.js';
import { dietSummary, phaseDiff } from '../../src/core/calc/diet.js';
import { suppGlyph } from '../../src/modules/suplementy.js';
import muscles from '../../src/data/muscles.json' with { type: 'json' };
import rekomp from '../../src/data/rekomp.json' with { type: 'json' };
import guide from '../../src/data/guide.json' with { type: 'json' };
import safety from '../../src/data/safety.json' with { type: 'json' };
import { DAYS, DAYS_SHORT, phaseInfo, makeUndate, planPos, diffDays, addDaysISO, qtyLabel, dateHits } from './common.mjs';

const T = SRC.training, W = SRC.week, TPL = SRC.dayTemplate, M = muscles.exercises;
const PH = phaseInfo(SRC.phases);
const undate = makeUndate(PH);
const PHASE_NAME = { 0: 'Faza 0 — wejściowa', 1: 'Faza 1 — adaptacji', 2: 'Faza 2 — docelowa' };
const MEAL_NAMES = { breakfast: 'Śniadanie', lunch: 'Lunch', snack: 'Przekąska', post: 'Posiłek potreningowy', dinner: 'Obiad', supper: 'Kolacja', drinks: 'Napoje' };
const mealName = (id, variant) => (id === 'post' && variant === 'NT' ? 'Posiłek po saunie' : MEAL_NAMES[id]);
const strip = html => String(html || '').replace(/<[^>]+>/g, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');

// ---------- elementy wspólne ----------
const BOXI = { key: 'target', cal: 'calendar', stop: 'triangle-alert', go: 'circle-check', info: 'info', decision: 'pencil', orig: 'history', priv: 'lock-keyhole', safe: 'circle-check', crit: 'triangle-alert' };
const cover = ({ domain, ic, eyebrow, title, lead, chips = [], side, extra }) => h('header', { class: `cover d-${domain}` },
  h('div', { class: 'cover-main' },
    h('p', { class: 'eyebrow' }, icon(ic, { size: 14 }), eyebrow),
    h('h1', {}, title),
    lead && h('p', { class: 'lead' }, lead),
    chips.length > 0 && h('p', { class: 'chips' }, chips.map(c => h('span', { class: 'chip' }, c))),
    extra),
  side && h('div', { class: 'cover-side' }, side));
const sec = (id, num, title, sub, ...kids) => h('section', { class: 'sec', id },
  h('h2', { class: 'sec-h' }, num != null && h('span', { class: 'sec-n' }, String(num)), h('span', {}, title)), sub && h('p', { class: 'sec-sub' }, sub), ...kids);
const tbl = (head, rows, { cls = '', caption, widths } = {}) => h('table', { class: `tbl ${cls}` },
  caption && h('caption', {}, caption),
  widths && h('colgroup', {}, widths.map(w => h('col', { style: { width: w } }))),
  h('thead', {}, h('tr', {}, head.map(c => h('th', {}, c)))),
  h('tbody', {}, rows.map(r => h('tr', { class: r.cls || null }, (r.cells || r).map(c => h('td', {}, c))))));
const box = (kind, label, ...kids) => h('aside', { class: `box box-${kind}` }, label && h('p', { class: 'box-h' }, icon(BOXI[kind] || 'info', { size: 14 }), label), ...kids);
const dots = (days, cls = '') => h('span', { class: `dots ${cls}` }, DAYS_SHORT.map((l, i) => h('span', { class: `dot${days.includes(i + 1) ? ' on' : ''}` }, l)));
const kpi = (label, value, cls = '') => h('span', { class: `kpi ${cls}` }, h('span', { class: 'kpi-l' }, label), h('b', {}, value));
const priv = text => h('span', { class: 'priv' }, icon('lock-keyhole', { size: 12 }), text);
const phaseLegend = () => h('div', { class: 'phases' }, PH.list.map(p => h('div', { class: `ph ph-${p.phase}` },
  h('span', { class: 'ph-n' }, `F${p.phase}`), h('span', { class: 'ph-t' }, PHASE_NAME[p.phase]), h('span', { class: 'ph-s' }, p.span))));

// Szablon godzin dnia z wariantem (jak resolver.baseTemplate, bez dat)
function tplFor(variant) {
  const v = variant && TPL.variants[variant];
  if (!v) return TPL.slots;
  const out = [];
  for (const s of TPL.slots) { if (s.id === v.replaces[0]) out.push(...v.slots); if (!v.replaces.includes(s.id)) out.push(s); }
  return out;
}
const dayOf = wd => W.days[String(wd)];
const mealTimes = slots => Object.fromEntries(slots.flatMap(s => s.items).filter(i => i.kind === 'meal' && i.time).map(i => [i.meal, i.time]));
function dayWindow(wd) {
  const d = dayOf(wd);
  return tplFor(d.variant).filter(s => s.from >= '17:45' && s.from < '20:35' && s.to > s.from).map(s => {
    let title = s.title_src;
    if (s.role === 'activity') {
      title = W.activity[d.dayType]?.[s.key] ?? 'Wolne';
      if (s.key === 'main' && d.session && T.days[d.session] && d.dayType.startsWith('strength')) title = `Trening siłowy: ${d.sessionName}`;
    }
    const meal = s.items.find(i => i.kind === 'meal');
    if (meal) title = `${s.title_src} · ${mealName(meal.meal, d.diet)} ${meal.time}`;
    return { from: s.from, to: s.to, title, dom: s.domain, free: title === 'Wolne', key: s.role === 'activity' ? s.key : null };
  });
}
const sessionLabel = d => (d.sauna === 1 ? `${d.sessionName} + sauna` : d.sessionName);
const spec = e => (e.raw ? { reps: e.raw[2], rir: e.raw[3], rest: e.raw[4], range: e.raw[5], prog: e.raw[6] } : { reps: e.reps, rir: e.rir, rest: e.rest });
const series = (e, p) => e.series[String(p)] || 0;
const sessTotal = (key, p) => (T.days[key] || []).reduce((a, e) => a + series(e, p), 0);

// =====================================================================================================================
// TRENING
// =====================================================================================================================
function musclesOf(list) {
  const pri = new Set(), sec_ = new Set();
  for (const e of list) { const m = M[e.name]; if (!m) continue; m.primary.forEach(x => pri.add(x)); m.secondary.forEach(x => sec_.add(x)); }
  return { primary: [...pri], secondary: [...sec_].filter(x => !pri.has(x)) };
}
const muscleText = m => [m.primary.length && `Główne: ${m.primary.map(x => MUSCLE_PL[x] || x).join(', ')}`, m.secondary.length && `Pomocnicze: ${m.secondary.map(x => MUSCLE_PL[x] || x).join(', ')}`].filter(Boolean);
function phaseListEl(p, ic) {
  if (!p) return null;
  return h('div', { class: 'pl' }, h('p', { class: 'pl-h' }, icon(ic, { size: 15 }), `${p.title} · ${p.minutes} min`),
    h('ol', { class: 'pl-list' }, p.items.map(it => h('li', {}, h('span', { class: 'pl-name' }, it.name, it.en && h('span', { class: 'muted' }, ` · ${it.en}`)), h('span', { class: 'pl-dose' }, it.dose)))));
}
function techBlock(name) {
  const i = T.info[name];
  if (!i) return null;
  const m = M[name];
  return h('div', { class: 'tech' },
    h('div', { class: 'tech-col' },
      i.s && h('p', {}, h('b', {}, 'Ustawienie. '), i.s),
      i.m && h('p', {}, h('b', {}, 'Ruch. '), i.m),
      i.r && h('p', {}, h('b', {}, 'Zakres ruchu. '), i.r),
      (i.p || i.ft) && h('p', { class: 'muted' }, [i.p && `Wzorzec: ${i.p}`, i.ft && `Łańcuch: ${i.ft}`].filter(Boolean).join(' · ')),
      m && h('p', { class: 'muted' }, muscleText(m).join(' · '))),
    h('div', { class: 'tech-col' },
      i.c?.length > 0 && [h('p', { class: 'tech-l' }, 'Kluczowe punkty'), h('ul', { class: 'tick' }, i.c.map(x => h('li', {}, x)))],
      i.e?.length > 0 && [h('p', { class: 'tech-l' }, 'Najczęstsze błędy'), h('ul', { class: 'cross' }, i.e.map(x => h('li', {}, x)))],
      i.vid?.length > 0 && h('p', { class: 'vid' }, icon('play', { size: 12 }), 'Film: ', i.vid.map(([id, who, title], k) => [k ? ' · ' : '', h('a', { href: `https://www.youtube.com/watch?v=${id}` }, title), who ? ` (${who})` : '']))));
}
function exCard(e, idx) {
  const sp = spec(e), info = T.info[e.name] || {}, ser = [0, 1, 2].map(p => series(e, p));
  const from = ser[0] ? null : ser[1] ? 1 : 2;
  return h('article', { class: 'ex' },
    h('div', { class: 'ex-top' },
      h('div', { class: 'ex-main' },
        h('div', { class: 'ex-head' }, h('span', { class: 'ex-n' }, String(idx + 1)),
          h('div', {}, h('h3', {}, e.name, e.tag && h('span', { class: 'tag' }, e.tag), from && h('span', { class: 'tag tag-ph' }, `od Fazy ${from}`)),
            info.en && h('p', { class: 'muted' }, info.en))),
        h('div', { class: 'ex-kpis' },
          kpi('Serie F0 · F1 · F2', ser.map(n => n || '—').join(' · '), 'k-ser'), kpi('Powtórzenia', sp.reps), kpi('RIR', sp.rir), kpi('Przerwa', sp.rest)),
        sp.range && h('p', { class: 'ex-note' }, `Zakres: ${sp.range}${sp.prog ? ` · progresja: ${sp.prog}` : ''}`),
        e.note_html && h('p', { class: 'ex-note' }, strip(e.note_html))),
      M[e.name] && h('div', { class: 'ex-map' }, bodyMap(M[e.name], { size: 'sm' }))),
    techBlock(e.name));
}
const UI_REF = t => String(t).replace('(🦵 u góry)', '(🦵 arkusz „System kolana” na końcu dokumentu)').replace('przycisk ♨️ u góry', 'arkusz „Sauna” ♨️ na końcu dokumentu');
function dayNoteEl(n0) {
  if (!n0) return null;
  const n = { ...n0, note: n0.note && UI_REF(n0.note), text: n0.text && UI_REF(n0.text) };
  return h('div', { class: 'card note' },
    n.label && h('p', { class: 'eyebrow' }, n.label),
    n.title && h('p', { class: 'note-t' }, n.title),
    n.meta && h('p', { class: 'muted' }, n.meta),
    n.note && h('p', {}, n.note), n.text && h('p', {}, n.text),
    n.device && h('p', {}, h('b', {}, 'Sprzęt: '), n.device),
    n.phases && tbl(['Część', 'Czas', 'Jak'], n.phases.map(p => [p.name, `${p.minutes} min`, p.text]), { cls: 'compact' }),
    n.heading && h('p', { class: 'note-t' }, `Potem: ${n.heading}`));
}
function windowEl(wd) {
  return h('ol', { class: 'win' }, dayWindow(wd).map(s => h('li', { class: `${s.free ? 'is-free' : ''} w-${s.dom}` }, h('time', {}, `${s.from}–${s.to}`), h('span', {}, s.title))));
}
function weekStrip() {
  return h('div', { class: 'strip' }, [1, 2, 3, 4, 5, 6, 7].map(wd => {
    const d = dayOf(wd);
    return h('div', { class: `strip-d t-${d.dayType}` }, h('b', {}, DAYS_SHORT[wd - 1]), h('span', { class: 'strip-t' }, d.sessionName),
      h('span', { class: 'strip-s' }, [d.sauna ? `sauna${d.sauna > 1 ? ` ×${d.sauna}` : ''}` : null, `dieta ${d.diet}`].filter(Boolean).join(' · ')));
  }));
}
function kneeSheet(sh) {
  const LV = { green: 'Zielone', yellow: 'Żółte', red: 'Czerwone' };
  return h('div', { class: 'sheet' },
    tbl(['Kryterium', '🟢 Zielone', '🟡 Żółte', '🔴 Czerwone'], sh.criteria.map(c => [c.name, c.green, c.yellow, c.red]), { cls: 'traffic' }),
    h('ul', { class: 'actions' }, sh.actions.map(a => h('li', { class: `lv-${a.level}` }, h('b', {}, `${LV[a.level]}: `), a.text))),
    box('stop', sh.alert.title, h('p', {}, sh.alert.items.join(' · '))),
    sh.tip && h('p', { class: 'muted' }, sh.tip));
}
function saunaSheet(sh) {
  return h('div', { class: 'sheet' },
    h('div', { class: 'tiles' }, sh.summary.map(s => h('div', { class: 'tile' }, h('span', { class: 'tile-l' }, s.label), h('b', {}, s.value), s.note && h('span', { class: 'muted' }, s.note)))),
    h('div', { class: 'cols3' }, sh.phases.map(p => h('div', { class: 'card' }, h('p', { class: 'eyebrow' }, p.name),
      h('ol', { class: 'steps-mini' }, p.steps.map(st => h('li', { class: st.alert ? 'alert' : null }, h('b', {}, st.label), h('span', {}, st.text))))))),
    sh.trainingDays && box('key', sh.trainingDays.label, h('ul', {}, sh.trainingDays.lines.map(l => h('li', {}, l)))),
    sh.thursday && box('cal', sh.thursday.label, h('p', { class: 'chain' }, sh.thursday.steps.map((s, i) => [i ? h('span', { class: 'arr' }, ' → ') : null, s])), sh.thursday.total && h('p', {}, sh.thursday.total)),
    sh.notes && h('ul', { class: 'muted' }, sh.notes.map(n => h('li', {}, n))));
}
function buildTrening(root) {
  const sessDays = [1, 2, 3, 5, 6];
  const keyOf = wd => dayOf(wd).session;
  const totals = p => sessDays.reduce((a, wd) => a + sessTotal(keyOf(wd), p), 0);
  add(root, cover({ domain: 'train', ic: 'dumbbell', eyebrow: 'Trening · wzorzec tygodniowy', title: 'Plan treningu',
    lead: 'Tydzień treningowy z aplikacji: pięć sesji (siła, rower z ABS), basen, sauna 5 razy w tygodniu. Ćwiczenia z liczbą serii w każdej fazie, rozgrzewki, schłodzenia, technika, protokół sauny i system kolana. Bez dat — fazy opisane tygodniami planu.',
    chips: ['5 sesji + basen', 'sauna 5× w tygodniu', `serie tygodniowo: ${totals(0)} → ${totals(1)} → ${totals(2)}`],
    side: h('div', { class: 'cover-kpi' }, h('b', {}, String(totals(2))), h('span', {}, 'serii roboczych w tygodniu w Fazie 2')) }));

  add(root, sec('tydzien', 1, 'Tydzień treningowy', 'Ten sam układ w każdym tygodniu planu. Dzień bez treningu (np. święto) — wolne okno treningowe i dieta nietreningowa.',
    weekStrip(),
    tbl(['Dzień', 'Sesja', 'Trening', 'Sauna', 'Dieta', 'Serie F0/F1/F2'], [1, 2, 3, 4, 5, 6, 7].map(wd => {
      const d = dayOf(wd), k = d.session && T.days[d.session] ? d.session : null, win = dayWindow(wd);
      const wu = win.find(s => s.key === 'warmup'), main = win.find(s => s.key === 'main'), sa = win.find(s => s.key === 'sauna' && !s.free);
      const train = d.dayType.startsWith('rest') ? '—' : main ? `${(wu || main).from}–${main.to}` : '—';
      const sauna = !d.sauna ? '—' : d.sauna > 1 ? `${main ? `${main.from}–${main.to} · ` : ''}2 rundy` : `${sa ? `${sa.from}–${sa.to} · ` : ''}po treningu`;
      return [DAYS[wd - 1], sessionLabel(d), train, sauna, d.diet === 'T' ? 'treningowa (T)' : 'nietreningowa (NT)', k ? [0, 1, 2].map(p => sessTotal(k, p)).join(' / ') : '—'];
    }), { cls: 'week-tbl wk-tr', widths: ['22mm', '38mm', '23mm', '40mm', '33mm', '28mm'] }),
    h('div', { class: 'cols3 wins' }, [[1, 'Dni z siłownią — przykład: poniedziałek'], [4, 'Czwartek — dwie rundy sauny'], [7, 'Niedziela — basen']].map(([wd, label]) =>
      h('div', { class: 'card' }, h('p', { class: 'eyebrow' }, label), windowEl(wd))))));

  const rows = sessDays.map(wd => { const k = keyOf(wd); return [`${DAYS[wd - 1]} · ${sessionLabel(dayOf(wd))}`, String(T.days[k].length), ...[0, 1, 2].map(p => String(sessTotal(k, p)))]; });
  rows.push({ cls: 'sum', cells: ['Razem w tygodniu', String(sessDays.reduce((a, wd) => a + T.days[keyOf(wd)].length, 0)), ...[0, 1, 2].map(p => String(totals(p)))] });
  const mus = {};
  for (const wd of sessDays) for (const e of T.days[keyOf(wd)]) {
    const m = M[e.name]; if (!m) continue;
    for (const p of [0, 1, 2]) { const n = series(e, p); m.primary.forEach(x => { (mus[x] ||= [0, 0, 0])[p] += n; }); m.secondary.forEach(x => { (mus[x] ||= [0, 0, 0])[p] += n / 2; }); }
  }
  add(root, sec('fazy', 2, 'Fazy i objętość', 'Faza 0 zaczyna się dzień po Dniu zero (tydzień 1 to tydzień Dnia zero); kolejne fazy — od poniedziałku. W Fazie 1 wykonujesz pełny zestaw ćwiczeń po 2 serie, w Fazie 2 — liczba serii z kolumny F2.',
    phaseLegend(),
    tbl(['Sesja', 'Ćwiczenia', 'Serie F0', 'Serie F1', 'Serie F2'], rows, { cls: 'num-tbl' }),
    h('p', { class: 'tbl-t' }, 'Serie na grupę mięśni w tygodniu (mięsień główny = 1 seria, pomocniczy = 0,5)'),
    tbl(['Grupa mięśni', 'F0', 'F1', 'F2'], Object.entries(mus).sort((a, b) => b[1][2] - a[1][2]).map(([k, v]) => [MUSCLE_PL[k] || k, ...v.map(x => fmt(x, 1))]), { cls: 'num-tbl compact' })));

  let n = 3;
  for (const wd of [1, 2, 3, 4, 5, 6, 7]) {
    const d = dayOf(wd), key = d.session, list = key && T.days[key] ? T.days[key] : null;
    if (!list) {
      const isThu = wd === 4;
      add(root, h('section', { class: 'sec sess', id: `d${wd}` }, h('h2', { class: 'sec-h' }, h('span', { class: 'sec-n' }, String(n++)), h('span', {}, `${DAYS[wd - 1]} · ${sessionLabel(d)}`)),
        h('div', { class: 'sess-head' }, h('div', {}, h('p', { class: 'eyebrow' }, 'Okno treningowe'), windowEl(wd)),
          h('div', {}, isThu ? dayNoteEl(T.dayNotes?.czw) : [
            h('div', { class: 'card note' }, h('p', { class: 'note-t' }, 'Basen 55 min (5 rozgrzewka + 45 właściwa część + 5 schłodzenie)'),
              h('p', {}, 'Szczegóły z planu rekompozycji (sekcja 15):'))])),
        !isThu && (() => { const s = rekomp.sections.find(x => x.id === 's15'); return s.blocks.map(b => rkBlock(b)); })()));
      continue;
    }
    const m = musclesOf(list), wk = { 1: 'pon', 2: 'wt', 3: 'sr', 5: 'pt', 6: 'sob' }[wd];
    add(root, h('section', { class: 'sec sess', id: `d${wd}` },
      h('h2', { class: 'sec-h' }, h('span', { class: 'sec-n' }, String(n++)), h('span', {}, `${DAYS[wd - 1]} · ${sessionLabel(d)}`)),
      h('div', { class: 'sess-head' },
        h('div', {},
          h('p', { class: 'chips' }, h('span', { class: 'chip' }, `${list.length} ${plural(list.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}`),
            [0, 1, 2].map(p => h('span', { class: 'chip' }, `F${p}: ${sessTotal(key, p)} serii`))),
          dayNoteEl(T.dayNotes?.[wk]),
          h('p', { class: 'eyebrow' }, 'Okno treningowe'), windowEl(wd)),
        h('div', { class: 'sess-map' }, bodyMap(m, { size: 'md', title: 'Mięśnie w tej sesji' }), h('div', { class: 'legend' }, muscleText(m).map(t => h('p', {}, t))))),
      phaseListEl(T.warmupData?.[wk], 'flame'),
      list.map((e, i) => exCard(e, i)),
      phaseListEl(T.cooldownData?.[wk], 'snowflake')));
  }
  const knee = T.sheetsData.find(s => s.id === 'kolano'), sauna = T.sheetsData.find(s => s.id === 'sauna');
  const kSec = sec('kolano', n++, `${knee.icon} ${knee.title}`, 'Światła po każdym ćwiczeniu LOWER — decydują o progresji.', kneeSheet(knee));
  const sSec = sec('sauna', n++, `${sauna.icon} ${sauna.title}`, null, saunaSheet(sauna));
  kSec.classList.add('sess'); sSec.classList.add('sess');
  add(root, kSec, sSec);
}

// =====================================================================================================================
// DIETA
// =====================================================================================================================
const macroBar = t => { const k = [t.p * 4, t.c * 4, t.f * 9], s = k.reduce((a, b) => a + b, 0) || 1; return h('span', { class: 'mbar' }, ['p', 'c', 'f'].map((c, i) => h('span', { class: `mb-${c}`, style: { width: `${(k[i] / s) * 100}%` } }))); };
const macroLine = m => h('span', { class: 'mline' }, h('span', { class: 'k' }, `${fmt(m.kcal, 1)} kcal`), h('span', { class: 'mp' }, `B ${fmt(m.p, 1)}`), h('span', { class: 'mc' }, `W ${fmt(m.c, 1)}`), h('span', { class: 'mf' }, `T ${fmt(m.f, 1)} g`));
function donut(pct) {
  const a = pct.p, b = pct.p + pct.c;
  return h('span', { class: 'donut', style: { background: `conic-gradient(var(--p-col) 0 ${a}%, var(--c-col) ${a}% ${b}%, var(--f-col) ${b}% 100%)` } }, h('span', {}));
}
function planBlock(variant, phase, times) {
  const s = dietSummary(phase, variant);
  const meals = s.meals.slice().sort((a, b) => (times[a.id] || '99') < (times[b.id] || '99') ? -1 : 1);
  return h('section', { class: 'sec plan', id: `p-${variant}${phase}` },
    h('h2', { class: 'sec-h' }, h('span', { class: `sec-n v-${variant}` }, `${variant} · F${phase}`), h('span', {}, `${variant === 'T' ? 'Dzień treningowy' : 'Dzień nietreningowy'} · ${PHASE_NAME[phase]}`)),
    h('div', { class: 'plan-hero' },
      h('div', { class: 'ph-kcal' }, h('b', {}, String(s.total.kcal)), h('span', {}, 'kcal'), donut(s.pct)),
      h('div', { class: 'ph-mac' }, [['p', 'Białko', s.total.p, s.pct.p], ['c', 'Węglowodany', s.total.c, s.pct.c], ['f', 'Tłuszcz', s.total.f, s.pct.f]].map(([k, l, g, pc]) =>
        h('div', { class: `hm m-${k}` }, h('span', { class: 'hm-l' }, l), h('span', { class: 'hm-v' }, `${fmt(g, 1)} g`), h('span', { class: 'hm-bar' }, h('span', { style: { width: `${pc}%` } })), h('span', { class: 'hm-pc' }, `${fmt(pc, 1)} %`)))),
      h('p', { class: 'muted small ph-src' }, s.header)),
    h('div', { class: 'meals' }, meals.map(m => h('article', { class: 'meal', 'data-meal': m.id },
      h('div', { class: 'meal-h' }, h('span', { class: 'meal-n' }, m.name, times[m.id] && h('time', {}, times[m.id])), h('span', { class: 'meal-k' }, `${m.total.kcal} kcal`)),
      h('p', { class: 'meal-m' }, `B ${fmt(m.total.p, 1)} · W ${fmt(m.total.c, 1)} · T ${fmt(m.total.f, 1)} g`), macroBar(m.total),
      h('ul', { class: 'food' }, m.items.map(i => h('li', {}, h('span', { class: 'f-n' }, i.name), h('span', { class: 'f-q' }, qtyLabel(i.label)), macroLine(i))))))));
}
function buildDieta(root) {
  const tBase = mealTimes(tplFor(null)), tThu = mealTimes(tplFor('czwartek')), tSun = mealTimes(tplFor('basen'));
  const kcal = (v, p) => plan(v, p).total.kcal;
  add(root, cover({ domain: 'diet', ic: 'utensils', eyebrow: 'Dieta · wzorzec tygodniowy', title: 'Plan diety',
    lead: 'Jadłospis w dwóch wariantach dnia — treningowym (T) i nietreningowym (NT) — w trzech fazach. Wartości 1:1 z planu w aplikacji: gramatury, kcal i makroskładniki każdej pozycji. Bez dat — fazy opisane tygodniami planu.',
    chips: [`T: ${kcal('T', 0)} → ${kcal('T', 1)} → ${kcal('T', 2)} kcal`, `NT: ${kcal('NT', 0)} → ${kcal('NT', 1)} → ${kcal('NT', 2)} kcal`, '6 dni T + 1 dzień NT w tygodniu'],
    side: h('div', { class: 'cover-kpi' }, h('b', {}, '7'), h('span', {}, 'posiłków dziennie (z napojami)')) }));
  add(root, sec('tydzien', 1, 'Tydzień', 'Wariant diety wynika z dnia tygodnia. Dzień bez treningu poza czwartkiem (np. święto, odwołany trening) — wariant nietreningowy (NT).',
    tbl(['Dzień', 'Trening', 'Wariant', 'kcal F0', 'kcal F1', 'kcal F2'], [1, 2, 3, 4, 5, 6, 7].map(wd => { const d = dayOf(wd); return [DAYS[wd - 1], sessionLabel(d), d.diet === 'T' ? 'treningowy (T)' : 'nietreningowy (NT)', ...[0, 1, 2].map(p => String(kcal(d.diet, p)))]; }), { cls: 'week-tbl' }),
    phaseLegend(),
    h('p', { class: 'tbl-t' }, 'Godziny posiłków (plan dnia)'),
    tbl(['Posiłek', 'Pon–śr, pt, sob', 'Czwartek (NT)', 'Niedziela (basen)'], ['breakfast', 'snack', 'lunch', 'dinner', 'post', 'supper', 'drinks'].map(id =>
      [id === 'post' ? 'Posiłek potreningowy / po saunie (NT)' : MEAL_NAMES[id], tBase[id] || 'w ciągu dnia', tThu[id] || 'w ciągu dnia', tSun[id] || 'w ciągu dnia']), { cls: 'compact' }),
    h('p', { class: 'muted small' }, 'Gdy wieczorem zaczyna się blok nauki o 21:00, kolacja przesuwa się na 20:50–21:00. W dzień bez treningu i sauny posiłek „po treningu” z wariantu NT to białko.')));
  for (const v of ['T', 'NT']) for (const p of [0, 1, 2]) add(root, planBlock(v, p, v === 'T' ? tBase : tThu));
  const diffs = v => {
    const rows = new Map();
    for (const p of [1, 2]) for (const x of phaseDiff(v, 0, p)) { if (!rows.has(x.name)) rows.set(x.name, { f0: x.from, f1: null, f2: null }); rows.get(x.name)[`f${p}`] = x.to; }
    return [...rows.entries()].map(([name, r]) => [name, qtyLabel(r.f0), qtyLabel(r.f1 || r.f0), qtyLabel(r.f2 || r.f0)]);
  };
  const s0 = dietSummary(0, 'T');
  const same = ['T', 'NT'].every(v => [0, 1, 2].every(p => JSON.stringify(dietSummary(p, v).optional) === JSON.stringify(s0.optional) && JSON.stringify(dietSummary(p, v).spices) === JSON.stringify(s0.spices)));
  add(root, sec('zmiany', 2, 'Co zmienia się między fazami', 'Pozycje, których porcja rośnie z fazą — pozostałe bez zmian.',
    h('div', { class: 'cols2' }, ['T', 'NT'].map(v => h('div', {}, h('p', { class: 'tbl-t' }, v === 'T' ? 'Dzień treningowy' : 'Dzień nietreningowy'), tbl(['Pozycja', 'F0', 'F1', 'F2'], diffs(v), { cls: 'compact' }))))));
  add(root, sec('zamienniki', 3, 'Zamienniki (opcjonalnie)', same ? 'Te same we wszystkich wariantach i fazach.' : null,
    h('ul', { class: 'food food-2' }, s0.optional.map(o => h('li', {}, h('span', { class: 'f-n' }, o.name), h('span', { class: 'f-q' }, qtyLabel(o.label)), macroLine(o))))));
  add(root, sec('przyprawy', 4, 'Przyprawy', null, h('p', { class: 'chips' }, s0.spices.map(x => h('span', { class: 'chip' }, x)))));
}

// =====================================================================================================================
// REKOMPOZYCJA
// =====================================================================================================================
// Pakiet prywatny (2027-private, D-035/D-091) — opcjonalny; bez niego fragmenty prywatne oznaczone kłódką (jak w aplikacji)
let PACK = null;
const packSec = id => PACK?.sections?.find(s => s.id === id) || null;
const packFrag = (id, n) => packSec(id)?.blocks?.find(b => b.marker === Number(n))?.text ?? null;
const RK_BOX = { key: 'Najważniejsze', cal: 'Harmonogram', stop: 'Uwaga', go: 'Tak działaj' };
const rich = text => String(undate(text)).split(/(\{private:\d+\})/).filter(Boolean).map(p => {
  const m = p.match(/^\{private:(\d+)\}$/);
  if (!m) return p;
  const t = packFrag('rek-priv', m[1]);
  return t == null ? priv('fragment w pakiecie prywatnym') : h('span', { class: 'priv-in' }, undate(t));
});
// Sekcje prywatne w całości z pakietu (bloki: p / h / list / table — jak privateSection() w module Rekompozycja)
function rkPrivate(id) {
  const sec = packSec(`rek-${id}`);
  if (!sec) return h('p', { class: 'priv-block' }, icon('lock-keyhole', { size: 14 }), 'Ta sekcja jest w pakiecie prywatnym (dane medyczne) — nie była dostępna przy tworzeniu dokumentu.');
  return sec.blocks.map(b => (b.type === 'h' ? h('h3', { class: 'rk-h3' }, undate(b.text)) : b.type === 'list' ? h('ul', { class: 'rk-list' }, b.items.map(i => h('li', {}, undate(i))))
    : b.type === 'table' ? tbl((b.rows[0] || []).map(undate), b.rows.slice(1).map(r => r.map(undate))) : h('p', {}, undate(b.text))));
}
function rkBlock(b) {
  switch (b.type) {
    case 'h3': return h('h3', { class: 'rk-h3' }, rich(b.text));
    case 'h4': return h('h4', { class: 'rk-h4' }, rich(b.text));
    case 'small': return h('p', { class: 'small muted' }, rich(b.text));
    case 'list': return h(b.ordered ? 'ol' : 'ul', { class: 'rk-list' }, b.items.map(i => h('li', {}, rich(i))));
    case 'table': return tbl(b.head.map(rich), b.rows.map(r => r.map(rich)), { caption: b.caption && rich(b.caption) });
    case 'box': return box(b.kind, b.label || RK_BOX[b.kind], h('p', {}, rich(b.text)));
    case 'decision': return box('decision', 'Decyzja użytkownika — obowiązuje', h('p', {}, rich(b.text)));
    case 'original': return box('orig', 'Pierwotne uzasadnienie (nie stanowi obecnej decyzji)', h('p', {}, rich(b.text)));
    default: return h('p', {}, rich(b.text));
  }
}
function buildRekomp(root) {
  add(root, cover({ domain: 'train', ic: 'target', eyebrow: 'Trening · plan indywidualny', title: 'Plan rekompozycji',
    lead: 'Dieta, trening, regeneracja i monitoring — z uwzględnieniem Twoich decyzji. Tekst jak w aplikacji; odniesienia do kalendarza zastąpione tygodniami planu.',
    chips: ['24 sekcje', 'fazy: ' + PH.list.map(p => `F${p.phase} ${p.weeks}`).join(' · ')],
    extra: PACK ? box('priv', 'Dokument prywatny', h('p', {}, 'Zawiera sekcje 1 i 21 oraz zdania z danymi medycznymi z Twojego pakietu prywatnego. Nie udostępniaj go publicznie.'))
      : box('priv', 'Pakiet prywatny', h('p', {}, 'Sekcje 1 i 21 oraz zdania z danymi medycznymi pochodzą z pakietu prywatnego aplikacji — w tym dokumencie są oznaczone kłódką.')) }));
  add(root, h('nav', { class: 'toc' }, h('p', { class: 'eyebrow' }, 'Spis treści'), h('ol', {}, rekomp.sections.map(s => h('li', {}, h('a', { href: `#rk-${s.id}` }, h('span', { class: 'toc-n' }, s.num), s.title, s.private && h('span', { class: 'toc-l' }, icon('lock-keyhole', { size: 11 }))))))));
  for (const s of rekomp.sections) add(root, h('section', { class: `sec rk${s.private ? ' rk-priv' : ''}`, id: `rk-${s.id}` },
    h('h2', { class: 'sec-h' }, h('span', { class: 'sec-n' }, s.num), h('span', {}, s.title)),
    s.private ? rkPrivate(s.id) : s.blocks.map(rkBlock)));
}

// =====================================================================================================================
// BEZPIECZEŃSTWO ŻYWNOŚCI
// =====================================================================================================================
const EVID = { WYS: ['wysokie', 'ev-hi'], UMI: ['umiarkowane', 'ev-mid'], NIS: ['niskie', 'ev-lo'], PRX: ['przybliżenie', 'ev-px'] };
const PREP = { '✔': ['nadaje się do meal prepu', 'ok'], '~': ['meal prep z zastrzeżeniami', 'mid'], '✘': ['nie do meal prepu', 'no'] };
const place = g => /zamraż/.test(g) && !/lodówka/.test(g) ? ['snowflake', 'zamrażarka'] : /lodówk/.test(g) ? ['refrigerator', 'lodówka'] : /szafk|ciemn|chlebak/.test(g) ? ['archive', 'szafka'] : /blat/.test(g) ? ['package', 'blat'] : /termos/.test(g) ? ['soup', 'termos'] : ['map-pin', g];
const splitLimit = txt => { const m = txt.match(/^(.*?)\s*\b(WYS|UMI|NIS|PRX)\b\s*(.*)$/); return m ? { main: m[1].trim(), ev: m[2], rest: m[3].trim() } : { main: txt, ev: null, rest: '' }; };
const val = v => (v && v !== '—' ? v : null);
const TAGS = /(PRAWO|ORGAN|PARAMETR|MOJA REK\.|✅ bez zmian|⚠️ korekta)/;
const TAG_CLS = { PRAWO: 'tg-law', ORGAN: 'tg-org', PARAMETR: 'tg-op', 'MOJA REK.': 'tg-me', '✅ bez zmian': 'tg-ok', '⚠️ korekta': 'tg-warn' };
const tagged = t => String(undate(t)).split(TAGS).filter(Boolean).map(x => (TAG_CLS[x] ? h('span', { class: `tg ${TAG_CLS[x]}` }, x) : x));
function gBlock(b) {
  switch (b.type) {
    case 'h3': return h('h3', { class: 'rk-h3' }, tagged(b.text));
    case 'h4': return h('h4', { class: 'rk-h4' }, tagged(b.text));
    case 'old': return h('p', { class: 'old' }, undate(b.text));
    case 'small': return h('p', { class: 'small muted' }, tagged(b.text));
    case 'list': return h(b.ordered ? 'ol' : 'ul', { class: 'rk-list' }, b.items.map(i => h('li', {}, tagged(i))));
    case 'table': return tbl(b.head, b.rows.map(r => r.map(tagged)));
    case 'card': return h('article', { class: `card gd gd-${b.kind}` }, b.kind === 'rt' && h('p', { class: 'eyebrow' }, 'Korekta'), b.blocks.map(gBlock));
    default: return h('p', {}, tagged(b.text));
  }
}
function sfCard(r) {
  const lim = splitLimit(r['FINALNY LIMIT'] || ''), [pi, pl] = place(r.Gdzie || ''), prep = PREP[r.Prep];
  const facts = [['Po otwarciu', val(r['Po otwarciu'])], ['Po przygotowaniu', val(r['Po przygot.'])], ['Po rozmrożeniu', val(r['Po rozmroż.'])]].filter(([, v]) => v);
  return h('article', { class: `sf${r.user_decision ? ' is-decision' : ''}` },
    h('div', { class: 'sf-top' }, h('div', {}, h('h3', {}, r.Produkt), val(r.Forma) && h('p', { class: 'muted small' }, r.Forma)), h('span', { class: 'sf-place' }, icon(pi, { size: 12 }), pl)),
    h('div', { class: 'sf-limit' }, h('span', { class: 'eyebrow' }, 'Limit'), h('b', {}, lim.main), lim.ev && h('span', { class: `ev ${EVID[lim.ev][1]}` }, `dowody: ${EVID[lim.ev][0]}`), lim.rest && h('span', { class: 'sf-rest' }, lim.rest)),
    h('p', { class: 'sf-meta' }, val(r['Temp.']) && h('span', { class: 'sfc' }, icon('thermometer', { size: 11 }), r['Temp.']), prep && h('span', { class: `sfc prep-${prep[1]}` }, prep[0]), val(r['Próżnia']) && h('span', { class: 'sfc' }, `próżnia: ${r['Próżnia']}`)),
    facts.length > 0 && h('dl', { class: 'sf-facts' }, facts.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
    val(r['Najważniejsze ryzyko']) && h('p', { class: 'sf-risk' }, icon('triangle-alert', { size: 12 }), h('b', {}, 'Ryzyko: '), r['Najważniejsze ryzyko']),
    (val(r.Gdzie) || val(r.Opakowanie)) && h('div', { class: 'sf-more' }, val(r.Gdzie) && h('p', {}, h('b', {}, 'Gdzie: '), r.Gdzie), val(r.Opakowanie) && h('p', {}, h('b', {}, 'Opakowanie: '), r.Opakowanie)),
    r.user_decision && h('p', { class: 'muted small' }, 'Pozycja z decyzji użytkownika.'));
}
function buildBezp(root) {
  const S = safety;
  add(root, cover({ domain: 'prep', ic: 'shield-check', eyebrow: 'Dieta · bezpieczeństwo żywności', title: 'Bezpieczeństwo żywności',
    lead: 'Limity przechowywania z poziomem dowodów — karty produktów, poradnik i pełna tabela. Dokument uniwersalny, bez dat.',
    chips: [`${S.rows.length} pozycji`, `${new Set(S.rows.map(r => r.section)).size} kategorii`, `poradnik: ${guide.sections.length} rozdziałów`],
    extra: h('div', { class: 'rules' }, [['refrigerator', 'Lodówka', '≤ 4 °C'], ['snowflake', 'Zamrażarka', '−18 °C'], ['alarm-clock', 'Poza chłodzeniem', 'maks. 2 h'],
      ['flame', 'Odgrzewanie', '70 °C / 2 min lub 75 °C / 30 s'], ['soup', 'Lunch w termosie', 'prosto z patelni, > 63 °C przy jedzeniu']]
      .map(([i, t, v]) => h('div', { class: 'rule' }, icon(i, { size: 16 }), h('span', { class: 'rule-t' }, t), h('b', {}, v)))) }));
  add(root, h('div', { class: 'legend-row' }, h('span', { class: 'muted' }, 'Poziom dowodów:'), Object.values(EVID).map(([l, c]) => h('span', { class: `ev ${c}` }, l)),
    h('span', { class: 'muted' }, ' · Meal prep:'), Object.entries(PREP).map(([k, [l, c]]) => h('span', { class: `sfc prep-${c}` }, `${k} ${l}`))));
  const bySec = S.rows.reduce((m, r) => ((m[r.section] ||= []).push(r), m), {});
  let n = 1;
  add(root, sec('karty', n++, 'Karty produktów', 'Limit = najkrótszy z terminów; przy poziomie dowodów — źródło liczby. „Gdzie” i „Opakowanie” — jak w aplikacji pod kartą.',
    Object.entries(bySec).map(([s, list]) => { const [title, note] = s.split(' — '); return h('div', { class: 'sf-sec' }, h('h3', { class: 'sf-sec-h' }, title, note && h('span', { class: 'muted' }, ` — ${note}`)), h('div', { class: 'sf-grid' }, list.map(sfCard))); })));
  add(root, sec('poradnik', n++, 'Poradnik', null, h('div', { class: 'card gd-intro' }, guide.intro.map(gBlock)),
    guide.sections.map(s => h('div', { class: 'gd-sec' }, h('h3', { class: 'gd-h' }, s.title), s.blocks.map(gBlock)))));
  add(root, h('section', { class: 'sec landscape', id: 'tabela' }, h('h2', { class: 'sec-h' }, h('span', { class: 'sec-n' }, String(n++)), h('span', {}, 'Tabela — wszystkie produkty')),
    h('p', { class: 'sec-sub' }, 'Do powieszenia w kuchni (A4 poziomo). Ta sama treść co w kartach.'),
    h('table', { class: 'tbl sf-tbl' }, h('thead', {}, h('tr', {}, S.columns.map(c => h('th', {}, c)))),
      Object.entries(bySec).map(([s, list]) => h('tbody', {}, h('tr', { class: 'grp' }, h('td', { colspan: String(S.columns.length) }, s)), list.map(r => h('tr', {}, S.columns.map(c => h('td', {}, r[c] || '')))))))));
}

// =====================================================================================================================
// MEAL PREP
// =====================================================================================================================
const MP = SRC.mealprep;
const amountsOf = key => {
  const out = {};
  for (const v of ['T', 'NT']) for (const p of [0, 1, 2]) {
    let a = null;
    for (const m of plan(v, p).meals) for (const it of m.items) if (it.prod === key && it.use && a == null) a = { q: it.use.qty, u: it.use.unit === 'szt.' ? ' szt.' : ` ${it.use.unit}` };
    out[`${v}${p}`] = a;
  }
  return out;
};
const amountText = key => {
  const a = amountsOf(key), vals = Object.values(a), fmtA = x => (x ? `${fmt(x.q, 2)}${x.u}` : '—');
  const tOnly = ['NT0', 'NT1', 'NT2'].every(k => !a[k]);
  const tv = ['T0', 'T1', 'T2'].map(k => fmtA(a[k])), nv = ['NT0', 'NT1', 'NT2'].map(k => fmtA(a[k]));
  if (vals.every(x => x && fmtA(x) === fmtA(vals[0]))) return { text: fmtA(vals[0]), varies: false };
  if (tOnly) return { text: tv.every(x => x === tv[0]) ? `${tv[0]} (tylko dzień treningowy)` : `${tv.join(' / ')} (F0 / F1 / F2, tylko dzień treningowy)`, varies: true };
  if (tv.join() === nv.join()) {
    const unit = (a.T0 || a.T1 || a.T2).u;
    return { text: `${['T0', 'T1', 'T2'].map(k => (a[k] ? fmt(a[k].q, 2) : '—')).join(' / ')}${unit} (F0 / F1 / F2)`, varies: true };
  }
  return { text: `T: ${tv.join(' / ')} · NT: ${nv.join(' / ')} (F0 / F1 / F2)`, varies: true };
};
const prodName = k => catalogById[k]?.name || k;
const fill = text => {
  const parts = [];
  String(undate(text)).split(/(\{\w+(?::\d+)?\})/).filter(Boolean).forEach(p => {
    const m = p.match(/^\{(\w+)(?::(\d+))?\}$/);
    if (!m) parts.push(p);
    else if (m[1] === 'private') { const t = packFrag('mp-why', m[2]); parts.push(t == null ? priv('fragment w pakiecie prywatnym') : h('span', { class: 'priv-in' }, undate(t))); }
    else { const a = amountText(m[1]); parts.push(h('span', { class: `amt${a.varies ? ' var' : ''}` }, a.text)); }
  });
  return parts;
};
function prepCard(c, eve) {
  const why = c.why && MP.why.find(w => `#${w.id}` === c.why);
  return h('article', { class: 'prep' },
    h('div', { class: 'prep-h' }, h('span', { class: 'prep-i' }, c.icon), h('h3', {}, c.title), c.time && h('span', { class: 'chip' }, c.time)),
    eve && h('p', { class: 'muted small' }, 'Ilości z jadłospisu następnego dnia.'),
    c.blocks.map(b => (b.items
      ? h(b.type === 'check' ? 'ul' : 'ol', { class: `prep-list t-${b.type}` }, b.items.map(it => h('li', {}, h('span', { class: 'box-ck' }), h('span', {}, fill(it)))))
      : h('p', { class: `prep-note n-${b.type}` }, b.type === 'crit' ? icon('triangle-alert', { size: 13 }) : b.type === 'safe' ? icon('circle-check', { size: 13 }) : null, fill(b.text)))),
    why && h('p', { class: 'why-ref' }, icon('book-open', { size: 12 }), `Dlaczego tak: ${why.title}`));
}
function buildMealprep(root) {
  const EVE = 0;
  const ORDER = [...MP.phases.keys()].filter(i => i !== EVE && MP.phases[i].cards.some(Boolean)).concat(EVE, [...MP.phases.keys()].filter(i => i !== EVE && !MP.phases[i].cards.some(Boolean)));
  const byId = Object.fromEntries(MP.cards.map(c => [c.id, c]));
  add(root, cover({ domain: 'prep', ic: 'chef-hat', eyebrow: 'Dieta · meal prep', title: 'Meal Prep',
    lead: 'Procedury przygotowania posiłków — uniwersalne, bez dat. Ilości wynikają z jadłospisu dnia: stałe są wpisane wprost, zmienne podano dla faz (F0 / F1 / F2) albo wariantów dnia. Karty wieczorne (21:45–21:55) przygotowują jedzenie na następny dzień — według jego jadłospisu.',
    chips: [`${MP.cards.filter(c => c.id).length} kart`, `${MP.cards.reduce((a, c) => a + c.blocks.reduce((x, b) => x + (b.items?.length || 0), 0), 0)} kroków`, 'progi temperatur i testy kalibracyjne'],
    extra: PACK && box('priv', 'Dokument prywatny', h('p', {}, 'Zawiera fragmenty uzasadnień z Twojego pakietu prywatnego. Nie udostępniaj go publicznie.')) }));
  add(root, h('p', { class: 'legend-row' }, h('span', { class: 'amt' }, 'ilość stała'), h('span', { class: 'amt var' }, 'ilość zależna od fazy / dnia'), h('span', { class: 'muted' }, '— szczegóły w tabeli „Ilości z jadłospisu” na końcu.')));
  let n = 1;
  for (const pi of ORDER) {
    const ph = MP.phases[pi];
    const cards = ph.cards.map(id => byId[id === null ? 'null' : id] ?? byId[id]).filter(Boolean);
    add(root, sec(`ph${pi}`, n++, ph.title, pi === EVE ? 'Wieczorem — przygotowanie na następny dzień (ilości z jego jadłospisu).' : null, cards.map(c => prepCard(c, pi === EVE))));
  }
  const tables = MP.tables.map(t => {
    const isTest = t.head[0] === 'Test';
    const title = isTest ? 'Testy kalibracyjne' : t.head[0] === 'Wkłady' ? 'Wkłady chłodzące' : t.head[0] === 'Naczynie' ? 'Naczynia — przeznaczenie stałe' : 'Urządzenia';
    return h('div', { class: 'mp-tbl' }, h('p', { class: 'tbl-t' }, title), tbl(isTest ? [...t.head, 'Wynik'] : t.head, t.rows.map(r => [...r.map(c => fill(c)), ...(isTest ? [h('span', { class: 'res' }, h('span', { class: 'box-ck' }), ' zdany  ', h('span', { class: 'box-ck' }), ' niezdany')] : [])]), { cls: 'compact' }));
  });
  add(root, sec('sprzet', n++, 'Naczynia, urządzenia i testy', null, tables));
  const prods = MP.params.filter(k => catalogById[k]);
  add(root, sec('ilosci', n++, 'Ilości z jadłospisu', 'Ilości produktów użytych w kartach — dla każdego wariantu dnia i fazy (wartości z planu diety).',
    tbl(['Produkt', 'T · F0', 'T · F1', 'T · F2', 'NT · F0', 'NT · F1', 'NT · F2'], prods.map(k => { const a = amountsOf(k); return [prodName(k), ...['T0', 'T1', 'T2', 'NT0', 'NT1', 'NT2'].map(x => (a[x] ? `${fmt(a[x].q, 2)}${a[x].u}` : '—'))]; }), { cls: 'num-tbl compact' })));
  add(root, sec('dlaczego', n++, 'Dlaczego tak', 'Uzasadnienia kroków — jak w aplikacji pod kartami.', MP.why.map(w => h('div', { class: 'why' }, h('h3', { class: 'rk-h4' }, w.title), w.body.map(b => h('p', {}, fill(b)))))));
}

// =====================================================================================================================
// PIELĘGNACJA (plan użytkownika — dane prywatne, tylko w tym dokumencie)
// =====================================================================================================================
const PORY = [{ id: 'rano', label: 'Rano', ic: 'sun' }, { id: 'dzien', label: 'W ciągu dnia', ic: 'sun-medium' }, { id: 'wieczor', label: 'Wieczór', ic: 'moon' }];
const AREAS = [['twarz', 'Twarz'], ['wlosy', 'Włosy'], ['cialo', 'Ciało'], ['jama', 'Jama ustna'], ['oczy', 'Oczy i nos'], ['detale', 'Pozostałe']];
const STATUS = { uzywany: 'W użyciu', zapas: 'W zapasie', skonczony: 'Skończony' };
const VAR_DAY = { basen: 'nd', czwartek: 'czw', czwartek_st: 'czw', czwartek_bz: 'czw', czwartek_k: 'czw', czwartek_zl: 'czw' };
function slotLabels() {
  const out = {};
  for (const s of TPL.slots) out[s.id] = `${s.from} · ${s.title_src}`;
  for (const [vn, v] of Object.entries(TPL.variants)) if (VAR_DAY[vn]) for (const s of v.slots) out[s.id] ??= `${s.from} · ${s.title_src} (${VAR_DAY[vn]})`;
  return out;
}
function buildCare(root, care) {
  const zero = SRC.phases.zero || SRC.phases.start, SL = slotLabels();
  const prod = Object.fromEntries(care.products.map(p => [p.id, p]));
  // Etapy: granice z dat od/do kroków — tylko jako odstępy od Dnia zero (dzień 1 = Dzień zero, tydzień 1 = tydzień Dnia zero)
  const bounds = [...new Set([zero, ...care.steps.flatMap(s => [s.from, s.until && addDaysISO(s.until, 1)]).filter(Boolean).filter(d => d > zero)])].sort();
  const stages = bounds.map((d, i) => {
    const pos = planPos(zero, d), next = bounds[i + 1];
    return { i: i + 1, start: d, end: next ? addDaysISO(next, -1) : null, pos, days: next ? diffDays(d, next) : null };
  });
  const stageOf = d => stages.findIndex(s => d >= s.start && (!s.end || d <= s.end)) + 1;
  const stageRange = s => { const a = s.from ? stageOf(s.from) : 1, b = s.until ? stageOf(s.until) : stages.length; return [a, b]; };
  const rangeText = ([a, b]) => (a === 1 && b === stages.length ? 'wszystkie etapy' : a === b ? `etap ${a}` : b === stages.length ? `od etapu ${a}` : `etapy ${a}–${b}`);
  const stageText = st => (st.i === 1 ? 'od Dnia zero' : `od ${['', 'poniedziałku', 'wtorku', 'środy', 'czwartku', 'piątku', 'soboty', 'niedzieli'][st.pos.wd]} tygodnia ${st.pos.week} (dzień ${st.pos.day})`);
  const lenText = st => (st.days == null ? 'bez końca' : st.days % 7 === 0 ? `${st.days / 7} ${st.days / 7 === 1 ? 'tydzień' : st.days / 7 < 5 ? 'tygodnie' : 'tygodni'}` : `${st.days} dni`);
  const rule = s => (s.asNeeded ? 'doraźnie' : s.cycle?.on > 0 ? `cykl: ${s.cycle.on} dni tak, ${s.cycle.off} ${s.cycle.off === 1 ? 'dzień' : 'dni'} przerwy (od początku etapu ${stageRange(s)[0]})` : !s.days?.length || s.days.length === 7 ? 'codziennie' : null);
  const steps = care.steps.slice().sort((a, b) => PORY.findIndex(p => p.id === a.pora) - PORY.findIndex(p => p.id === b.pora) || (a.order ?? 0) - (b.order ?? 0));
  const cnt = id => steps.filter(s => s.pora === id).length;
  add(root, cover({ domain: 'care', ic: 'sparkles', eyebrow: 'Dzień · pielęgnacja', title: 'Plan pielęgnacji',
    lead: 'Twój plan pielęgnacji z aplikacji: kroki rano, w ciągu dnia i wieczorem, reguły dni tygodnia, produkty. Kroki z okresem obowiązywania opisane etapami planu (licząc od Dnia zero) — bez dat.',
    chips: PORY.map(p => `${p.label}: ${cnt(p.id)} ${plural(cnt(p.id), 'krok', 'kroki', 'kroków')}`).concat([`${care.products.length} produktów`, `${stages.length} etapy`]),
    extra: box('priv', 'Dokument prywatny', h('p', {}, 'Zawiera Twój plan pielęgnacji (produkty i leki). Nie udostępniaj go publicznie.')) }));
  // Etapy
  const ruleOf = s => rule(s) || s.days.map(d => DAYS_SHORT[d - 1]).join(', ');
  const changes = st => {
    const start = care.steps.filter(s => s.from === st.start), end = care.steps.filter(s => s.until && addDaysISO(s.until, 1) === st.start);
    const name = s => `${s.text}${s.product ? ` (${prod[s.product]?.name || s.product})` : ''}`;
    const pairs = [], used = new Set();
    for (const a of start) { const b = end.find(e => !used.has(e) && e.text === a.text && e.product === a.product && e.pora === a.pora); if (b) { used.add(b); used.add(a); pairs.push([b, a]); } }
    const added = start.filter(s => !used.has(s)), removed = end.filter(s => !used.has(s));
    return [added.length > 0 && h('p', {}, h('b', {}, 'Dochodzi: '), added.map(name).join(' · ')),
      pairs.length > 0 && h('p', {}, h('b', {}, 'Zmienia się: '), pairs.map(([b, a]) => `${name(a)}: ${ruleOf(b)} → ${ruleOf(a)}`).join(' · ')),
      removed.length > 0 && h('p', { class: 'muted' }, h('b', {}, 'Kończy się: '), removed.map(name).join(' · '))];
  };
  add(root, sec('etapy', 1, 'Etapy planu', 'Etap 1 zaczyna się Dniem zero (poniedziałek tygodnia 1 planu). Długości etapów wynikają z planu w aplikacji.',
    h('div', { class: 'stages' }, stages.map(st => h('div', { class: 'stage' }, h('p', { class: 'stage-h' }, h('b', {}, `Etap ${st.i}`), h('span', { class: 'muted' }, ` · ${stageText(st)} · ${lenText(st)}`)), st.i > 1 ? changes(st) : h('p', { class: 'muted' }, 'Start planu.'))))));
  // Pory dnia
  let n = 2;
  for (const P of PORY) {
    const list = steps.filter(s => s.pora === P.id);
    if (!list.length) continue;
    const groups = []; for (const s of list) { let g = groups.find(x => x.name === (s.group || '')); if (!g) groups.push(g = { name: s.group || '', steps: [] }); g.steps.push(s); }
    let k = 0;
    add(root, sec(`p-${P.id}`, n++, P.label, null, groups.map(g => h('div', { class: 'grp' }, g.name && h('p', { class: 'grp-h' }, g.name), h('ol', { class: 'steps' }, g.steps.map(s => {
      k++; const r = stageRange(s), rt = rule(s);
      return h('li', { class: `step${s.asNeeded ? ' opt' : ''}` }, h('span', { class: 'step-n' }, String(k)),
        h('div', { class: 'step-b' },
          h('p', { class: 'step-t' }, s.text, s.product && h('span', { class: 'prod' }, prod[s.product]?.name || s.product)),
          h('p', { class: 'step-r' }, rt ? h('span', { class: 'rule' }, rt) : dots(s.days), h('span', { class: `stg${r[0] === 1 && r[1] === stages.length ? '' : ' lim'}` }, rangeText(r)), s.slot && SL[s.slot] && h('span', { class: 'muted' }, `· ${SL[s.slot]}`)),
          s.warn && h('p', { class: 'warn' }, icon('triangle-alert', { size: 12 }), s.warn),
          s.wait && h('p', { class: 'wait' }, icon('timer', { size: 12 }), `Odczekaj ${s.wait} min`),
          s.note && h('p', { class: 'muted small' }, s.note)));
    }))))));
  }
  // Tydzień: kroki niecodzienne w każdym etapie
  const special = s => !s.asNeeded && ((s.days?.length && s.days.length < 7) || s.cycle);
  const wkSec = (...a) => { const e = sec(...a); e.classList.add('pgb'); return e; };
  add(root, wkSec('tydzien', n++, 'Tydzień — kroki niecodzienne', 'Macierz jak w widoku „Tydzień” w aplikacji: w które dni tygodnia wypada krok w danym etapie. Kroki codzienne — w porach dnia wyżej.',
    stages.map(st => {
      const rows = steps.filter(s => special(s) && stageRange(s)[0] <= st.i && stageRange(s)[1] >= st.i);
      return h('div', { class: 'mx' }, h('p', { class: 'tbl-t' }, `Etap ${st.i} · ${stageText(st)} · ${lenText(st)}`),
        tbl(['Krok', 'Pora', ...DAYS_SHORT], rows.map(s => [h('span', {}, s.text, s.product && h('span', { class: 'prod' }, prod[s.product]?.name || s.product)), PORY.find(p => p.id === s.pora).label,
          ...[1, 2, 3, 4, 5, 6, 7].map(d => (s.cycle ? (d === 1 ? h('span', { class: 'cyc' }, `cykl ${s.cycle.on}+${s.cycle.off}`) : '') : s.days.includes(d) ? h('span', { class: 'mxd on' }) : h('span', { class: 'mxd' })))]), { cls: 'mx-tbl' }));
    })));
  // Produkty
  const uses = pid => steps.filter(s => s.product === pid);
  add(root, sec('produkty', n++, 'Produkty', 'Półka produktów jak w aplikacji — z krokami, w których produkt jest używany.',
    AREAS.map(([a, label]) => {
      const list = care.products.filter(p => p.area === a).sort((x, y) => (x.order ?? 0) - (y.order ?? 0));
      if (!list.length) return null;
      return h('div', { class: 'grp' }, h('p', { class: 'grp-h' }, label), h('div', { class: 'prods' }, list.map(p => h('article', { class: `pcard st-${p.status || 'uzywany'}` },
        h('p', { class: 'pcard-h' }, h('b', {}, p.name), h('span', { class: 'pill' }, STATUS[p.status] || p.status)),
        p.note && h('p', { class: 'muted small' }, p.note),
        uses(p.id).length ? h('ul', { class: 'use' }, uses(p.id).map(s => h('li', {}, h('b', {}, PORY.find(x => x.id === s.pora).label), ` · ${s.text} · `, h('span', { class: 'muted' }, [rule(s) || s.days.map(d => DAYS_SHORT[d - 1]).join(', '), rangeText(stageRange(s))].join(' · ')))))
          : h('p', { class: 'muted small' }, 'Nieprzypisany do żadnego kroku.')))));
    })));
  return { stages: stages.map(s => ({ i: s.i, label: stageText(s), len: lenText(s) })) };
}


// =====================================================================================================================
// SUPLEMENTACJA (plan z SUPLEMENTACJA_2027 + dawki prywatne z pliku użytkownika — leki)
// =====================================================================================================================
const SP = SRC.supplements;
const WD_GEN = ['', 'poniedziałku', 'wtorku', 'środy', 'czwartku', 'piątku', 'soboty', 'niedzieli'];
// okres dawki → opis względem Dnia zero (tydzień 1 = tydzień Dnia zero, dzień 1 = Dzień zero)
const WD_PL = ['', 'poniedziałki', 'wtorki', 'środy', 'czwartki', 'piątki', 'soboty', 'niedziele'];
function relPeriod(from, until, weekdays) {
  const zero = SRC.phases.zero || SRC.phases.start;
  if (!from && !until) return null;
  const at = d => { const p = planPos(zero, d); return `${WD_GEN[p.wd]} tygodnia ${p.week} (dzień ${p.day})`; };
  const days = from && until ? diffDays(from, until) + 1 : null;
  if (weekdays && weekdays.length < 7) {
    // dawka w wybrane dni: pierwszy i ostatni taki dzień w okresie → „czwartki w tygodniach 7–17”
    const start = from || addDaysISO(zero, 1), wdOf = d => planPos(zero, d).wd;
    let a = start; while (!weekdays.includes(wdOf(a))) a = addDaysISO(a, 1);
    let b = until; if (b) while (!weekdays.includes(wdOf(b))) b = addDaysISO(b, -1);
    const lab = weekdays.map(w => WD_PL[w]).join(' i ');
    const wa = planPos(zero, a).week, wb = b ? planPos(zero, b).week : null;
    let count = null;
    if (b) { count = 0; for (let d = a; d <= b; d = addDaysISO(d, 1)) if (weekdays.includes(wdOf(d))) count++; }
    return { text: wb == null ? `od tygodnia ${wa}` : wa === wb ? `w tygodniu ${wa}` : `w tygodniach ${wa}–${wb}`, lab, days, count, weekBased: true, open: wb == null };
  }
  if (from && until) return { text: `od ${at(from)} do ${at(until)}`, days };
  if (from) return { text: `od ${at(from)}`, days: null };
  return { text: `do ${at(until)}`, days: null };
}
const suppUnit = id => catalogById[id]?.unit || SP.supplements[id]?.unit || '';
const allDays = w => !w || w.length === 7;
function doseRows(priv) {
  const base = SP.doses.map(d => ({ time: d.time, situation: d.situation_src, id: d.supp, name: SP.supplements[d.supp]?.name || d.supp, form: SP.supplements[d.supp]?.form || '',
    label: d.label, qty: d.qty, weekdays: d.weekdays, note: [d.note, d.thursday?.note].filter(Boolean).join(' · '), period: d.validity ? relPeriod(d.validity.from, d.validity.until, d.weekdays) : null, vf: d.validity?.from, vu: d.validity?.until, priv: false }));
  const pv = (priv?.doses || []).map(d => ({ time: d.time, situation: null, id: `priv.${d.name}`, name: d.name, form: 'lek — dawka z pliku prywatnego', label: d.label, qty: null,
    weekdays: d.weekdays || [1, 2, 3, 4, 5, 6, 7], note: d.note || '', period: relPeriod(d.from, d.until, d.weekdays), vf: d.from, vu: d.until, priv: true }));
  // ten sam preparat, godzina, dawka i dni w kilku okresach (np. czwartek 17:15 przed i po zmianie) — jeden wiersz
  const out = [];
  for (const r of [...base, ...pv]) {
    r.ranges = [[r.vf, r.vu]];
    const m = r.period?.weekBased && out.find(o => o.period?.weekBased && o.id === r.id && o.time === r.time && o.label === r.label && o.weekdays.join() === r.weekdays.join() && o.priv === r.priv);
    if (!m) { if (r.period?.weekBased) r.period = { ...r.period, text: `${r.period.lab} ${r.period.text}` }; out.push(r); continue; }
    m.ranges.push([r.vf, r.vu]);
    m.period = { ...m.period, text: `${m.period.text} i ${r.period.text}`, count: m.period.count == null && r.period.count == null ? null : (m.period.count || 0) + (r.period.count || 0), open: m.period.open || r.period.open };
  }
  return out;
}
const WD_GEN_PL = ['', 'poniedziałków', 'wtorków', 'śród', 'czwartków', 'piątków', 'sobót', 'niedziel'];
const WD_ONE = ['', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
function periodLen(r) {
  const p = r.period;
  if (!p.weekBased) return p.days ? `${p.days} dni (~${fmt(p.days / 7, 1)} tyg.)` : 'do końca planu';
  const wd = r.weekdays.length === 1 ? r.weekdays[0] : null;
  const cnt = p.count == null ? '' : wd ? `${p.count} ${p.count === 1 ? WD_ONE[wd] : p.count % 10 >= 2 && p.count % 10 <= 4 && (p.count % 100 < 10 || p.count % 100 >= 20) ? WD_PL[wd] : WD_GEN_PL[wd]}` : `${p.count} dni`;
  return p.open ? (cnt ? `${cnt} + do końca planu` : 'do końca planu') : cnt;
}
const timeSituation = t => SP.doses.find(d => d.time === t)?.situation_src || null;
function buildSupp(root, priv) {
  const rows = doseRows(priv);
  const times = [...new Set(rows.map(r => r.time))].sort();
  const preps = Object.keys(SP.supplements);
  add(root, cover({ domain: 'diet', ic: 'pill', eyebrow: 'Dieta · suplementacja', title: 'Suplementacja',
    lead: 'Plan dawek z aplikacji: pory dnia, preparaty, dni tygodnia, dawki dzienne i tygodniowe. Bez dat — preparaty czasowe i zmiany godzin opisane tygodniami planu (tydzień 1 = tydzień Dnia zero). Suplementacja zaczyna się dzień po Dniu zero.',
    chips: [`${preps.length} preparatów`, `${times.length} pór dnia`, priv?.doses?.length ? `${new Set(priv.doses.map(d => d.name)).size} leki z pliku prywatnego` : 'bez dawek prywatnych'],
    side: h('div', { class: 'cover-kpi' }, h('b', {}, String(times.length)), h('span', {}, 'pór dawkowania w ciągu dnia')),
    extra: priv?.doses?.length ? box('priv', 'Dokument prywatny', h('p', {}, 'Zawiera leki z Twojego pliku dawek prywatnych. Nie udostępniaj go publicznie.')) : null }));
  // 1. Plan dnia
  let n = 1;
  // kontekst: posiłki z szablonu dnia aplikacji (dzień treningowy) w porach bez dawek — nie z surowych „other_rows” źródła (nieużywane w aplikacji)
  const other = tplFor(null).flatMap(sl => sl.items).filter(i => i.kind === 'meal' && i.time && !times.includes(i.time))
    .map(i => ({ time: i.time, text: `Posiłek — ${mealName(i.meal, 'T')}` }));
  const slots = [...new Set([...times, ...other.map(o => o.time)])].sort();
  add(root, sec('dzien', n++, 'Plan dnia', 'Godziny dawek w zwykłym dniu planu (kolejność jak w aplikacji). Szare wiersze — pozostałe posiłki z planu dnia treningowego, dla orientacji.',
    h('ol', { class: 'tl' }, slots.map(t => {
      const list = rows.filter(r => r.time === t), ctxRows = other.filter(o => o.time === t);
      if (!list.length) return ctxRows.map(o => h('li', { class: 'tl-ctx' }, h('time', {}, t), h('span', {}, o.text)));
      const sit = timeSituation(t);
      return h('li', { class: 'tl-g' }, h('time', {}, t),
        h('div', { class: 'tl-card' }, h('p', { class: 'tl-h' }, sit || (list.every(r => r.priv) ? 'Dawka prywatna' : '')),
          h('ul', { class: 'dz' }, list.map(r => h('li', { class: r.priv ? 'is-priv' : null },
            r.priv ? h('span', { class: 'gl-priv' }, icon('lock-keyhole', { size: 14 })) : suppGlyph(r.id),
            h('div', { class: 'dz-b' },
              h('p', { class: 'dz-t' }, h('b', {}, r.name), h('span', { class: 'dz-q' }, r.label)),
              h('p', { class: 'muted small' }, [r.form, r.note].filter(Boolean).join(' · ')),
              (!allDays(r.weekdays) || r.period) && h('p', { class: 'dz-r' }, !allDays(r.weekdays) && dots(r.weekdays), r.period && h('span', { class: 'stg lim' }, r.period.text)))))),
          ctxRows.map(o => h('p', { class: 'muted small' }, o.text))));
    }))));
  // 2. Tydzień
  const byPrep = [...preps, ...[...new Set(rows.filter(r => r.priv).map(r => r.id))]];
  add(root, sec('tydzien', n++, 'Tydzień', 'Godziny dawek każdego preparatu w dniach tygodnia (wzorzec). Preparaty czasowe i leki — w okresie podanym w tabeli „Preparaty”.',
    tbl(['Preparat', ...DAYS_SHORT], byPrep.map(id => {
      const rs = rows.filter(r => r.id === id), name = rs[0].name;
      return [h('span', {}, rs[0].priv && h('span', { class: 'gl-priv' }, icon('lock-keyhole', { size: 11 })), name),
        ...[1, 2, 3, 4, 5, 6, 7].map(wd => {
          const ts = [...new Set(rs.filter(r => r.weekdays.includes(wd)).map(r => r.time))].sort();
          return ts.length ? h('span', { class: 'wk-c' }, ts.map(t => h('span', { class: rs.filter(r => r.time === t && r.weekdays.includes(wd)).every(r => r.period) ? 'lim' : null }, t))) : '—';
        })];
    }), { cls: 'compact sp-wk' }),
    h('p', { class: 'muted small' }, 'Kilka godzin w komórce = kilka dawek tego dnia albo różne godziny w różnych częściach planu. Kolor fioletowy — dawka tylko w części planu (tabela „Okresy i zmiany godzin”).')));
  // 3. Preparaty
  // dawki w typowym tygodniu: tydzień 3 planu (pierwszy tydzień Fazy 1) — obowiązujące wtedy okresy
  const REF_WEEK = 3, zero = SRC.phases.zero || SRC.phases.start;
  const refDate = wd => addDaysISO(zero, (REF_WEEK - 1) * 7 + wd - 1);
  const validOn = (r, d) => r.ranges.some(([f, u]) => (!f || d >= f) && (!u || d <= u));
  const daily = (id, wd) => rows.filter(r => r.id === id && r.qty != null && r.weekdays.includes(wd) && validOn(r, refDate(wd))).reduce((a, r) => a + r.qty, 0);
  const weekly = id => [1, 2, 3, 4, 5, 6, 7].reduce((a, wd) => a + daily(id, wd), 0);
  add(root, sec('preparaty', n++, 'Preparaty', `Dawka dzienna i tygodniowa w typowym tygodniu (tydzień ${3} planu, z preparatami czasowymi). Dzień z inną dawką — w kolumnie „Dni”.`,
    tbl(['Preparat', 'Postać i skład', 'Pory', 'Dni', 'Dawka dzienna', 'Tygodniowo', 'Okres'], byPrep.map(id => {
      const rs = rows.filter(r => r.id === id), r0 = rs[0], u = suppUnit(id), allW = [...new Set(rs.flatMap(r => r.weekdays))].sort();
      const per = rs.every(r => r.period) ? [...new Set(rs.map(r => r.period.text))].join('; ') : rs.some(r => r.period) ? 'stale (godziny zmienne — tabela „Okresy”)' : 'stale';
      const dq = [...new Set([1, 2, 3, 4, 5, 6, 7].map(wd => daily(id, wd)))].filter(x => x > 0), wkQty = r0.priv ? null : weekly(id);
      return [h('span', {}, r0.priv && h('span', { class: 'gl-priv' }, icon('lock-keyhole', { size: 11 })), h('b', {}, r0.name)), r0.form,
        [...new Set(rs.map(r => r.time))].sort().join(', '), allDays(allW) ? 'codziennie' : allW.map(w => DAYS_SHORT[w - 1]).join(', '),
        r0.priv ? [...new Set(rs.map(r => r.label))].join(' → ') : dq.map(x => `${fmt(x, 2)} ${u}`).join(' / '), wkQty == null ? '—' : `${fmt(wkQty, 2)} ${u}`, per];
    }), { cls: 'compact' })));
  // 4. Okresy i zmiany godzin
  const per = rows.filter(r => r.period).sort((a, b) => byPrep.indexOf(a.id) - byPrep.indexOf(b.id) || a.time.localeCompare(b.time));
  add(root, sec('okresy', n++, 'Okresy i zmiany godzin', 'Wszystko, co nie obowiązuje przez cały plan — opisane względem Dnia zero (dzień 1 = Dzień zero, poniedziałek tygodnia 1).',
    tbl(['Preparat', 'Godzina', 'Dawka', 'Dni', 'Okres', 'Długość'], per.map(r => [h('span', {}, r.priv && h('span', { class: 'gl-priv' }, icon('lock-keyhole', { size: 11 })), r.name), r.time, r.label,
      allDays(r.weekdays) ? 'codziennie' : r.weekdays.map(w => DAYS_SHORT[w - 1]).join(', '), r.period.text,
      periodLen(r)]), { cls: 'compact sp-per' }),
    box('info', 'Zasady przesunięć godzin (z planu dnia)', h('ul', {}, [
      'Dzień zero — bez suplementacji; dawki od następnego dnia.',
      'Gdy o 21:00 zaczyna się blok nauki, kolacja jest 20:50–21:00 — dawka z kolacją (chondroityna) o 20:50.',
      'W dzień bez treningu (np. święto) posiłek potreningowy jest o 20:15 — kreatyna 20:15 (także w niedzielę bez basenu).',
      'W dni szczególne (zjazdy, symulacje egzaminu) dawki idą za posiłkami z planu tego dnia.',
      'Kreatyna w czwartek — bez banana (dieta nietreningowa).',
    ].map(t => h('li', {}, t))))));
  return { times };
}

// =====================================================================================================================
// CSV (te same dane i reguły co PDF)
function csvTrening() {
  const ex = [['dzien', 'sesja', 'lp', 'cwiczenie', 'nazwa_en', 'serie_faza0', 'serie_faza1', 'serie_faza2', 'powtorzenia', 'rir', 'przerwa', 'zakres_ruchu', 'progresja', 'uwagi', 'oznaczenie', 'miesnie_glowne', 'miesnie_pomocnicze', 'wzorzec_ruchu']];
  const wk = [['dzien', 'sesja', 'typ_dnia', 'sauna', 'dieta', 'okno_treningowe', 'serie_faza0', 'serie_faza1', 'serie_faza2']];
  const wc = [['dzien', 'sesja', 'czesc', 'minuty', 'lp', 'cwiczenie', 'nazwa_en', 'dawka']];
  for (const wd of [1, 2, 3, 4, 5, 6, 7]) {
    const d = dayOf(wd), key = d.session && T.days[d.session] ? d.session : null;
    wk.push([DAYS[wd - 1], sessionLabel(d), { strength_sauna: 'siłowy + sauna', strength: 'siłowy', cardio_sauna: 'rower + ABS + sauna', rest_sauna2: 'bez treningu, 2 rundy sauny', swim: 'basen' }[d.dayType] || d.dayType, d.sauna ? (d.sauna > 1 ? '2 rundy' : '1 po treningu') : 'nie', d.diet, dayWindow(wd).map(s => `${s.from}–${s.to} ${s.title}`).join(' | '),
      ...(key ? [0, 1, 2].map(p => sessTotal(key, p)) : ['', '', ''])]);
    if (!key) continue;
    T.days[key].forEach((e, i) => { const sp = spec(e), m = M[e.name] || { primary: [], secondary: [] }, info = T.info[e.name] || {};
      ex.push([DAYS[wd - 1], sessionLabel(d), i + 1, e.name, info.en || '', ...[0, 1, 2].map(p => series(e, p)), sp.reps, sp.rir, sp.rest, sp.range || '', sp.prog || '', strip(e.note_html || ''), e.tag || '',
        m.primary.map(x => MUSCLE_PL[x] || x).join(', '), m.secondary.map(x => MUSCLE_PL[x] || x).join(', '), info.p || '']); });
    const wkKey = { 1: 'pon', 2: 'wt', 3: 'sr', 5: 'pt', 6: 'sob' }[wd];
    for (const [kind, label] of [['warmupData', 'rozgrzewka'], ['cooldownData', 'schłodzenie']]) { const p = T[kind]?.[wkKey]; if (p) p.items.forEach(it => wc.push([DAYS[wd - 1], sessionLabel(d), p.title.toLowerCase() || label, p.minutes, it.n, it.name, it.en || '', it.dose])); }
  }
  return { 'trening_cwiczenia.csv': ex, 'trening_tydzien.csv': wk, 'trening_rozgrzewka_schlodzenie.csv': wc };
}
function csvDieta() {
  const tBase = mealTimes(tplFor(null)), tThu = mealTimes(tplFor('czwartek'));
  const items = [['wariant', 'faza', 'posilek', 'godzina', 'lp', 'produkt', 'ilosc', 'ilosc_liczba', 'jednostka', 'kcal', 'bialko_g', 'weglowodany_g', 'tluszcz_g']];
  const sum = [['wariant', 'faza', 'posilek', 'godzina', 'kcal', 'bialko_g', 'weglowodany_g', 'tluszcz_g', 'bialko_proc', 'weglowodany_proc', 'tluszcz_proc']];
  const n = x => (x == null ? '' : fmt(x, 2));
  for (const v of ['T', 'NT']) for (const p of [0, 1, 2]) {
    const s = dietSummary(p, v), times = v === 'T' ? tBase : tThu;
    const meals = s.meals.slice().sort((a, b) => (times[a.id] || '99') < (times[b.id] || '99') ? -1 : 1);
    for (const m of meals) {
      m.items.forEach((i, k) => items.push([v, p, m.name, times[m.id] || '', k + 1, i.name, qtyLabel(i.label), i.use ? n(i.use.qty) : '', i.use?.unit || '', n(i.kcal), n(i.p), n(i.c), n(i.f)]));
      sum.push([v, p, m.name, times[m.id] || '', n(m.total.kcal), n(m.total.p), n(m.total.c), n(m.total.f), '', '', '']);
    }
    sum.push([v, p, 'RAZEM', '', n(s.total.kcal), n(s.total.p), n(s.total.c), n(s.total.f), n(s.pct.p), n(s.pct.c), n(s.pct.f)]);
  }
  const wk = [['dzien', 'trening', 'wariant', 'kcal_faza0', 'kcal_faza1', 'kcal_faza2']];
  for (const wd of [1, 2, 3, 4, 5, 6, 7]) { const d = dayOf(wd); wk.push([DAYS[wd - 1], sessionLabel(d), d.diet, ...[0, 1, 2].map(p => plan(d.diet, p).total.kcal)]); }
  const opt = [['zamiennik', 'ilosc', 'kcal', 'bialko_g', 'weglowodany_g', 'tluszcz_g']];
  for (const o of dietSummary(0, 'T').optional) opt.push([o.name, qtyLabel(o.label), n(o.kcal), n(o.p), n(o.c), n(o.f)]);
  return { 'dieta_jadlospis.csv': items, 'dieta_podsumowanie.csv': sum, 'dieta_tydzien.csv': wk, 'dieta_zamienniki.csv': opt };
}
function csvBezp() {
  const rows = [['kategoria', ...safety.columns]];
  for (const r of safety.rows) rows.push([r.section, ...safety.columns.map(c => r[c] || '')]);
  return { 'bezpieczenstwo_tabela.csv': rows };
}
const plainFill = t => String(undate(t)).replace(/\{(\w+)(?::(\d+))?\}/g, (m, k, n) => (k === 'private' ? (packFrag('mp-why', n) != null ? undate(packFrag('mp-why', n)) : '[fragment w pakiecie prywatnym]') : amountText(k).text));
function csvMealprep() {
  const EVE = 0;
  const ORDER = [...MP.phases.keys()].filter(i => i !== EVE && MP.phases[i].cards.some(Boolean)).concat(EVE, [...MP.phases.keys()].filter(i => i !== EVE && !MP.phases[i].cards.some(Boolean)));
  const byId = Object.fromEntries(MP.cards.map(c => [c.id, c]));
  const rows = [['pora', 'karta', 'godzina', 'typ', 'lp', 'tekst']];
  for (const pi of ORDER) for (const id of MP.phases[pi].cards) {
    const c = byId[id === null ? 'null' : id] ?? byId[id]; if (!c) continue;
    c.blocks.forEach(b => (b.items ? b.items.forEach((it, i) => rows.push([MP.phases[pi].title, c.title, c.time || '', b.type === 'check' ? 'lista' : 'krok', i + 1, plainFill(it)]))
      : rows.push([MP.phases[pi].title, c.title, c.time || '', b.type === 'safe' ? 'bezpieczeństwo' : b.type === 'crit' ? 'krytyczne' : 'uwaga', '', plainFill(b.text)])));
  }
  const am = [['produkt', 'T_faza0', 'T_faza1', 'T_faza2', 'NT_faza0', 'NT_faza1', 'NT_faza2']];
  for (const k of MP.params.filter(x => catalogById[x])) { const a = amountsOf(k); am.push([prodName(k), ...['T0', 'T1', 'T2', 'NT0', 'NT1', 'NT2'].map(x => (a[x] ? `${fmt(a[x].q, 2)}${a[x].u}` : ''))]); }
  return { 'mealprep_karty.csv': rows, 'mealprep_ilosci.csv': am };
}
function csvCare(care, info) {
  const zero = SRC.phases.zero || SRC.phases.start, SL = slotLabels();
  const prod = Object.fromEntries(care.products.map(p => [p.id, p]));
  const bounds = [...new Set([zero, ...care.steps.flatMap(s => [s.from, s.until && addDaysISO(s.until, 1)]).filter(Boolean).filter(d => d > zero)])].sort();
  const stageOf = d => { let k = 0; bounds.forEach((b, i) => { if (d >= b) k = i + 1; }); return k; };
  const rng = s => [s.from ? stageOf(s.from) : 1, s.until ? stageOf(s.until) : bounds.length];
  const steps = care.steps.slice().sort((a, b) => PORY.findIndex(p => p.id === a.pora) - PORY.findIndex(p => p.id === b.pora) || (a.order ?? 0) - (b.order ?? 0));
  const rows = [['pora', 'grupa', 'lp', 'krok', 'produkt', 'dni_tygodnia', 'cykl', 'doraznie', 'etap_od', 'etap_do', 'przypiety_do', 'ostrzezenie', 'odczekaj_min']];
  steps.forEach((s, i) => { const [a, b] = rng(s);
    rows.push([PORY.find(p => p.id === s.pora).label, s.group || '', i + 1, s.text, s.product ? prod[s.product]?.name || s.product : '', !s.days?.length || s.days.length === 7 ? 'codziennie' : s.days.map(d => DAYS_SHORT[d - 1]).join(', '),
      s.cycle ? `${s.cycle.on} dni tak / ${s.cycle.off} przerwy` : '', s.asNeeded ? 'tak' : '', a, b, s.slot ? SL[s.slot] || '' : '', s.warn || '', s.wait || '']); });
  const pr = [['obszar', 'produkt', 'status', 'uwagi', 'uzycie']];
  for (const [a, label] of AREAS) for (const p of care.products.filter(x => x.area === a).sort((x, y) => (x.order ?? 0) - (y.order ?? 0)))
    pr.push([label, p.name, STATUS[p.status] || p.status || '', p.note || '', steps.filter(s => s.product === p.id).map(s => `${PORY.find(x => x.id === s.pora).label}: ${s.text}`).join(' | ')]);
  const st = [['etap', 'poczatek', 'dlugosc']];
  (info?.stages || []).forEach(s => st.push([s.i, s.label, s.len]));
  return { 'pielegnacja_kroki.csv': rows, 'pielegnacja_produkty.csv': pr, 'pielegnacja_etapy.csv': st };
}

function csvSupp(priv) {
  const rows = doseRows(priv);
  const d = [['godzina', 'sytuacja', 'preparat', 'postac', 'dawka', 'dni_tygodnia', 'okres', 'dlugosc', 'uwagi', 'prywatna']];
  for (const r of rows.slice().sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0)))
    d.push([r.time, r.situation || '', r.name, r.form, r.label, allDays(r.weekdays) ? 'codziennie' : r.weekdays.map(w => DAYS_SHORT[w - 1]).join(', '), r.period?.text || 'stale', r.period ? periodLen(r) : '', r.note, r.priv ? 'tak' : '']);
  const ids = [...Object.keys(SP.supplements), ...new Set(rows.filter(r => r.priv).map(r => r.id))];
  const w = [['preparat', ...DAYS_SHORT]];
  for (const id of ids) { const rs = rows.filter(r => r.id === id);
    w.push([rs[0].name, ...[1, 2, 3, 4, 5, 6, 7].map(wd => [...new Set(rs.filter(r => r.weekdays.includes(wd)).map(r => `${r.time}${r.period ? ' (okresowo)' : ''}`))].join(' | '))]); }
  return { 'suplementacja_dawki.csv': d, 'suplementacja_tydzien.csv': w };
}

window.DOC = {
  dateHits,
  csv(name, payload, info) {
    PACK = name === 'mealprep' ? payload : PACK;
    return { trening: csvTrening, dieta: csvDieta, bezpieczenstwo: csvBezp, mealprep: csvMealprep, pielegnacja: () => csvCare(payload, info), suplementacja: () => csvSupp(payload) }[name]?.() || {};
  },
  build(name, payload) {
    const root = document.getElementById('doc');
    document.documentElement.dataset.doc = name;
    PACK = name === 'rekompozycja' || name === 'mealprep' ? payload || null : null;
    const r = { trening: buildTrening, dieta: buildDieta, rekompozycja: buildRekomp, bezpieczenstwo: buildBezp, mealprep: buildMealprep, pielegnacja: buildCare, suplementacja: buildSupp }[name](root, payload);
    if (name === 'trening') {
      // odwołania do przycisku 🦵 w aplikacji → arkusz w dokumencie
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) if (n.data.includes('(🦵)')) n.data = n.data.replaceAll('(🦵)', '(🦵 arkusz „System kolana”)');
    }
    return { ok: true, info: r || null, text: root.innerText };
  },
};
