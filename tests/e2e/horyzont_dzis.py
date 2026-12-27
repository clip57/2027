"""D-126 „Horyzont”, etap 2: „Dziś” (scena, panel „Teraz”, skale, plan dnia) i dolny pasek z kapsułą „Dziś” — działanie, zapisy, dostępność, kontrast z pikseli.
Uruchomienie: python3 tests/e2e/horyzont_dzis.py [zapisy] [skale] [pasek] [pielegnacja] [obecny] [jezyk] [kontrast-390] [kontrast-1280]   (bez argumentów — wszystkie; po trzy przeglądarki naraz)
albo `webkit` — zapisy, skale i pasek w silniku Safari. Dane syntetyczne; treść bloków porównywana z plikami planu, nie wpisana w test."""
import asyncio, json, re, sys
from horyzont import ROOT, URL, at, boot, contrast, ok, results, wait
from playwright.async_api import async_playwright

EV = """t => new Promise(r => { const q = indexedDB.open('p2027'); q.onsuccess = () => { const c = q.result.transaction('events').objectStore('events').getAll();
  c.onsuccess = () => { q.result.close(); r(c.result.filter(e => e.t === t).sort((a, b) => (a.hlc < b.hlc ? -1 : 1)).map(e => e.d)); }; }; })"""
PLAN = {k: {(b['data'], b['blok']): b for b in json.loads((ROOT / f'src/data/{k}.json').read_text())['D']['bloki']} for k in ('mpw', 'cfa')}
CAP = "(() => { const c = document.querySelector('.tabs .hz-cap'); if (!c) return null; return [c.querySelector('b').textContent, c.querySelector('i').textContent, c.getAttribute('aria-label'), c.getAttribute('aria-current'), c.dataset.domain, c.offsetParent !== null]; })()"
async def text(pg, sel): return re.sub(r'\s+', ' ', await pg.locator(sel).first.text_content()).strip()
async def go(pg, route, sel='.hz-scene'): await pg.goto(URL + '#/' + route); await pg.wait_for_selector(sel)
async def clock(pg, d, h, m, route='dzis', sel='.hz-scene'):
    """Inna pora: ustawienie zegara i ponowne wejście w widok (jak otwarcie aplikacji o tej godzinie)."""
    await pg.clock.set_system_time(at(*d, h, m)); await pg.goto(URL + '#/wiecej'); await pg.wait_for_selector('.more-list, .hz-wg'); await go(pg, route, sel)

async def run_zapisy(pw, w, engine='chromium'):
    """Panel „Teraz”: pełne parametry bloku, dawki, seria i krok — zapis tym samym zdarzeniem co w modułach, cofnięcie, następny punkt po upływie czasu."""
    tag = f'zapisy {w} px {engine}'; D = (2027, 1, 12); q = PLAN['mpw'][('2027-01-12', 'Q')]
    b, pg, errs = await boot(pw, w, 'dark', at(*D, 16, 52), engine=engine); await go(pg, 'dzis'); await pg.wait_for_selector('.hz-task')
    now = await text(pg, '#hz-now'); pages = re.search(r's\. ([\d–, ]*\d)', q['do_przeczytania']).group(1)
    ok(await text(pg, '#hz-now h2') == q['temat'], f'{tag}: tytuł panelu to temat trwającego bloku')
    ok(pages in now and f"nr {q['nr']} z {len(PLAN['mpw'])}" in now and f"lektura, {q['liczba_stron']} stron" in now, f'{tag}: strony z planu dużym pismem ({pages}), numer bloku, tryb i liczba stron')
    ok(q['zadania'] in now and 'pkt 1 Środki pieniężne (s. 390)' in now, f'{tag}: zadania i „Co czytasz” z przepisami bez otwierania szczegółów')
    more = pg.locator('#hz-now details, #hz-now [aria-controls]').first
    if w < 1000: await pg.get_by_text('Wskazówka, kryterium, materiały').click()
    full = await text(pg, '#hz-now'); ok(q['kryterium_ukonczenia'] in full and 'Zakres KNF' in full and 'Wraca do' in full, f'{tag}: wskazówka, kryterium, zakres KNF i powroty w panelu')
    n0 = len(await pg.evaluate(EV, 'mpw.done')); await pg.get_by_role('button', name='Blok wykonany').click(); await pg.wait_for_selector('#hz-now.is-done'); e = await pg.evaluate(EV, 'mpw.done')
    ok(len(e) == n0 + 1 and e[-1]['block'] == q['nr'] and e[-1]['done'] is True and e[-1]['plan'] == 4, f'{tag}: „Blok wykonany” zapisuje mpw.done z wersją planu ({e[-1]})')
    ok(await pg.locator('.hz-tw.is-now, .hz-tw.is-done').count() >= 1 and await pg.locator('.hz-arc-c[aria-label="Bloki MPW: 1 z 6"]').count() == 1, f'{tag}: postęp w liczbach dnia: 1 z 6')
    await pg.locator('.toast').get_by_role('button', name=re.compile('^Cofnij')).click(); await pg.wait_for_selector('#hz-now:not(.is-done)'); e = await pg.evaluate(EV, 'mpw.done'); ok(e[-1]['done'] is False, f'{tag}: „Cofnij” z komunikatu zapisuje cofnięcie')
    # Dawki okna przy bloku: nazwa raz, odhaczenie przez `setting`
    d0 = pg.locator('#hz-now .ck').first; name = await d0.get_attribute('aria-label'); await d0.click(); await pg.wait_for_selector('#hz-now .ck[aria-pressed="true"]'); s = [x for x in await pg.evaluate(EV, 'setting') if x['key'].startswith('supp.dose:2027-01-12')]
    ok(len(s) == 1 and s[0]['value'], f'{tag}: dawka odhaczona zdarzeniem setting supp.dose ({name})')
    box = await d0.bounding_box(); ok(box['width'] >= 44 and box['height'] >= 44, f'{tag}: pole dawki ≥ 44 px ({box["width"]:.0f}×{box["height"]:.0f})')
    # Koniec bloku: panel przechodzi do następnego punktu bez przeładowania
    await pg.clock.set_system_time(at(*D, 17, 40)); await pg.clock.run_for(31000); await pg.wait_for_function(f"document.querySelector('#hz-now h2')?.textContent !== {json.dumps(q['temat'])}")
    ok(True, f'{tag}: po końcu bloku panel sam pokazuje następny punkt ({await text(pg, "#hz-now h2")})')
    # Trening: wartości, seria, następna seria, korekta z klawiatury
    await clock(pg, D, 18, 25); await pg.wait_for_selector('.hz-num-in'); t0 = await text(pg, '#hz-now'); ok('Ćwiczenie 1 z 5, seria 1 z 3' in t0 and 'RIR' in t0 and 'Przerwa' in t0 and 'Cel 10–12' in t0, f'{tag}: ćwiczenie z numerem serii, celem, RIR i przerwą')
    kg, reps = pg.locator('.hz-num-in').nth(0), pg.locator('.hz-num-in').nth(1); ok(await kg.input_value() == '' and not [x for x in await pg.evaluate(EV, 'train.set')], f'{tag}: bez zapisanych sesji pola są puste, nic nie zapisane')
    await kg.fill('62,5'); await reps.fill('11'); await reps.press('Tab'); await pg.get_by_role('button', name='Ciężar: więcej').click(); await pg.get_by_role('button', name='Seria wykonana').click()
    await pg.wait_for_function("document.querySelector('#hz-now').textContent.includes('seria 2 z 3')"); e = await pg.evaluate(EV, 'train.set'); vals = {k: v for x in e for k, v in x.items() if k in ('kg', 'reps', 'done') and v is not None}
    ok(vals == {'kg': 65, 'reps': 11, 'done': True} and all(x['set'] == 1 for x in e), f'{tag}: „Seria wykonana” zapisuje ciężar, powtórzenia i wykonanie serii 1 ({vals})')
    ok(await pg.locator('.hz-num-in').nth(0).input_value() == '65', f'{tag}: następna seria podpowiada wartości poprzedniej')
    ok(await pg.locator('.hz-arc-c[aria-label="Serie: 1 z 15"]').count() == 1, f'{tag}: serie w liczbach dnia: 1 z 15')
    # Meal prep: krok
    await clock(pg, D, 7, 30); await pg.wait_for_selector('.hz-step'); s1 = await text(pg, '.hz-step'); await pg.get_by_role('button', name='Krok wykonany').click()
    await pg.wait_for_function("p => document.querySelector('.hz-step')?.textContent.replace(/\\s+/g, ' ').trim() !== p", arg=s1); ok(len(await pg.evaluate(EV, 'prep.step')) == 1, f'{tag}: „Krok wykonany” zapisuje prep.step i pokazuje następny krok')
    # D-133: blok z kilkoma aktami — każdy akt ze swoimi stronami, wskazówka ze zmianami w przepisach
    z = next(x for x in PLAN['mpw'].values() if x['id'] == 'M283'); zd = tuple(int(x) for x in z['data'].split('-')); zh, zm = (int(x) for x in z['godz'][:5].split(':'))
    await clock(pg, zd, zh, zm + 5); await pg.wait_for_selector('.hz-task'); zt = await text(pg, '#hz-now'); acts = [x.rsplit(', s. ', 1) for x in z['do_przeczytania'].split('; ')]
    ok(z['temat'] in zt and len(acts) == 4 and all(a in zt and p in zt for a, p in acts) and 'Zmiana w przepisach' in zt and 'W zbiorze aktów' not in zt, f'{tag}: cztery akty ze stronami i zmiany w przepisach w szczegółach bloku ({z["id"]})')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_skale(pw, w, engine='chromium'):
    """Skale czasu, linia dnia z klawiatury i dotyku, dni przeszłe, przyszłe i poza planem, wiersze planu, ukrywanie kart."""
    tag = f'skale {w} px {engine}'; D = (2027, 1, 12); b, pg, errs = await boot(pw, w, 'light', at(*D, 16, 52), engine=engine); await go(pg, 'dzis')
    nav = pg.get_by_role('navigation', name='Skala czasu'); ok(await nav.locator('a').all_text_contents() == ['Teraz', 'Dzień', 'Tydzień', 'Rok'] and await nav.locator('[aria-current=page]').text_content() == 'Teraz', f'{tag}: cztery skale, bieżąca „Teraz”')
    rail = pg.get_by_role('slider', name='Punkt dnia'); v0 = await rail.get_attribute('aria-valuetext'); await rail.focus(); await pg.keyboard.press('ArrowRight'); await pg.wait_for_selector('.hz-back')
    v1 = await rail.get_attribute('aria-valuetext'); ok(v0 != v1 and pg.url.endswith('#/dzis') and await pg.evaluate("document.activeElement.id === 'hz-rail'"), f'{tag}: strzałka pokazuje następny punkt dnia (nie zmienia daty), fokus zostaje na linii ({v0} → {v1})')
    ok(await pg.locator('#hz-now .hz-btn.is-main').count() == 0 or 'Wróć do teraz' in await text(pg, '.hz-back'), f'{tag}: przycisk powrotu do bieżącej godziny'); await pg.keyboard.press('Home'); await pg.wait_for_timeout(120); await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(200)
    ok(pg.url.endswith('#/dzis') and 'Wtorek' in await text(pg, 'h1'), f'{tag}: strzałka na początku linii nie przechodzi do innego dnia')
    await pg.locator('.hz-back').click(); await pg.wait_for_selector('.hz-back', state='detached'); ok(await rail.get_attribute('aria-valuetext') == v0, f'{tag}: powrót do „teraz”')
    x = pg.locator('.hz-next .hz-row').nth(0); ok(await pg.locator('.hz-next .hz-row').count() >= 8, f'{tag}: „Dalej” ma resztę dnia ({await pg.locator(".hz-next .hz-row").count()} wierszy)')
    # D-041/D-064: nazwy dawek tylko w planie dnia — nie powtarzają się poza nim
    side = await text(pg, '.hz-side'); names = [re.sub(r'\s+', ' ', t).strip() for t in await pg.locator('#hz-now .ck + span, #hz-now .hz-dose-n').all_text_contents()]; ok(not [t for t in names if len(t) > 3 and t in side], f'{tag}: nazwy dawek nie powtarzają się w kolumnie liczb ({names})')
    await nav.get_by_role('link', name='Dzień', exact=True).click(); await pg.wait_for_selector('.hz-scene.is-day'); rows = await pg.locator('.hz-next .hz-row').count(); blocks = [k for k in PLAN['mpw'] if k[0] == '2027-01-12'] + [k for k in PLAN['cfa'] if k[0] == '2027-01-12']
    letters = [t.strip() for t in await pg.locator('.hz-next .hz-tile').all_text_contents()]; ok(rows > 25 and all(k[1] in letters for k in blocks), f'{tag}: skala „Dzień” ma cały plan ({rows} wierszy, bloki {[k[1] for k in blocks]})')
    day = await text(pg, '.hz-next'); ok(all(re.sub(r'\s+', ' ', PLAN['mpw'][k]['temat']) in day for k in blocks if k in PLAN['mpw']), f'{tag}: tematy wszystkich bloków MPW dnia')
    row = pg.locator('.hz-next .hz-row', has=pg.locator('.hz-tile', has_text=re.compile('^N$'))).first; t = row.locator('.hz-tile'); await t.click(); await pg.wait_for_function("document.querySelectorAll('.hz-next .hz-tile[aria-pressed=\"true\"]').length === 1"); e = (await pg.evaluate(EV, 'mpw.done'))[-1]
    ok(e['block'] == PLAN['mpw'][('2027-01-12', 'N')]['nr'] and e['done'], f'{tag}: odhaczenie bloku z wiersza planu')
    await go(pg, 'dzis?d=2027-01-11'); await pg.wait_for_function("document.querySelector('h1').textContent.includes('Poniedziałek')"); ok('Podsumowanie dnia' in await text(pg, '.hz-scene') and await pg.locator('.hz-next .hz-tile.ck').count() > 5, f'{tag}: dzień miniony — podsumowanie i odhaczanie')
    await go(pg, 'dzis?d=2027-01-16'); await pg.wait_for_function("document.querySelector('h1').textContent.includes('Sobota')"); ok(await pg.locator('.hz-next .hz-tile.ck:not([data-domain=mpw], [data-domain=cfa])').count() == 0 and await pg.locator('.hz-next .hz-tile.ck').count() == 9 and await pg.locator('.hz-next .hz-row').count() > 20, f'{tag}: dzień przyszły — pełny plan; z wyprzedzeniem można odhaczyć tylko bloki nauki, jak w module')
    await pg.get_by_role('link', name='Następny dzień').click(); await pg.wait_for_function("document.querySelector('h1').textContent.includes('Niedziela')"); await pg.keyboard.press('ArrowLeft'); await pg.wait_for_function("document.querySelector('h1').textContent.includes('Sobota')"); ok(True, f'{tag}: przyciski i strzałki klawiatury zmieniają dzień')
    for d in ('2026-11-20', '2028-01-03'): await go(pg, f'dzis?d={d}'); await pg.wait_for_selector('.dz-outside'); ok('Poza planem' in await text(pg, '.hz-below') and await pg.locator('.hz-row').count() == 0, f'{tag}: {d} poza planem, bez planu dnia')
    await go(pg, 'dzis?v=tydzien', '.hz-tds'); ok(await pg.locator('.hz-scales [aria-current=page]').text_content() == 'Tydzień', f'{tag}: tydzień z tym samym przełącznikiem skal')
    await pg.locator('.hz-scales a', has_text='Rok').click(); await pg.wait_for_selector('.hz-yr'); ok(await pg.locator('.hz-scales [aria-current=page]').text_content() == 'Rok', f'{tag}: rok z tym samym przełącznikiem skal')
    await pg.evaluate("localStorage.setItem('p2027.cards', 'inv,plan,act,supp')"); await go(pg, 'dzis'); s = await text(pg, '.hz-side'); ok('Zapasy' not in [t.strip() for t in await pg.locator('.hz-side h2').all_text_contents()] and 'Plany nauki' not in s and 'Aktywność' not in s and await pg.locator('.hz-arc-c[aria-label^="Dawki"]').count() == 0, f'{tag}: karty ukryte w Ustawieniach nie są pokazywane')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_pasek(pw, engine='chromium'):
    """Dolny pasek na telefonie: kapsuła (data w „Dziś”, punkt planu gdzie indziej), „Nauka” dla obu planów, własny wybór zakładek, pigułka bez powtórzeń."""
    tag = f'pasek 390 px {engine}'; b, pg, errs = await boot(pw, 390, 'dark', at(2027, 1, 12, 16, 52), engine=engine); await go(pg, 'dzis')
    c = await pg.evaluate(CAP); ok(c[:2] == ['Dziś', 'wt 12.01'] and c[3] == 'page' and c[5], f'{tag}: w „Dziś” kapsuła z datą ({c})')
    ok([t.strip() for t in await pg.locator('.tabs > a:not(.hz-cap)').all_text_contents()] == ['Dieta', 'Trening', 'Nauka', 'Więcej'], f'{tag}: Dieta, Trening, Nauka, Więcej')
    await go(pg, 'dieta', '.hz-mh'); c = await pg.evaluate(CAP); ok(c[:2] == ['MPW Q', 'do 17:33'] and c[2].startswith('MPW Q do 17:33') and c[3] is None and c[4] == 'mpw', f'{tag}: w innym module bieżący punkt planu ({c})')
    ok(await pg.locator('.lv:visible').count() == 0, f'{tag}: pigułka „na żywo” nie powtarza punktu planu')
    ring = "document.querySelector('.hz-cap circle.is-on').getAttribute('stroke-dasharray').split(' ').map(Number)"; a = await pg.evaluate(ring); await pg.clock.set_system_time(at(2027, 1, 12, 17, 20)); await pg.clock.run_for(31000); z = await pg.evaluate(ring)
    ok(abs(a[0] / a[1] - 12 / 53) < .03 and abs(z[0] / z[1] - 40 / 53) < .04, f'{tag}: pierścień pokazuje upływ bloku i rośnie z zegarem ({a[0] / a[1]:.2f} → {z[0] / z[1]:.2f})')
    await pg.clock.set_system_time(at(2027, 1, 12, 18, 25)); await pg.clock.run_for(31000); c = await pg.evaluate(CAP); ok(c[0] == 'Trening' and c[1] == 'do 19:35', f'{tag}: po zmianie punktu kapsuła zmienia się sama ({c[:2]})')
    for r in ('mpw', 'cfa'):
        await go(pg, r, '.hz-mh'); cur = [t.strip() for t in await pg.locator('.tabs a[aria-current=page]').all_text_contents()]; sw = await pg.locator('nav[aria-label="Plan nauki"] [aria-current=page]').text_content(); ok(cur == ['Nauka'] and sw == r.upper(), f'{tag}: {r} — bieżąca „Nauka”, przełącznik planu na {sw}')
    await pg.locator('nav[aria-label="Plan nauki"] a', has_text='MPW').click(); await wait(pg, "location.hash === '#/mpw'"); ok(True, f'{tag}: przejście między planami z nagłówka')
    small = await pg.evaluate("[...document.querySelectorAll('.tabs a')].filter(a => { const r = a.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length"); cut = await pg.evaluate("[...document.querySelectorAll('.tabs a, .tabs a span, .tabs b')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent)")
    ok(not small and not cut, f'{tag}: pola ≥ 44 px, podpisy w całości ({cut})')
    long = []
    for h, m in ((7, 5), (7, 30), (9, 3), (9, 30), (11, 5), (12, 0), (13, 20), (14, 10), (16, 30), (17, 40), (18, 5), (19, 50), (20, 17), (20, 40), (20, 55), (21, 55), (23, 30)):
        await pg.clock.set_system_time(at(2027, 1, 12, h, m)); await pg.clock.run_for(31000); x = await pg.evaluate("(() => { const b = document.querySelector('.hz-cap b'); return [b.textContent, b.scrollWidth > b.clientWidth]; })()"); long += [x[0]] if x[1] else []
    ok(not long, f'{tag}: nazwy punktów całego dnia mieszczą się w kapsule ({long})')
    await pg.locator('.hz-cap').click(); await wait(pg, "() => location.hash === '#/dzis'"); await pg.wait_for_selector('.hz-scene'); ok(await pg.evaluate("location.hash") == '#/dzis', f'{tag}: kapsuła prowadzi do „Dziś”')
    await pg.evaluate("localStorage.setItem('p2027.tabs', 'dzis,cfa,mpw,zapasy')"); await go(pg, 'mpw', '.hz-mh'); ok([t.strip() for t in await pg.locator('.tabs > a:not(.hz-cap)').all_text_contents()] == ['CFA', 'MPW', 'Zapasy', 'Więcej'] and await pg.locator('.hz-cap').count() == 1, f'{tag}: własne zakładki z Ustawień bez zmian nazw')
    await pg.evaluate("localStorage.setItem('p2027.tabs', 'dieta,cfa,mpw,zapasy')"); await go(pg, 'cfa', '.hz-mh'); await pg.goto(URL + '#/dieta'); await pg.wait_for_selector('.hz-mh'); ok(await pg.locator('.hz-cap').count() == 0 and await pg.locator('.tabs > a').count() == 5, f'{tag}: bez „Dziś” w pasku nie ma kapsuły')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_pielegnacja(pw):
    """D-138: krok pielęgnacji przypięty do 22:00 widoczny w wierszu bloku nauki i w panelu bloku; nowe godziny mycia i drugiej części poranka."""
    from hz_seed import SEED
    tag = 'pielęgnacja 390 px'; b, pg, errs = await boot(pw, 390, 'dark', at(2027, 2, 2, 20, 30))
    for i, (order, slot) in enumerate(((1, 'slot.2200'), (2, 'slot.2035'), (3, 'slot.0752')), 1):
        await pg.evaluate(SEED, [{'id': f'care-t{i}', 'hlc': f'1790000000000:{i:04d}:seeddevice', 'dev': 'seeddevice', 't': 'care.def', 'v': 1, 'at': '2026-12-28T10:00:00.000Z', 'd': {'id': f's.d138-{i}', 'kind': 'step', 'data': {'pora': 'rano' if i == 3 else 'wieczor', 'group': 'Test', 'order': order, 'text': f'[DANE TESTOWE] krok {i}', 'slot': slot}}}])
    await pg.reload(); await go(pg, 'dzis'); await pg.wait_for_selector('#hz-now'); now = await text(pg, '#hz-now')
    ok('mycie głowy' in now and 'do 20:40' in now and '[DANE TESTOWE] krok 2' in now, f'{tag}: 20:30 — mycie do 20:40 z krokiem')
    row = pg.locator('.hz-row[data-domain="cfa"]', has=pg.locator('.hz-row-care')); ok(await row.count() == 1 and '22:00' in await row.first.text_content(), f'{tag}: krok o 22:00 w wierszu bloku nauki')
    await row.first.locator('.hz-row-b').click(); ok('[DANE TESTOWE] krok 1' in await row.first.text_content(), f'{tag}: po rozwinięciu wiersza — treść kroku')
    await clock(pg, (2027, 2, 2), 22, 1); ok('[DANE TESTOWE] krok 1' in await text(pg, '#hz-now'), f'{tag}: 22:01 — krok w panelu bloku')
    await clock(pg, (2027, 2, 2), 7, 55); now = await text(pg, '#hz-now'); ok('część 2' in now and '[DANE TESTOWE] krok 3' in now, f'{tag}: 07:55 — druga część porannej pielęgnacji')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_obecny(pw):
    """Obecny wygląd nie dostaje niczego z układu „Horyzontu”."""
    for w in (390, 1280):
        b, pg, errs = await boot(pw, w, 'dark', at(2027, 1, 12, 16, 52), look='instrument', data=False); left = []
        for r, sel in (('dzis', '.dz-now'), ('dzis?v=tydzien', '.wk-grid'), ('kalendarz', '.kl-head'), ('mpw', '.hero-tr-main')): await go(pg, r, sel); left += [f'{r}: {x}' for x in await pg.evaluate("[...document.querySelectorAll('[class*=\"hz-\"]')].map(e => e.className?.baseVal ?? e.className)")]
        tabs = [t.strip() for t in await pg.locator('.tabs > a').all_text_contents()]; ok(not left and tabs == ['Dziś', 'Dieta', 'Trening', 'MPW', 'Więcej'], f'obecny wygląd {w} px: bez elementów „Horyzontu”, zakładki jak dotąd ({left[:3]} {tabs})'); ok(not errs, f'obecny wygląd {w} px: brak błędów w konsoli ({errs[:2]})'); await b.close()

STATES = [('16:52', 'dzis'), ('16:52', 'dzis?s=dzien'), ('07:30', 'dzis'), ('09:03', 'dzis'), ('12:00', 'dzis?s=dzien'), ('18:07', 'dzis'), ('18:25', 'dzis'), ('20:30', 'dzis?s=dzien'), ('23:20', 'dzis'), ('16:52', 'dzis?d=2027-01-10'), ('16:52', 'dzis?d=2027-01-16'), ('16:52', 'dzis?d=2026-11-20')]
DAYS = [((2027, 1, 14), 15, 40), ((2027, 1, 16), 11, 0), ((2027, 2, 6), 9, 30), ((2027, 2, 13), 8, 20), ((2027, 3, 20), 11, 30), ((2027, 5, 13), 10, 0), ((2027, 6, 21), 10, 0), ((2027, 7, 6), 13, 0)]
# Odmiana rzeczowników przy liczbie (1, 2–4, 5+, po „z”) i brak artefaktów w tekście „Dziś” — różne dni i pory, obie skale
FORMS = [('blok', 'bloki', 'bloków', 'bloku'), ('krok', 'kroki', 'kroków', 'kroku'), ('seria', 'serie', 'serii', 'serii'), ('strona', 'strony', 'stron', 'strony'), ('pytanie', 'pytania', 'pytań', 'pytania'),
         ('zadanie', 'zadania', 'zadań', 'zadania'), ('dawka', 'dawki', 'dawek', 'dawki'), ('pozycja', 'pozycje', 'pozycji', 'pozycji')]
WORD = {f: F for F in FORMS for f in F}; NUM = re.compile(r'(?<![\d,.–/-])(z )?(\d+) (' + '|'.join(sorted(WORD, key=len, reverse=True)) + r')\b')
def plural_errors(t):
    out = []
    for m in NUM.finditer(t):
        k, F = int(m[2]), WORD[m[3]]; want = (F[3] if k == 1 else F[2]) if m[1] else F[0] if k == 1 else F[1] if k % 10 in (2, 3, 4) and k % 100 not in (12, 13, 14) else F[2]
        if m[3] != want: out.append(m[0])
    return out

async def run_jezyk(pw):
    tag = 'język 390 px'; b, pg, errs = await boot(pw, 390, 'dark', at(2027, 1, 12, 16, 52)); bad = []; k = 0
    for d, h, m in [((2026, 12, 23), 9, 20), ((2027, 1, 9), 12, 0), ((2027, 1, 12), 7, 5), ((2027, 1, 12), 16, 52), ((2027, 1, 12), 18, 25), ((2027, 1, 14), 21, 30), ((2027, 2, 13), 8, 20), ((2027, 3, 20), 9, 0), ((2027, 5, 20), 18, 10), ((2027, 6, 21), 10, 0), ((2027, 9, 7), 20, 30)]:
        for r in ('dzis', 'dzis?s=dzien'):
            await clock(pg, d, h, m, r); await pg.wait_for_timeout(150); t = re.sub(r'[\u00a0\u202f]', ' ', await pg.evaluate("document.querySelector('main').innerText")); k += len(t)
            bad += [f'{d} {h}:{m:02d} {r}: „{x}”' for x in plural_errors(t) + re.findall(r'.{0,20}\b(?:null|undefined|NaN|false|true)\b.{0,20}|\[object.{0,20}', t)]
    ok(k > 60000 and not bad, f'{tag}: odmiana przy liczbach i brak artefaktów, {k} znaków w 11 dniach i porach ({bad[:6]})'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_kontrast(pw, w, theme):
    b, pg, errs = await boot(pw, w, theme, at(2027, 1, 12, 16, 52)); bad, n, wide = [], 0, []
    async def one(label):
        nonlocal n
        await pg.evaluate("document.querySelectorAll('.hz-next .hz-row [aria-expanded=\"false\"]').forEach((e, i) => { if (i < 3) e.click(); })"); await pg.wait_for_timeout(200)
        if await pg.evaluate('document.documentElement.scrollWidth > innerWidth'): wide.append(label)
        n += await contrast(pg, label, bad)
    for t, r in STATES: await clock(pg, (2027, 1, 12), *map(int, t.split(':')), r); await one(f'{r} {t}')
    for d, h, m in DAYS: await clock(pg, d, h, m); await one(f'dzis {d[2]:02}.{d[1]:02} {h:02}:{m:02}')
    # Dolny pasek osobno — reszta treści schowana, żeby liczyły się tylko jego podpisy
    if w < 700:
        for t in ('08:20', '16:52', '22:30'):
            for r in ('dzis', 'mpw', 'dieta'): await clock(pg, (2027, 1, 12), *map(int, t.split(':')), r, '.tabs .hz-cap'); n += await contrast(pg, f'pasek {r} {t}', bad, '.main, .lv, .toast, .appbar { display: none !important; } .tabs { display: grid !important; }')
    await b.close(); seen = {}
    for x in bad: seen.setdefault(x.split('[')[-1], []).append(x)
    for v in list(seen.values())[:30]: print('   ', v[0], f'(×{len(v)})' if len(v) > 1 else '')
    ok(not bad, f'„Dziś” {w} px {theme}: kontrast {n} wierszy tekstu z pikseli — poniżej progu: {len(bad)}'); ok(not wide, f'„Dziś” {w} px {theme}: brak przewijania w poziomie ({wide})'); ok(not errs, f'„Dziś” {w} px {theme}: brak błędów w konsoli ({errs[:2]})')

PARTS = {'zapisy': lambda pw: [run_zapisy(pw, 390), run_zapisy(pw, 1280)], 'skale': lambda pw: [run_skale(pw, 390), run_skale(pw, 1280)], 'pasek': lambda pw: [run_pasek(pw)], 'pielegnacja': lambda pw: [run_pielegnacja(pw)], 'obecny': lambda pw: [run_obecny(pw)], 'jezyk': lambda pw: [run_jezyk(pw)],
  'kontrast-390': lambda pw: [run_kontrast(pw, 390, 'dark'), run_kontrast(pw, 390, 'light')], 'kontrast-1280': lambda pw: [run_kontrast(pw, 1280, 'dark'), run_kontrast(pw, 1280, 'light')],
  'webkit': lambda pw: [run_zapisy(pw, 390, 'webkit'), run_skale(pw, 390, 'webkit'), run_pasek(pw, 'webkit'), run_skale(pw, 1280, 'webkit')]}
async def main():
    want = sys.argv[1:] or [k for k in PARTS if k != 'webkit']
    if bad_arg := set(want) - set(PARTS): sys.exit(f'Nieznane części: {sorted(bad_arg)}')
    async with async_playwright() as pw:
        jobs = [j for k in want for j in PARTS[k](pw)]
        for i in range(0, len(jobs), 3): await asyncio.gather(*jobs[i:i + 3])
    bad = [m for c, m in results if not c]
    print(f'\nHoryzont, „Dziś” i pasek: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)

if __name__ == '__main__': asyncio.run(main())
