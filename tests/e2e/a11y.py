"""Audyt dostępności (axe-core, WCAG 2.1 A/AA) i responsywności: wszystkie widoki i stany interakcji × 390/1280 px × motyw jasny/ciemny.
Argumenty (dowolne, bez nich — wszystko): instrument | horyzont (wygląd, D-125), 390 | 1280, light | dark, np. `python3 tests/e2e/a11y.py horyzont 390`."""
import asyncio, json, os, pathlib, sys, collections, datetime as dt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fixtures
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
AXE = (ROOT / 'node_modules/axe-core/axe.min.js').read_text()
ROUTES = ['#/dzis', '#/kalendarz', '#/kalendarz?m=2027-01', '#/dzis?d=2026-09-29', '#/dzis?d=2026-10-08', '#/dzis?d=2027-01-07', '#/dzis?d=2026-11-04', '#/dzis?d=2026-10-03', '#/dzis?d=2026-09-26', '#/dieta', '#/suplementy', '#/zapasy', '#/mealprep', '#/trening?d=2026-11-30', '#/trening?v=stat',
  '#/trening?v=historia', '#/cfa', '#/cfa?v=harmonogram', '#/cfa?v=kalendarz', '#/cfa?v=log', '#/cfa?v=plan', '#/bezpieczenstwo',
  '#/bezpieczenstwo?m=tabela', '#/bezpieczenstwo?m=poradnik', '#/rekompozycja?s=s6', '#/dane', '#/wiecej',
  '#/dzis?v=pomiary', '#/dzis?v=sprawy', '#/dzis?v=tydzien', '#/dzis?v=tydzien&d=2026-09-25', '#/mealprep?d=2026-10-11', '#/cfa?v=dzien&d=2026-12-25',   # Etapy 1–3 audytu (D-132: pierwszy dzień planu CFA 2027)
  '#/pielegnacja', '#/pielegnacja?v=tydzien', '#/pielegnacja?v=produkty', '#/pielegnacja?v=plan', '#/dzis?d=2026-10-11',   # Pielęgnacja (D-094)
  '#/mpw', '#/mpw?v=harmonogram', '#/mpw?v=kalendarz', '#/mpw?v=log', '#/mpw?v=plan', '#/dzis?d=2026-12-28', '#/dzis?d=2027-03-06',   # MPW (D-095, v8 — D-096; D-123 — z blokami CFA)
  '#/dzis?d=2026-11-28', '#/dzis?d=2026-12-26', '#/dzis?v=tydzien&d=2026-11-28',   # weekendy (D-096)
  '#/dzis?d=2026-10-17', '#/dzis?d=2026-11-23', '#/dzis?d=2026-10-22', '#/dzis?d=2026-10-23', '#/dzis?d=2026-11-03', '#/dzis?d=2026-12-24', '#/dzis?d=2026-12-25',   # D-103: czwartek bez sauny, święta (historia)
  '#/dzis?d=2027-03-22', '#/dzis?d=2027-05-08', '#/dzis?d=2027-06-30', '#/dzis?d=2027-12-31', '#/kalendarz?m=2027-12', '#/cfa?v=plan', '#/cfa?v=kalendarz']   # D-116, D-117: blok dodatkowy i J, 08.05 (bez zjazdu IX), koniec planu
# Stany niewidoczne po samym wejściu na trasę (odhaczone elementy, rozwinięte sekcje, otwarte okno) — wcześniej poza audytem.
OPEN_ALL = "document.querySelectorAll('details').forEach(d => d.open = true)"
STATES = [('#/trening?d=2026-11-30', "document.querySelector('.set:not(.set-h) .set-toggle').click()", 'odhaczona seria'),
  ('#/cfa?v=dzien&d=2026-12-25', "document.querySelector('.cfa-row .set-toggle, .hz-view .hz-row .ck').click()", 'odhaczony blok'),
  ('#/mealprep', "document.querySelector('.prep-list input[type=checkbox]').click()", 'odhaczony krok'),
  ('#/bezpieczenstwo?m=poradnik', OPEN_ALL, 'rozwinięte sekcje'), ('#/rekompozycja', OPEN_ALL, 'rozwinięte sekcje'),
  ('#/dieta', OPEN_ALL, 'rozwinięte posiłki'), ('#/trening?d=2026-11-30', "document.querySelector('.ex-tech').click()", 'okno techniki'),
  ('#/trening', "document.querySelector('.set:not(.set-h) .set-toggle').click()", 'licznik przerwy'),
  ('#/cfa?v=log', "document.querySelector('.cf-kinds .chip-b')?.click()", 'filtr error logu'),
  ('#/zapasy', "document.querySelectorAll('.daycard, .zp-more, .zp-bulk').forEach(d => d.open = true)", 'rozwinięte korekty i szczegóły'),
  ('#/zapasy?s=CRITICAL', None, 'filtr pilnych'), ('#/rekompozycja?q=kreatyna', None, 'wyszukiwanie w planie'),
  ('#/bezpieczenstwo?q=termos', None, 'filtr produktów'), ('#/mealprep', "document.querySelectorAll('details.fold').forEach(d => d.open = true)", 'rozwinięte tabele'),
  # Etapy 1–2 audytu (25.09.2026): minione punkty dnia, minione dni harmonogramu, komunikat po akcji, filtr zakupów, błąd w oknie (na końcu — okno zostaje otwarte)
  ('#/dzis', "document.querySelector('.dz-past > summary')?.click()", 'minione punkty'),
  ('#/cfa?v=harmonogram', "document.querySelector('.cf-past > summary')?.click()", 'minione dni'),
  ('#/zapasy', "document.querySelector('.zp-pack').click()", 'komunikat po akcji'), ('#/zapasy?s=shop', None, 'filtr „Do zakupów”'),
  ('#/cfa?v=dzien&d=2026-12-25', "document.querySelector('.cf-task summary, .hz-view .hz-row-b').click()", 'zadania bloku CFA (D-116; D-123 — wskazówka, kryterium, odsyłacze)'),
  ('#/dzis', "document.querySelector('.side-search, .gs-open')?.click() || document.dispatchEvent(new KeyboardEvent('keydown', { key: '/' })); setTimeout(() => { const i = document.querySelector('.gs-input'); i.value = 'kefir'; i.dispatchEvent(new Event('input')); }, 50)", 'wyszukiwanie'),
  ('#/zapasy', "document.querySelector('dialog')?.remove(); document.querySelectorAll('.zp-act')[2].click(); const t = document.querySelector('dialog textarea'); t.value = 'banan 1,2 kg\\nczekolada 1'; [...document.querySelectorAll('dialog button')].find(b => b.textContent.includes('Sprawdź')).click()", 'podgląd paragonu'),
  ('#/zapasy', "document.querySelector('dialog')?.remove(); document.querySelectorAll('.zp-act')[1].click(); document.querySelector('dialog .sheet-body > button.primary').click()", 'błąd w oknie „Dodaj”'),
  ('#/pielegnacja', "document.querySelector('dialog')?.remove(); document.querySelector('.pg-check input').click()", 'odhaczony krok pielęgnacji'),
  ('#/pielegnacja', "document.querySelector('.pg-wait').click()", 'licznik „odczekaj”'),
  ('#/pielegnacja?v=plan', "document.querySelector('.pg-edit').click()", 'okno edycji kroku'),
  ('#/pielegnacja?v=produkty', "document.querySelector('dialog')?.remove(); document.querySelector('.pg-prod-card button').click()", 'okno edycji produktu'),
  ('#/mpw?v=dzien&d=2026-12-28', "document.querySelector('.cfa-row .set-toggle, .hz-view .hz-row .ck').click(); document.querySelector('.cf-task summary, .hz-view .hz-row-b').click()", 'odhaczony blok MPW i zadania'),
  ('#/dzis?d=2026-12-28', "document.querySelector('.dz-mpw .set-toggle, .hz-next .ck[data-domain=mpw]').click()", 'odhaczony blok MPW w „Dziś”')]
# D-126: stany układu „Horyzontu” (skala dnia, podgląd innego punktu z linii, rozwinięte wiersze) — poza obecnym wyglądem
HZ_STATES = [('#/dzis?s=dzien', None, 'skala „Dzień”'), ('#/dzis', "document.getElementById('hz-rail').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))", 'podgląd następnego punktu'),
  ('#/dzis', "document.querySelectorAll('.hz-next [aria-expanded=false]').forEach((e, i) => { if (i < 6) e.click(); })", 'rozwinięte wiersze planu'), ('#/dzis?s=dzien', "document.querySelector('.hz-next .ck[data-domain=care]').click()", 'odhaczona dawka w planie dnia'),
  # D-128: Nauka — zaległe i okno nadrabiania, praca dyplomowa, edycja wpisu, minione tygodnie, skupienie
  ('#/praca', None, 'praca dyplomowa'), ('#/cfa?v=dzien&d=2026-12-27', "document.querySelectorAll('.hz-view [aria-expanded=false]').forEach(e => e.click())", 'rozwinięte bloki dnia'),
  ('#/mpw?v=fokus&d=2026-12-28', None, 'skupienie nauki'), ('#/mpw?v=fokus&d=2027-02-19', None, 'skupienie bez bloków'),
  ('#/mpw?v=log', "(() => { const f = document.querySelector('.hz-form'); f.querySelector('input:not([type=date])').value = '[TEST] temat'; f.querySelector('.is-main').click(); })()", 'wpis dziennika błędów'),
  ('#/mpw?v=log', "document.querySelector('.hz-err .hz-btn').click()", 'edycja wpisu'), ('#/mpw?v=zalegle', "[...document.querySelectorAll('.hz-view .hz-btn')].find(b => b.textContent.includes('Plan nadrabiania'))?.click()", 'zaległe'),
  # D-129: Trening i grupa Dieta — skupienie, statystyki, historia, lista zakupów, tryb gotowania, podgląd innego planu
  ('#/trening?v=stat', None, 'statystyki'), ('#/trening?v=historia', None, 'historia'), ('#/trening?v=fokus', None, 'skupienie treningu'), ('#/zapasy?a=zakupy', None, 'lista zakupów'), ('#/zapasy', "document.querySelectorAll('.hz-zp .hz-exp').forEach((e, i) => { if (i < 3) e.click(); })", 'szczegóły pozycji'),
  ('#/dzis?v=tydzien', None, 'tydzień'), ('#/dzis?v=rok', None, 'rok'), ('#/stojak', None, 'widok na stojak'),   # D-130
  ('#/kalendarz?m=2027-01&k=mpw', None, 'kalendarz z jedną dziedziną'), ('#/kalendarz?m=2027-03&d=2027-03-20', None, 'kalendarz, egzamin'),   # D-131
  ('#/wiecej', None, '„Więcej”'), ('#/ustawienia', None, 'Ustawienia'), ('#/pielegnacja?v=tydzien', None, 'tydzień pielęgnacji'), ('#/pielegnacja?v=fokus&p=rano', None, 'tryb rutyny'), ('#/pielegnacja?v=plan', "document.querySelector('.hz-cp .hz-round').click()", 'okno edycji kroku'),
  ('#/bezpieczenstwo?m=tabela', None, 'tabela bezpieczeństwa'), ('#/bezpieczenstwo?m=poradnik&g=3', None, 'rozdział poradnika'), ('#/rekompozycja?s=s9', None, 'sekcja z ćwiczeniami'), ('#/dane', "document.querySelectorAll('main details').forEach(d => { d.open = true; })", 'Dane z rozwiniętą kontrolą stanów'), ('#/rekompozycja?s=s4', None, 'sekcja z dietą'),
  ('#/mealprep?v=fokus', None, 'tryb gotowania'), ('#/mealprep', "document.querySelectorAll('.hz-side2 [aria-expanded=false]').forEach(e => e.click())", 'sprzęt i uzasadnienia'), ('#/dieta?f=2&w=NT', "document.querySelectorAll('.hz-side2 [aria-expanded=false]').forEach(e => e.click())", 'podgląd planu'), ('#/suplementy', "document.querySelector('.is-sup .hz-btn').click(); document.querySelectorAll('.hz-prs [aria-expanded=false]').forEach((e, i) => { if (i < 3) e.click(); })", 'przyjęta pora i preparaty')]
# Stany z przyciskami wcześniejszego układu — w „Horyzoncie” ich odpowiedniki są w HZ_STATES (D-129, D-131)
OLD = {'odhaczona seria', 'odhaczony krok', 'rozwinięte posiłki', 'okno techniki', 'licznik przerwy', 'rozwinięte korekty i szczegóły', 'rozwinięte tabele', 'komunikat po akcji', 'podgląd paragonu', 'błąd w oknie „Dodaj”', 'odhaczony krok pielęgnacji', 'licznik „odczekaj”', 'okno edycji kroku', 'okno edycji produktu'}
BTN = "const btn = (t, r = document) => { const b = [...r.querySelectorAll('main button, dialog button')].find(x => x.textContent.includes(t)); if (!b) throw new Error('brak przycisku ' + t); return b; }; document.querySelector('dialog')?.remove(); "
HZ_STATES += [('#/trening?d=2026-11-30', "document.querySelector('.hz-se .hz-tile').click()", 'seria odhaczona'), ('#/trening', "document.querySelector('.hz-se .hz-tile').click(); document.querySelectorAll('.hz-ex details').forEach(d => { d.open = true; })", 'przerwa i technika'),
  ('#/mealprep', "document.querySelector('.hz-mp .hz-tile').click()", 'krok odhaczony'), ('#/dieta', "document.querySelectorAll('.hz-view [aria-expanded=false]').forEach(e => e.click()); document.querySelectorAll('.hz-view details').forEach(d => { d.open = true; })", 'posiłki rozwinięte'),
  ('#/zapasy', "document.querySelector('#zap-wiecej').open = true; document.querySelector('.hz-zp .hz-exp').click()", 'więcej działań'),
  ('#/zapasy', "{ " + BTN + "btn('Paragon').click(); document.querySelector('dialog textarea').value = 'banan 1,2 kg\\nczekolada 1'; btn('Sprawdź').click(); }", 'paragon'), ('#/zapasy', "{ " + BTN + "btn('Dodaj pozycję').click(); document.querySelector('dialog .sheet-body > button.primary').click(); }", 'błąd w oknie dodawania'),
  ('#/pielegnacja', "{ " + BTN + "document.querySelector('.is-care .hz-tile').click(); }", 'krok pielęgnacji odhaczony'), ('#/pielegnacja', "document.querySelector('.is-care .timer').click()", 'odczekanie'),
  ('#/pielegnacja?v=produkty', "document.querySelector('.hz-cp .hz-round, .hz-cp .hz-btn').click()", 'edycja produktu'), ('#/dzis', "document.querySelector('dialog')?.remove()", 'po zamknięciu okna')]
# Stany zapasów: SYNTETYCZNA kopia (D-065) importowana przed audytem — statusy, paski zapasu, „Do kupienia”, ostrzeżenia w Diecie
SYN = fixtures.write(fixtures.synthetic_zapasy(dt.date(2026, 9, 27))[0], 'zapasy_syntetyczne.json')
CARE = fixtures.write(fixtures.synthetic_care_plan(), 'pielegnacja_syntetyczna.json')   # D-094: plan pielęgnacji z tekstami zastępczymi
# Stały zegar: „dziś” ma trening (licznik przerwy) i zaległe bloki CFA i MPW — widoki zależne od daty są audytowane zawsze
CLOCK = dt.datetime(2026, 11, 30, 10, 0, tzinfo=dt.timezone(dt.timedelta(hours=1)))   # poniedziałek 30.11 — UPPER 1, Faza 0 (D-121)
ARGS = set(sys.argv[1:])
pick = lambda all_: [x for x in all_ if str(x) in ARGS] or list(all_)
async def main():
  found = collections.defaultdict(set); overflow = []
  async with async_playwright() as pw:
    b = await pw.chromium.launch()
    for look, w, scheme in [(k, w, s) for k in pick(('instrument', 'horyzont')) for w in pick((390, 1280)) for s in pick(('light', 'dark'))]:
        ctx = await b.new_context(viewport={'width': w, 'height': 844}, color_scheme=scheme, timezone_id='Europe/Warsaw')
        await ctx.clock.install(time=CLOCK)
        # motyw jawnie: 'dark' | 'light' (domyślny jest ciemny — bez tego oba przebiegi sprawdzałyby ten sam motyw)
        await ctx.add_init_script(f"localStorage.setItem('p2027.theme', '{scheme}'); localStorage.setItem('p2027.look', '{look}')")
        pg = await ctx.new_page()
        await pg.goto((ROOT / 'dist/single/2027.html').as_uri() + '#/dane'); await pg.wait_for_selector('text=Stan zapisu')
        await pg.set_input_files('input[type=file]', str(SYN)); await pg.wait_for_selector('dialog[open]')
        await pg.click('dialog >> text=Scal dane'); await pg.wait_for_selector('text=Zaimportowano')
        await pg.set_input_files('input[type=file]', str(CARE)); await pg.wait_for_selector('dialog[open]')
        await pg.click('dialog >> text=Scal dane'); await pg.wait_for_timeout(600)
        for r, action, label in [(r, None, '') for r in ROUTES] + (HZ_STATES + [x for x in STATES if x[2] not in OLD] if look == 'horyzont' else STATES):
          await pg.goto((ROOT / 'dist/single/2027.html').as_uri() + r); await pg.wait_for_timeout(350)
          if action: await pg.evaluate(action); await pg.wait_for_timeout(400)
          # koniec animacji czasowych (przejście między ekranami, wejście okna — D-110); bez nieskończonych i sterowanych przewijaniem
          await pg.wait_for_function("document.getAnimations().every(a => a.playState !== 'running' || a.timeline !== document.timeline || a.effect?.getComputedTiming().iterations === Infinity)", timeout=15000)
          if label: r = f'{r} [{label}]'
          sw = await pg.evaluate('document.documentElement.scrollWidth')
          if sw > w: overflow.append(f'{look} {w}/{scheme} {r}: {sw}px')
          await pg.add_script_tag(content=AXE)
          res = await pg.evaluate("axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa']}, resultTypes: ['violations']})")
          for v in res['violations']:
            for n in v['nodes'][:3]:
              found[(v['id'], v['impact'])].add(f"{look} {w}/{scheme} {r} :: {n['target'][0][:60]}")
        await ctx.close()
    await b.close()
  print('PRZELEWANIE:', overflow or 'brak')
  for (vid, imp), where in sorted(found.items(), key=lambda x: x[0][0]):
    print(f'\n[{imp}] {vid} — {len(where)} miejsc'); [print('   ', x) for x in sorted(where)[:6]]
  print('\nNARUSZEŃ (typów):', len(found))
  sys.exit(1 if found or overflow else 0)
if __name__ == "__main__":
    asyncio.run(main())
