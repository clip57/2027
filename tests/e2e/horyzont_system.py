"""D-131 „Horyzont”, etap 5: Kalendarz, Pielęgnacja, Więcej, Ustawienia, Bezpieczeństwo, Rekompozycja i Dane — działanie, liczby z danych planu, zapisy te same co w stylu „Poprzedni”.
Uruchomienie: python3 tests/e2e/horyzont_system.py [kalendarz] [pielegnacja] [wiecej] [ustawienia] [bezpieczenstwo] [rekompozycja] [dane]. Wygląd: horyzont_ekrany.py kalendarz pielegnacja wiecej. Dane syntetyczne (plan pielęgnacji: synthetic_care_plan)."""
import asyncio, json, os, re, sys
os.environ.setdefault('LOOK', 'horyzont')
import fixtures
from horyzont import URL, ROOT, at, boot, idle, ok, results
from horyzont_zapasy import evs, go, text, wait
from hz_seed import seed
from pamiec import przeladuj
from playwright.async_api import async_playwright

DAY = '2027-01-12'; D = (2027, 1, 12, 16, 40)
BLOCKS = {k: json.loads((ROOT / f'src/data/{k}.json').read_text())['D']['bloki'] for k in ('mpw', 'cfa')}
async def fresh(pw, w, day=D, look='horyzont', theme='dark', **k):
    b, pg, errs = await boot(pw, w, theme, at(*day), look=look, data=False); await seed(pg, DAY, '16:40', stock=True, **k); return b, pg, errs

async def run_kalendarz(pw, w):
    tag = f'Kalendarz {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'kalendarz', '.hz-kl-h'); leg = await text(pg, '.hz-kl-l'); num = {k: sum(x['data'].startswith('2027-01') for x in l) for k, l in BLOCKS.items()}
    ok(await text(pg, 'h1') == 'Styczeń 2027' and await pg.locator('.hz-kc').count() == 31 and f"{num['mpw']} blok" in leg and f"{num['cfa']} blok" in leg, f"{tag}: 31 dni, sumy bloków z planu {num}")
    d = await pg.evaluate("[...document.querySelectorAll('.hz-kc')].map(a => ['mpw', 'cfa'].map(k => a.querySelectorAll(`.hz-kc-w [data-k=${k}] em`).length))"); exp = [[sum(x['data'] == f'2027-01-{i:02d}' for x in BLOCKS[k]) for k in ('mpw', 'cfa')] for i in range(1, 32)]; ok(d == exp, f'{tag}: jedno okno wieży na blok, każdy dzień zgodny z planem')
    lit = await pg.evaluate("[...document.querySelectorAll('.hz-kc')].map(a => a.querySelectorAll('.hz-kc-w [data-k=mpw] .is-on, .hz-kc-w [data-k=cfa] .is-on').length)"); done = {(e['t'][:3], e['d']['block']) for e in await pg.evaluate("(async () => { const q = indexedDB.open('p2027'); await new Promise(r => { q.onsuccess = r; }); const g = q.result.transaction('events').objectStore('events').getAll(); await new Promise(r => { g.onsuccess = r; }); q.result.close(); return g.result.filter(e => /^(mpw|cfa)\\.done$/.test(e.t) && e.d.done); })()")}
    ok(lit == [sum((k, x['nr']) in done for k in BLOCKS for x in BLOCKS[k] if x['data'] == f'2027-01-{i:02d}') for i in range(1, 32)] and sum(lit) > 20, f'{tag}: świecą dokładnie wykonane bloki ({sum(lit)})')
    ok(await pg.locator('.hz-kc.is-today.is-sel').count() == 1 and 'Dziś 12 stycznia' in await text(pg, '.hz-kp h2') and 'LOWER 1' in await text(pg, '.hz-kp-f'), f'{tag}: podgląd dzisiejszego dnia')
    n = len(await evs(pg, 'mpw.done')); late = pg.locator('.hz-kp .ck[aria-pressed=false]').first; await late.click(); await idle(pg); ok(len(await evs(pg, 'mpw.done')) + len(await evs(pg, 'cfa.done')) > n, f'{tag}: blok odhaczony w podglądzie zapisuje zwykłe zdarzenie planu')
    await pg.locator('.hz-kl-l button', has_text='Trening').click(); dim = await pg.evaluate("[document.querySelectorAll('.hz-kc-w [data-k=mpw]:not(.is-dim)').length, document.querySelectorAll('.hz-kc-w [data-k=train].is-dim').length]"); ok(dim == [0, 0] and 'k=train' in pg.url, f'{tag}: legenda zostawia jedną dziedzinę, wybór w adresie')
    await pg.locator('.hz-kc', has=pg.locator('b', has_text=re.compile('^17$'))).click(); await wait(pg, "() => document.querySelector('.hz-kp h2').textContent.includes('Niedziela')"); ok('d=2027-01-17' in pg.url and 'k=train' in pg.url and await pg.locator('.hz-kl-l [aria-pressed=true]').count() == 1, f'{tag}: wybór dnia zachowuje filtr')
    await pg.locator('.hz-kl-l [aria-pressed=true]').click(); ok(await pg.locator('.is-dim').count() == 0, f'{tag}: ponowne dotknięcie pokazuje wszystko'); await pg.get_by_role('link', name='Cały plan').click(); await wait(pg, "() => location.hash === '#/dzis?d=2027-01-17'"); ok(True, f'{tag}: „Cały plan” otwiera wybrany dzień')
    await go(pg, 'kalendarz?m=2026-11', '.hz-kl-h'); ok(await pg.locator('.hz-kc.is-out').count() == 22 and await pg.get_by_role('link', name='Poprzedni miesiąc').count() == 0 and 'Dzień zero' in (await pg.locator('.hz-kc >> nth=22').get_attribute('aria-label')), f'{tag}: 22 dni listopada poza planem, Dzień zero, granica planu')
    await pg.get_by_role('link', name='Następny miesiąc').click(); await wait(pg, "() => document.querySelector('h1')?.textContent === 'Grudzień 2026'"); ok('Boże Narodzenie' in ' '.join([await a.get_attribute('aria-label') for a in await pg.locator('.hz-kc').all()]) and 'Święta' in await text(pg, '.hz-kl-l'), f'{tag}: święta z nazwą')
    await go(pg, 'kalendarz?m=2027-03&d=2027-03-20', '.hz-kl-h'); ok('Egzamin MPW' in await text(pg, '.hz-kp') and 'Egzaminy i obrona' in await text(pg, '.hz-kl-l'), f'{tag}: dzień egzaminu MPW'); await go(pg, 'kalendarz?m=2027-12&d=2027-12-31', '.hz-kl-h'); ok(await pg.get_by_role('link', name='Następny miesiąc').count() == 0, f'{tag}: koniec planu'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_pielegnacja(pw, w):
    tag = f'Pielęgnacja {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'pielegnacja', '.hz-mh'); ok('Brak planu pielęgnacji' in await text(pg, '.hz-mh') and await pg.locator('.hz-mh a[href="#/dane"]').count() == 1, f'{tag}: bez planu, odsyłacz do importu'); await b.close()
    b, pg, errs = await fresh(pw, w, care=True); await go(pg, 'pielegnacja', '.hz-mp.is-care'); num = lambda: text(pg, '.hz-mh-v')
    ok(re.sub(r'\s+', ' ', await num()) == '2 z 5 kroków' and await pg.locator('.hz-mw.is-care i').count() == 5 and await pg.locator('.hz-mw.is-care i.is-on').count() == 2 and await pg.locator('.hz-mp.is-care').count() == 3, f'{tag}: 2 z 5 kroków, jedno światło na krok, trzy pory')
    ok('krok poranny 3' in await text(pg, '.hz-mh h2') and await pg.locator('.is-now.hz-mp h3').inner_text() == 'Rano', f'{tag}: tytuł to następny krok'); n = len(await evs(pg, 'care.done')); await pg.get_by_role('button', name='Krok wykonany').click(); await wait(pg, "() => document.querySelector('.hz-mh h2').textContent.includes('ciągu')")
    e = (await evs(pg, 'care.done'))[-1]; ok(len(await evs(pg, 'care.done')) == n + 1 and e == {'date': DAY, 'step': 's.t3', 'done': True} and '3 z 3' in await text(pg, '#pg-rano header'), f'{tag}: „Krok wykonany” zapisuje care.done, pora odświeżona')
    await pg.get_by_role('button', name='Cofnij całą porę').click(); await wait(pg, "() => document.querySelector('#pg-rano header p').textContent.replace(/\\s/g, ' ') === '0 z 3'"); ok('0 z 5' in re.sub(r'\s+', ' ', await num()), f'{tag}: „Cofnij całą porę”'); await pg.locator('#pg-rano').get_by_role('button', name='Odhacz całą porę').click(); await wait(pg, "() => document.querySelector('#pg-rano header p').textContent.replace(/\\s/g, ' ') === '3 z 3'")
    await pg.locator('#pg-dzien .hz-tile').last.click(); await idle(pg); ok('3 z 5' in re.sub(r'\s+', ' ', await num()) and await pg.locator('#pg-dzien .is-done').count() == 1, f'{tag}: krok doraźny poza postępem'); await pg.locator('#pg-rano .timer-b').click(); await pg.clock.run_for(3000); ok(re.match(r'9:5\d', await text(pg, '#pg-rano .timer-v')) is not None, f'{tag}: odczekanie w wierszu')
    await go(pg, 'pielegnacja?v=fokus&p=rano', '.hz-fx-e'); ok('Rano: gotowe' in await text(pg, '.hz-fx-e') and 'Odczekaj po' in await text(pg, '.hz-fx-w') and '9:5' in await text(pg, '.hz-fx-pt'), f'{tag}: rutyna, koniec i ten sam minutnik co na liście')
    await go(pg, 'pielegnacja?v=fokus&p=rano&d=2027-01-13', '.hz-fx-u'); ok('Krok 1 z 3' in await text(pg, '.hz-fx-n') and 'krok poranny 1' in await text(pg, 'h1'), f'{tag}: rutyna innego dnia'); await pg.keyboard.press('Enter'); await wait(pg, "() => document.querySelector('.hz-fx-n').textContent.replace(/\\s/g, ' ').includes('Krok 2')"); await pg.get_by_role('button', name='Krok wykonany').click()
    await wait(pg, "() => document.querySelector('.hz-fx-w') && document.querySelector('.hz-fx-n').textContent.replace(/\\s/g, ' ').includes('Krok 3')"); ok('10:00' in await text(pg, '.hz-fx-pt') or '9:5' in await text(pg, '.hz-fx-pt'), f'{tag}: odliczanie rusza samo po kroku z odczekaniem'); await pg.keyboard.press('Escape'); await wait(pg, "() => location.hash === '#/pielegnacja?d=2027-01-13' && document.querySelectorAll('#pg-rano .is-done').length === 2"); ok(True, f'{tag}: wyjście wraca do dnia, zapis wspólny z listą')
    await go(pg, 'pielegnacja?v=tydzien', '.hz-cg'); C = fixtures.synthetic_care_plan()['steps']; due = sum(1 for s in C if not s.get('asNeeded') and s.get('until', '9') >= '2027-01-11' for d in range(1, 8) if not s.get('days') or d in s['days']); cell = lambda s: pg.locator(f'.hz-cg-c i.{s}').count()
    ok(f'z {due}' in re.sub(r'\s+', ' ', await num()) and await cell('is-on') + await cell('is-due') + await cell('is-miss') == due, f'{tag}: tydzień, {due} pól z planu'); await go(pg, 'pielegnacja?v=tydzien&d=2027-01-05', '.hz-cg'); ok(await cell('is-miss') > 0 and await cell('is-due') == 0, f'{tag}: miniony tydzień z kreskami')
    await go(pg, 'pielegnacja?v=produkty', '.hz-cp'); ok(await pg.locator('.hz-cp > ul > li').count() == 5 and 'Nieprzypisany' in await text(pg, '#pg-p-p\\.t5') and 'użyty' in await text(pg, '#pg-p-p\\.t1'), f'{tag}: produkty z użyciem'); await pg.locator('.hz-cp-t select').select_option('zapas'); await wait(pg, "() => document.querySelectorAll('.hz-cp > ul > li').length === 1"); ok('s=zapas' in pg.url, f'{tag}: filtr statusu w adresie')
    await go(pg, 'pielegnacja?v=plan', '.hz-cp'); n = await pg.locator('.hz-cp > ul > li').count(); ok(n == 10 and await pg.locator('.hz-okr li').count() == 2, f'{tag}: plan, 10 kroków i 2 okresy'); await pg.get_by_role('button', name=re.compile('Edytuj krok.*krok doraźny')).click(); await pg.locator('dialog input').first.fill('[DANE TESTOWE] krok zmieniony'); await pg.locator('dialog').get_by_role('button', name=re.compile('^Zapisz')).click(); await wait(pg, "() => document.querySelector('main').textContent.includes('zmieniony')"); ok(await pg.locator('.hz-cp > ul > li').count() == n, f'{tag}: edycja kroku')
    async with pg.expect_download() as dl: await pg.get_by_role('button', name='Eksport planu').click()
    x = json.loads(open(await (await dl.value).path(), encoding='utf8').read()); ok(x['format'] == '2027-care' and len(x['steps']) == 10 and len(x['products']) == 5, f'{tag}: eksport planu')
    await go(pg, 'pielegnacja?d=2026-11-23', '.hz-mp.is-care'); ok(await pg.locator('.hz-mp.is-care').count() == 1 and await pg.get_by_role('link', name='Poprzedni dzień').count() == 0, f'{tag}: Dzień zero tylko wieczorem'); await go(pg, 'pielegnacja?d=2026-11-22', '.hz-mh'); ok('Poza planem' in await text(pg, '.hz-mh'), f'{tag}: dzień poza planem'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_wiecej(pw, w):
    tag = f'Więcej {w} px'; b, pg, errs = await fresh(pw, w, care=True); await go(pg, 'wiecej', '.hz-w'); T = lambda h: text(pg, f'.hz-w[href="#/{h}"]')
    hrefs = await pg.eval_on_selector_all('.hz-w', 'e => e.map(a => a.getAttribute("href"))'); mods = ['kalendarz', 'pielegnacja', 'suplementy', 'zapasy', 'mealprep', 'bezpieczenstwo', 'rekompozycja', 'dane', 'cfa']
    ok(sorted(hrefs) == sorted([f'#/{m}' for m in mods] + ['#/mpw?v=praca', '#/stojak', '#/ustawienia']), f'{tag}: pole na każdy moduł spoza paska, praca dyplomowa, stojak, Ustawienia ({len(hrefs)})')
    ok(await pg.eval_on_selector_all('.hz-w', "e => e.every(a => a.querySelector('strong')?.textContent && a.querySelector('.hz-w-o')?.textContent && a.querySelector('.hz-w-r').childElementCount)"), f'{tag}: każde pole ma wartość, opis i rysunek')
    for x in ((320, 390) if w < 700 else (w,)):   # podpisy osi mogą być szersze od słupka, ale nie mogą na siebie wchodzić ani wychodzić z pola
        await pg.set_viewport_size({'width': x, 'height': 844}); hit = await pg.evaluate("[...document.querySelectorAll('.hz-w-r')].flatMap(r => { const w = r.closest('.hz-w').getBoundingClientRect(), l = [...r.querySelectorAll('b')].map(b => { const g = document.createRange(); g.selectNodeContents(b); return [b.textContent, g.getBoundingClientRect()]; }); return l.filter(([, q], i) => q.left < w.left || q.right > w.right || (i && q.left < l[i - 1][1].right)).map(x => x[0]); })"); ok(not hit, f'{tag}: podpisy rysunków rozdzielne w oknie {x} px ({hit})')
    N = len(BLOCKS['cfa']); done = len({e['block'] for e in await evs(pg, 'cfa.done') if e.get('done', True)}); all_n = await pg.evaluate("new Promise(r => { const q = indexedDB.open('p2027'); q.onsuccess = () => { const c = q.result.transaction('events').objectStore('events').count(); c.onsuccess = () => { q.result.close(); r(c.result); }; }; })")
    ok(f'{done} z {N}' in await T('cfa') and '2 z 5' in await T('pielegnacja') and '71 produktów' in await T('bezpieczenstwo') and f'{all_n} zapis' in await T('dane') and 'Faza 2' in await T('rekompozycja'), f'{tag}: wartości z planów i dziennika (CFA {done} z {N}, zapisów {all_n})')
    ok('350 h' in await T('mpw?v=praca') and 'obrona za 160 dni' in await T('mpw?v=praca'), f'{tag}: praca dyplomowa 350 h, 160 dni do 21.06.2027'); ok('Ciemny' in await T('ustawienia') and await pg.locator('.hz-w[href="#/ustawienia"] .hz-band').count() == 1, f'{tag}: Ustawienia z nazwą motywu')
    await pg.locator('.hz-w-t').get_by_role('button', name='Motyw: Jasny').click(); await pg.wait_for_function("document.documentElement.dataset.theme === 'light'"); await wait(pg, "() => document.querySelector('.hz-w[href=\"#/ustawienia\"]').textContent.includes('Jasny')"); ok(True, f'{tag}: szybki wybór motywu, pole odświeżone')
    if w < 900: await pg.locator('.more-search').click(); await pg.wait_for_selector('dialog[open]'); ok(True, f'{tag}: wyszukiwarka'); await pg.keyboard.press('Escape')
    wlasny = lambda: pg.evaluate("localStorage.setItem('p2027.tabs', 'cfa,zapasy,dane,dzis')"); await wlasny(); await przeladuj(pg, '.hz-w', wlasny, tag); hrefs = await pg.eval_on_selector_all('.hz-w', 'e => e.map(a => a.getAttribute("href"))')
    ok(not {'#/cfa', '#/zapasy', '#/dane'} & set(hrefs) and {'#/dieta', '#/trening', '#/mpw'} <= set(hrefs), f'{tag}: własny pasek, reszta modułów w „Więcej”'); await pg.locator('.hz-w[href="#/dieta"]').click(); await wait(pg, "() => location.hash === '#/dieta'"); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()
    b, pg, errs = await boot(pw, w, 'dark', at(*D), look='horyzont', data=False); await go(pg, 'wiecej', '.hz-w'); ok(await pg.locator('.hz-w').count() == 12 and 'stany i lista zakupów' in await T('zapasy') and 'plan z pliku' in await T('pielegnacja') and not errs, f'{tag}: bez danych pola bez zmyślonych wartości ({errs[:2]})'); await b.close()

async def run_ustawienia(pw, w):
    # look=None: bez skryptu startowego testu — przy file:// Chromium gubi z nim zapisy localStorage po przeładowaniu (docs/PULAPKI.md)
    tag = f'Ustawienia {w} px'; b, pg, errs = await fresh(pw, w, look=None); await go(pg, 'ustawienia', '.hz-us'); ls = lambda k: pg.evaluate(f"localStorage.getItem('p2027.{k}')"); pick = lambda g, n: pg.get_by_role('group', name=g, exact=True).get_by_role('button', name=n, exact=True).click()
    ok(await pg.get_by_role('button', name='Bursztyn').count() == 0 and await pg.get_by_text('Akcent', exact=True).count() == 0, f'Ustawienia {w} px: bez wyboru akcentu (kolor oznacza dziedzinę)')
    count = "new Promise(r => { const q = indexedDB.open('p2027'); q.onsuccess = () => { const c = q.result.transaction('events').objectStore('events').count(); c.onsuccess = () => { q.result.close(); r(c.result); }; }; })"; n0 = await pg.evaluate(count)
    ok(await pg.locator('.hz-th .hz-sil').count() == 3 and await pg.evaluate("!document.getElementById('app').classList.contains('is-scrolled') && document.querySelector('h1').getBoundingClientRect().top >= 0"), f'{tag}: trzy podglądy motywu, tytuł widoczny, bez paska tytułu')
    await pick('Motyw', 'Jasny'); await pg.wait_for_function("document.documentElement.dataset.theme === 'light'"); await wait(pg, "() => document.querySelector('.hz-th.is-light').getAttribute('aria-pressed') === 'true'"); ok(await ls('theme') == 'light', f'{tag}: motyw')
    root = lambda: pg.evaluate("({ ...document.documentElement.dataset, fs: getComputedStyle(document.documentElement).fontSize })"); a = await root()
    async def wybory():
        for g, n in (('Motyw', 'Jasny'), ('Rozmiar tekstu', 'Większy'), ('Odstępy', 'Zwarte'), ('Ruch', 'Spokojny'), ('Głęboka czerń', 'Włączona')): await pick(g, n)
    await wybory(); c = await root()
    ok(a != c and all([await ls(k) for k in ('text', 'density', 'motion', 'oled')]), f'{tag}: tekst, odstępy, ruch i czerń działają od razu ({c})'); await przeladuj(pg, '.hz-us', wybory, tag); z = await root(); k = await pg.locator('.hz-sg [aria-pressed=true]').count(); ok(z == c and k == 7, f'{tag}: wybory zostają po przeładowaniu ({z}, {k})')
    await pick('Dźwięk odhaczania', 'Włączony'); ok(await pg.get_by_role('button', name='Sprawdź dźwięk odhaczania').is_enabled(), f'{tag}: „Sprawdź” aktywne po włączeniu dźwięku'); await pick('Sygnał minutników', 'Wyłączony'); ok(await pg.get_by_role('button', name='Sprawdź sygnał minutników').is_disabled(), f'{tag}: „Sprawdź” wygaszone bez sygnału')
    await pg.locator('.hz-us select').first.select_option('zapasy'); ok('zapasy' in (await ls('start') or ''), f'{tag}: ekran startowy')
    ok(await pg.locator('.hz-us-p select').count() == 3 and await pg.get_by_role('button', name='Domyślne').count() == 0, f'{tag}: trzy miejsca paska'); await pg.get_by_label('Miejsce 1').select_option('zapasy'); await wait(pg, "() => (localStorage.getItem('p2027.tabs') || '').split(',').includes('zapasy')"); t = (await ls('tabs')).split(','); ok(len(t) == 4 and 'dzis' in t and 'dieta' not in t, f'{tag}: wybór miejsca, „Dziś” zostaje ({t})')
    if w < 900: ok(await pg.locator('.tabs a[href="#/zapasy"]').count() == 1, f'{tag}: pasek zmieniony od razu')
    await pg.get_by_label('Miejsce 1').select_option(t[2] if t[0] == 'dzis' else t[1]); u = (await ls('tabs')).split(','); ok(sorted(u) == sorted(t) and u != t, f'{tag}: moduł już użyty zamienia się miejscem ({u})'); await pg.get_by_role('button', name='Domyślne').click(); ok(not await ls('tabs'), f'{tag}: „Domyślne”')
    await pg.locator('.hz-us-k label', has_text='Zapasy').click(); await go(pg, 'dzis', '.hz-scene'); ok(await pg.locator('#hz-inv-h').count() == 0, f'{tag}: ukryta karta „Zapasy” w „Dziś”'); await go(pg, 'ustawienia', '.hz-us'); ok(await pg.locator('.hz-us-k input:not(:checked)').count() == 1, f'{tag}: wybór kart zapamiętany')
    ok(await pg.evaluate(count) == n0, f'{tag}: ustawienia nie tworzą zdarzeń'); ok(re.search(r'\d{2}\.\d{2}\.\d{4}', await text(pg, '.is-all .hz-dl')) is not None and await pg.locator('.is-all a[href="#/dane"]').count() == 1, f'{tag}: wersja i odsyłacz do Danych'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

# Każda wartość tabel ze źródła musi zostać na ekranie (przyrządy zamiast tabel): porównanie samych liter i cyfr, z liczbą wystąpień
norm = lambda t: re.sub(r'[^0-9a-ząćęłńóśźż]', '', str(t).lower())
def tables(bl):
    for b in bl:
        if b.get('type') == 'table': yield b
        yield from tables(b.get('blocks', []))
def lost(blocks, shown):
    miss, n, cells = [], 0, {}
    for t in tables(blocks):
        for x in t['rows']:
            for c in x:
                if c and c != '—' and '{private' not in c and norm(c): cells[norm(c)] = cells.get(norm(c), 0) + 1; n += 1
    for c, k in cells.items():
        if shown.count(c) < k: miss.append((c[:60], k, shown.count(c)))
    return n, miss
def texts(bl):
    for b in bl:
        for k in ('text', 'items', 'label'):
            for t in ([b[k]] if isinstance(b.get(k), str) else b.get(k) or []): yield from (x for x in re.split(r'\{private:\d+\}', t) if norm(x))
        yield from texts(b.get('blocks', []))

async def run_bezpieczenstwo(pw, w):
    S = json.loads((ROOT / 'src/data/safety.json').read_text()); G = json.loads((ROOT / 'src/data/guide.json').read_text()); R = S['rows']; cats = list(dict.fromkeys(r['section'] for r in R)); size = lambda c: sum(r['section'] == c for r in R)
    tag = f'Bezpieczeństwo {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'bezpieczenstwo', '.hz-bk'); num = lambda: text(pg, '.hz-mh-v b'); cards = lambda: pg.locator('.hz-bk').count()
    ok(await num() == str(len(R)) and await cards() == sum(map(size, cats[:3])) and await pg.locator('.hz-tabs.is-wrap a').count() == len(cats) + 1, f'{tag}: {len(R)} produktów, {len(cats)} kategorii, na start trzy')
    await pg.get_by_role('button', name=re.compile('Pokaż pozostałe kategorie')).click(); ok(await cards() == len(R), f'{tag}: pozostałe kategorie na żądanie')
    seen = norm(await pg.evaluate("document.querySelector('.hz-bz-l').textContent")); skip = ('section', 'decisions', 'user_decision', 'Prep', 'FINALNY LIMIT'); bad = [(r['Produkt'], k) for r in R for k, v in r.items() if k not in skip and not k.endswith('_src') and v and v != '—' and norm(v) not in seen]
    ok(not bad, f'{tag}: wszystkie pola 71 produktów na kartach ({bad[:4]})'); lim = await pg.evaluate("[...document.querySelectorAll('.hz-bk')].map(c => [c.querySelector('h3').textContent, c.querySelector('.hz-bk-l').textContent, c.querySelectorAll('.hz-bk-e .is-on').length, c.querySelector('.hz-bk-d b')?.textContent || '', c.querySelectorAll('.hz-bk-s i').length])")
    lv = {'WYS': 3, 'UMI': 2, 'NIS': 1, 'PRX': 1}; exp = [(norm(r['Produkt']), norm(re.sub(r'\b(WYS|UMI|NIS|PRX)\b', '', r['FINALNY LIMIT'])), next((v for k, v in lv.items() if re.search(rf'\b{k}\b', r['FINALNY LIMIT'])), 0)) for r in R]
    ok([(norm(a), norm(l + d), e) for a, l, e, d, _ in lim] == exp and sum(x[4] for x in lim) > 40, f'{tag}: limit i poziom dowodów zgodne ze źródłem, skala czasu przy {sum(x[4] for x in lim)}')
    await pg.locator('.hz-tabs.is-wrap a', has_text='Ryby').click(); await wait(pg, "() => location.hash.includes('s=Ryby') && document.querySelector('.hz-tabs.is-wrap a[aria-current], .hz-tabs.is-wrap .is-on')?.textContent.includes('Ryby')"); await pg.wait_for_selector('.hz-bk'); c = next(x for x in cats if x.startswith('Ryby')); ok(await cards() == size(c) == int(await num()), f'{tag}: jedna kategoria')
    await go(pg, 'bezpieczenstwo', '.hz-bk'); q = pg.get_by_label('Szukaj', exact=True); await q.fill('termos'); ok('> 63 °C' in (await text(pg, '.hz-bk')) and 'q=termos' in pg.url and await pg.locator('.hz-bk mark').count() > 0 and await num() == str(await cards()), f'{tag}: szukanie na żywo z podkreśleniem i adresem')
    await q.fill('brokółów'); near = await text(pg, '.hz-bz-l'); ok('Najbliższe produkty' in near and 'Brokuł' in near and await num() == '0', f'{tag}: literówka pokazuje najbliższe produkty'); await q.fill('zzzz'); ok('Nic nie zawiera' in await text(pg, '.hz-bz-l') and await cards() == 0, f'{tag}: brak trafień')
    await pg.get_by_role('button', name='Wyczyść filtry').click(); await wait(pg, "() => document.querySelectorAll('.hz-bk').length > 3"); ok(await num() == str(len(R)), f'{tag}: „Wyczyść filtry”'); await go(pg, 'bezpieczenstwo?p=brokuly', '.hz-bk'); ok(await cards() == 1 and 'świeże' in await text(pg, '.hz-bk') and 'odesłanie' in await text(pg, '.hz-bz-n'), f'{tag}: odesłanie z produktu')
    await go(pg, 'bezpieczenstwo?m=tabela', '.hz-bz-t'); cell = await pg.evaluate("[...document.querySelectorAll('.hz-bz-t tbody tr')].map(t => [...t.children].map(c => c.textContent))"); pi = S['columns'].index('Prep')
    ok(len(cell) == len(R) and all(norm(c) == norm(r[k]) for l, r in zip(cell, R) for i, (c, k) in enumerate(zip(l, S['columns'])) if i != pi) and all(l[pi] for l in cell), f'{tag}: tabela, {len(S["columns"])} kolumn bez zmian'); await pg.evaluate("window.print = () => { window.printed = 1; }"); await pg.get_by_role('button', name=re.compile('Drukuj')).click(); ok(await pg.evaluate('window.printed') == 1, f'{tag}: wydruk')
    n = 0; miss = []
    for i, s in enumerate(G['sections']):
        await go(pg, f'bezpieczenstwo?m=poradnik&g={i}', '.hz-ks-a'); t = norm(await pg.evaluate("document.querySelector('.hz-ks-a').textContent")); k, m = lost(s['blocks'], t); n += k; miss += m + [x[:50] for x in texts(s['blocks'] + (G['intro'] if i == 0 else [])) if norm(x) not in t]
    ok(n > 300 and not miss, f'{tag}: poradnik, {len(G["sections"])} rozdziałów, {n} wartości z tabel i wszystkie akapity ({miss[:4]})')
    await go(pg, 'bezpieczenstwo?m=poradnik', '.hz-ks-s'); ok(await pg.locator('.hz-ks-s a').count() == 11 and await pg.locator('.hz-ks-a').is_visible() == (w >= 900), f'{tag}: spis rozdziałów'); await pg.get_by_label('Szukaj', exact=True).fill('listeria'); k = await pg.locator('.hz-ks-s a').count(); ok(0 < k < 11 and 'trafie' in await text(pg, '.hz-ks-s'), f'{tag}: szukanie w poradniku ({k})')
    await pg.locator('.hz-ks-s a').last.click(); await wait(pg, "() => /g=\\d+/.test(location.hash) && /q=listeria/.test(location.hash)"); await pg.wait_for_selector('.hz-ks-a mark'); ok(await pg.locator('.hz-ks-a').is_visible(), f'{tag}: rozdział z podkreślonymi trafieniami')
    if w < 900: await pg.get_by_role('link', name='Wszystkie rozdziały').click(); await wait(pg, "() => !/g=/.test(location.hash)"); ok(await pg.locator('.hz-ks-s').is_visible(), f'{tag}: powrót do spisu')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_rekompozycja(pw, w):
    R = json.loads((ROOT / 'src/data/rekomp.json').read_text())['sections']; tag = f'Rekompozycja {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'rekompozycja', '.hz-ks-s'); head = await text(pg, '.hz-mh')
    ok(await text(pg, '.hz-mh-v b') == '2' and 'od pn 11.01' in head and '2. dzień fazy' in head and '24 sekcje' in head and await pg.locator('.hz-ks-s a:not(.hz-btn)').count() == len(R), f'{tag}: faza 2 od 11.01, {len(R)} sekcje'); kc = sorted({int(x) for x in re.findall(r'(\d{4}) kcal', head)})
    ok(len(kc) == 3 and 'białko' in head and 'LOWER 1' in head, f'{tag}: kalorie z planu {kc}'); s = pg.locator('.hz-pb'); a = await text(pg, '.hz-pb-t'); await s.focus(); await pg.keyboard.press('Home'); z = await text(pg, '.hz-pb-t'); ok('wt 12.01' in a and 'pn 23.11' in z and 'bez diety' in z, f'{tag}: odczyt dnia klawiszami ({z})'); ok('dziś' in await text(pg, '.hz-ks-s .is-now') and 'LOWER 1' in await text(pg, '.hz-ks-s .is-now'), f'{tag}: sekcja dzisiejszej sesji')
    n = 0; miss = []
    for x in R:
        await go(pg, f"rekompozycja?s={x['id']}", '.hz-ks-a'); t = norm(await pg.evaluate("document.querySelector('.hz-ks-a').textContent")); bl = x.get('blocks') or []; k, m = lost(bl, t); n += k; miss += [(x['id'], y) for y in m + [q[:50] for q in texts(bl) if norm(q) not in t]]
        if x.get('private'): ok('pakiecie prywatnym' in await text(pg, '.hz-ks-a'), f"{tag}: {x['id']} odsyła do importu")
    ok(n > 1500 and not miss, f'{tag}: {n} wartości z tabel i wszystkie akapity 24 sekcji ({miss[:4]})')
    await go(pg, 'rekompozycja?s=s9', '.hz-tcw'); ok(await pg.locator('.hz-tcw li').count() == 9 and await pg.locator('.hz-tcw-f .is-now small').first.inner_text() == 'F2' and await pg.locator('.hz-kt').count() == 2, f'{tag}: ćwiczenia z wieżami faz, świeci faza 2'); await go(pg, 'rekompozycja?s=s7', '.hz-th7'); ok('Wtorek' in await text(pg, '.hz-th7 .is-now'), f'{tag}: tydzień, świeci dzisiejszy dzień')
    await go(pg, 'rekompozycja', '.hz-ks-s'); q = pg.get_by_label('Szukaj w planie'); await q.fill('kreatyna'); k = await pg.locator('.hz-ks-s a:not(.hz-btn)').count(); ok(0 < k < 24 and 'kreatyna' in await text(pg, '.hz-ks-w > [role=status]') and 'q=kreatyna' in pg.url and await q.evaluate('e => e === document.activeElement'), f'{tag}: szukanie na żywo ({k} sekcji), fokus zostaje')
    await pg.get_by_role('link', name='Wszystkie trafienia razem').click(); await wait(pg, "() => location.hash.includes('s=all') && !!document.querySelector('.hz-ks-w > .hz-acts')"); ok(await pg.locator('.hz-ks-a').count() == k and await pg.locator('.hz-ks-a mark').count() > 0, f'{tag}: wszystkie trafienia razem'); await go(pg, 'rekompozycja?s=all', '.hz-ks-a'); ok(await pg.locator('.hz-ks-a').count() == 24 and await pg.get_by_role('button', name='Drukuj').count() == 1, f'{tag}: cały dokument')
    await go(pg, 'rekompozycja?s=s9', '.hz-ks-n'); await pg.locator('.hz-ks-n a').last.click(); await wait(pg, "() => document.querySelector('.hz-ks-a h2')?.textContent === 'UPPER 2'"); ok('UPPER 2' in await text(pg, '.hz-ks-a h2'), f'{tag}: następna sekcja'); ok(await pg.evaluate("document.querySelector('.hz-ks-a header').getBoundingClientRect().top") < 844 * .6, f'{tag}: po wyborze widać początek artykułu')
    f = fixtures.write(fixtures.synthetic_private_pack(), 'horyzont_prywatne.json'); await go(pg, 'dane', 'text=Stan zapisu'); await pg.set_input_files('input[type=file]', str(f)); await pg.click('dialog >> text=Scal dane'); await pg.wait_for_selector('text=Zaimportowano'); await go(pg, 'rekompozycja?s=s1', '.hz-ks-a'); ok('pakiecie prywatnym' not in await text(pg, '.hz-ks-a') and len(await text(pg, '.hz-ks-a')) > 40, f'{tag}: sekcja z pakietu prywatnego')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_dane(pw, w):
    tag = f'Dane {w} px'; b, pg, errs = await fresh(pw, w); await go(pg, 'dane', '.dn-bk')
    N = await pg.evaluate("new Promise(r => { const q = indexedDB.open('p2027'); q.onsuccess = () => { const a = q.result.transaction('events').objectStore('events').getAll(); a.onsuccess = () => { q.result.close(); r(a.result.map(e => [e.t, String(e.d.key || '').startsWith('supp.dose:'), new Date(parseInt(e.hlc)).toLocaleDateString('sv')])); }; }; })")
    rows = {re.sub(r'\s+', ' ', k): int(re.sub(r'\D', '', v)) for k, v in await pg.eval_on_selector_all('.hz-dn-k li', "e => e.map(x => [x.querySelector('span').textContent, x.querySelector('b').textContent])")}; cnt = lambda *t: sum(e[0] in t for e in N)
    ok(await text(pg, '.hz-mh-v b') == str(len(N)) and sum(rows.values()) == len(N), f'{tag}: liczba zdarzeń z dziennika i ta sama suma rodzajów ({len(N)})')
    ok(rows['Serie treningu'] == cnt('train.set') and rows['Bloki MPW'] == cnt('mpw.done') and rows['Bloki CFA'] == cnt('cfa.done') and rows['Stany zapasów'] == cnt('inv.count'), f'{tag}: rodzaje policzone ({rows})')
    td = sum(e[2] == DAY for e in N); ye = sum(e[2] == '2027-01-11' for e in N); a = await text(pg, '.hz-pb-t'); await pg.locator('.hz-pb').focus(); await pg.keyboard.press('ArrowLeft'); z = await text(pg, '.hz-pb-t'); ok('Dziś' in a and f' {td} zapis' in f' {a}' and 'pn 11.01' in z and (f' {ye} zapis' in f' {z}' or not ye), f'{tag}: odczyt dnia ({a} | {z})')
    H = await pg.eval_on_selector_all('main .panel > h2', 'e => e.map(x => x.textContent)'); want = ['Synchronizacja przez iCloud Drive', 'Synchronizacja w chmurze', 'Stan zapisu', 'Aktualizacja aplikacji', 'Dziennik według rodzaju', 'Kontrola stanów magazynu', 'Przypomnienia w kalendarzu', 'Diagnostyka danych', 'Dziennik błędów', 'Kopie automatyczne']
    ok(H == want, f'{tag}: komplet sekcji w kolejności jak dotąd ({len(H)})'); inv = pg.locator('#dn-inv'); s = re.sub(r'\s+', ' ', await inv.locator('summary').inner_text()); await inv.locator('summary').click(); n = await inv.locator('tbody tr').count()
    ok(sum(int(x) for x in re.findall(r': (\d+)', s)) == n and n > 40 and await inv.locator('table').is_visible(), f'{tag}: kontrola stanów, {n} pozycji ({s})')
    async with pg.expect_download() as dl: await pg.get_by_role('button', name='Wyślij do iCloud').click()
    x = json.loads(open(await (await dl.value).path(), encoding='utf8').read()); ok(x['format'] == '2027-sync' and x['count'] == len(x['events']) == len(N), f'{tag}: plik synchronizacji ({x["count"]} zdarzeń)'); await wait(pg, "() => /ostatni|Ostatnie wysłanie/.test(document.querySelector('.dn-sync-m')?.textContent) && !document.querySelector('.dn-sync-m').textContent.startsWith('Ostatnie wysłanie: jeszcze nie')")
    f = fixtures.write(fixtures.synthetic_care_plan(), 'horyzont_pielegnacja.json'); await pg.set_input_files('input[type=file]', str(f)); await pg.wait_for_selector('dialog >> text=Scal dane'); ok('Plan pielęgnacji' in await text(pg, 'dialog'), f'{tag}: podgląd importu'); await pg.click('dialog >> text=Scal dane'); await pg.wait_for_selector('text=Zaimportowano')
    await wait(pg, "() => document.querySelectorAll('.dn-bk-list li').length === 1"); ok('Kopie automatyczne 1' in re.sub(r'\s+', ' ', await text(pg, '.hz-mh-f')) and 'Plan pielęgnacji' in await text(pg, '.hz-dn-k') and 'plan pielęgnacji' in await text(pg, '.dn-plain'), f'{tag}: po imporcie kopia, nowy rodzaj i ostrzeżenie o jawnym pliku')
    await pg.get_by_role('button', name='Przywróć stany Zapasów').click(); await pg.wait_for_selector('#toast'); ok('takie same' in await text(pg, '#toast'), f'{tag}: przywracanie stanów z kopii')
    async with pg.expect_download() as dl: await pg.get_by_role('button', name='Pobierz plik .ics').click()
    ok(open(await (await dl.value).path(), encoding='utf8').read().count('BEGIN:VEVENT') > 10 and 'wydarzeniami' in await text(pg, '.dn-ics'), f'{tag}: plik .ics')
    if w > 900:   # plakietka w pasku górnym: bez skonfigurowanej chmury nigdy „Za chwilę synchronizacja”
        await pg.evaluate("() => { window.__c = []; new MutationObserver(() => { const t = document.querySelector('.sync-chip')?.textContent; if (t) window.__c.push(t); }).observe(document.body, { subtree: true, childList: true, characterData: true }); }"); await pg.evaluate("location.hash = '#/suplementy'"); await pg.wait_for_selector('.hz-mp'); await pg.locator('.hz-mp .ck, .hz-mp .hz-tile').first.click(); await pg.wait_for_timeout(1500)
        c = set(await pg.evaluate('window.__c')); ok(c == {'Dane na tym urządzeniu'}, f'{tag}: plakietka bez chmury ({c})')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

W = lambda f: lambda pw: [f(pw, 390), f(pw, 1280)]
PARTS = {'kalendarz': W(run_kalendarz), 'pielegnacja': W(run_pielegnacja), 'wiecej': W(run_wiecej), 'ustawienia': W(run_ustawienia), 'bezpieczenstwo': W(run_bezpieczenstwo), 'rekompozycja': W(run_rekompozycja), 'dane': W(run_dane)}
async def main():
    want = sys.argv[1:] or list(PARTS)
    if bad_arg := set(want) - set(PARTS): sys.exit(f'Nieznane części: {sorted(bad_arg)}')
    async with async_playwright() as pw:
        jobs = [j for p in want for j in PARTS[p](pw)]
        for i in range(0, len(jobs), 3): await asyncio.gather(*jobs[i:i + 3])
    bad = [m for c, m in results if not c]; print(f'\nHoryzont, system: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)
if __name__ == '__main__': asyncio.run(main())
