"""D-128 „Horyzont”, etap 3: moduły przebudowane w „Horyzoncie” — Nauka (MPW, CFA, praca dyplomowa) i tryb skupienia nauki. Działanie, zapisy porównane
ze stylem „Poprzedni”, liczby porównane z plikami planu, suwaki, klawiatura, rozmiary okna, język, kontrast z pikseli.
Uruchomienie: python3 tests/e2e/horyzont_moduly.py [zapisy] [widoki] [skupienie] [rozmiary] [jezyk] [kontrast-390] [kontrast-1280]   (bez argumentów — wszystkie; po trzy
przeglądarki naraz) albo `webkit` — zapisy, widoki i skupienie w silniku Safari. Dane syntetyczne."""
import asyncio, collections, datetime as dt, json, os, re, sys
os.environ.setdefault('LOOK', 'horyzont')
from horyzont import URL, at, boot, contrast, ok, results, wait
from horyzont_dzis import EV, PLAN, text
from e2e import odmiana_zla
from playwright.async_api import async_playwright

D = (2027, 1, 12); DAY = '2027-01-12'
B = {k: sorted(v.values(), key=lambda b: (b['data'], b['godz'])) for k, v in PLAN.items()}
on = lambda k, d: [b for b in B[k] if b['data'] == d]
mins = lambda l: sum((int(b['godz'][6:8]) - int(b['godz'][:2])) * 60 + int(b['godz'][9:11]) - int(b['godz'][3:5]) for b in l)
pl = lambda n, a, b, c: a if n == 1 else b if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14) else c
blk = lambda n: f"{n} {pl(n, 'blok', 'bloki', 'bloków')}"
ROW = '.hz-view.is-dzien .hz-row'
async def go(pg, route, sel): await pg.goto(URL + '#/' + route); await pg.wait_for_selector(sel)
async def clock(pg, d, h, m, route, sel): await pg.clock.set_system_time(at(*d, h, m)); await pg.goto(URL + '#/wiecej'); await pg.wait_for_selector('.more-list, .hz-wg'); await go(pg, route, sel)

# Ta sama kolejność czynności w obu stylach musi zapisać te same zdarzenia (bez identyfikatora wpisu dziennika)
async def sequence(pw, look):
    b, pg, errs = await boot(pw, 390, 'dark', at(*D, 16, 52), look=look, data=False); hz = look == 'horyzont'; out = {}
    tiles = f'{ROW} .ck' if hz else '.cfa-list .cfa-row .set-toggle'
    for m in ('mpw', 'cfa'):
        d = '2026-12-29'; await go(pg, f'{m}?v=dzien&d={d}', tiles); t = pg.locator(tiles)
        await t.nth(1).click(); await wait(pg, "s => document.querySelectorAll(s)[1].getAttribute('aria-pressed') === 'true'", tiles)
        await pg.get_by_role('button', name='Oznacz cały dzień').click(); await wait(pg, "s => [...document.querySelectorAll(s)].every(e => e.getAttribute('aria-pressed') === 'true')", tiles)
        await pg.get_by_role('button', name='Wyczyść dzień').click(); await wait(pg, "s => [...document.querySelectorAll(s)].every(e => e.getAttribute('aria-pressed') === 'false')", tiles)
        await go(pg, f'{m}?v=log', 'text=Nowy wpis'); form = pg.locator('.hz-form' if hz else '.form-grid').first; item = '.hz-err li' if hz else '.log-item'
        async def put(temat, name): await form.locator('input:not([type=date])').first.fill(temat); await form.locator('select').first.select_option('pośpiech'); await form.locator('textarea').fill('[TEST] reguła'); await pg.get_by_role('button', name=name).click(); await pg.locator(item, has_text=temat).wait_for()
        await put('[TEST] temat', 'Dodaj wpis'); await pg.locator(item).get_by_role('button', name='Edytuj').click(); await pg.get_by_role('button', name='Zapisz zmiany').wait_for(); await put('[TEST] po zmianie', 'Zapisz zmiany')
        pg.once('dialog', lambda x: asyncio.ensure_future(x.accept())); await pg.locator(item).get_by_role('button', name='Usuń').click(); await pg.locator(item).wait_for(state='detached')
        for e in ('done', 'err.put', 'err.del'): out[f'{m}.{e}'] = [{k: v for k, v in x.items() if k != 'id'} for x in await pg.evaluate(EV, f'{m}.{e}')]
    await b.close(); return out, errs

async def run_zgodnosc(pw):
    (a, e1), (h, e2) = await asyncio.gather(sequence(pw, 'instrument'), sequence(pw, 'horyzont')); n = {k: len(v) for k, v in h.items()}
    ok(a == h and n['mpw.done'] >= 6 and n['cfa.err.put'] == 2 and n['mpw.err.del'] == 1, f'zapisy: te same zdarzenia w „Poprzednim” i „Horyzoncie” ({n})' if a == h else f'zapisy różnią się: { {k: (a[k], h[k]) for k in a if a[k] != h[k]} }'[:900])
    ok(not e1 + e2, f'zapisy: brak błędów w konsoli ({(e1 + e2)[:2]})')

async def run_zapisy(pw, w, engine='chromium'):
    tag = f'Nauka, zapisy {w} px {engine}'; b, pg, errs = await boot(pw, w, 'dark', at(*D, 16, 52), data=False, engine=engine); l = on('mpw', DAY); q = PLAN['mpw'][(DAY, 'Q')]; due = [x for x in B['mpw'] if x['data'] < DAY]
    await go(pg, 'mpw', ROW); hero = await text(pg, '.hz-mh'); days = (dt.date(2027, 3, 20) - dt.date(*D)).days
    ok(str(days) in hero and 'Egzamin MPW' in hero and f"0 z {len(B['mpw'])}" in hero and f'{len(due)}' in hero, f'{tag}: nagłówek — {days} dni, bloki, zaległe z pliku planu')
    top = pg.locator('.hz-mh-now' if w < 1000 else '.is-panel').first; ok(q['temat'] in re.sub(r'\s+', ' ', await top.text_content()), f'{tag}: bieżący blok Q w nagłówku albo obok listy')
    await top.get_by_role('button', name='Blok wykonany').click(); await wait(pg, "() => /1 z \\d+/.test(document.querySelector('.hz-mh').textContent)"); e = await pg.evaluate(EV, 'mpw.done')
    ok(len(e) == 1 and e[0]['block'] == q['nr'] and e[0]['done'] is True and e[0]['plan'] == 4, f'{tag}: „Blok wykonany” zapisuje mpw.done z wersją planu ({e})')
    ok(await pg.locator(f'{ROW} .ck[aria-pressed="true"]').count() == 1 and f'1 z {len(l)} bloków' in await text(pg, '.hz-view.is-dzien'), f'{tag}: lista dnia i licznik odświeżone w miejscu')
    await pg.locator('.toast').get_by_role('button', name=re.compile('^Cofnij')).click(); await wait(pg, "() => !document.querySelector('.hz-view .ck[aria-pressed=\"true\"]')"); ok((await pg.evaluate(EV, 'mpw.done'))[-1]['done'] is False, f'{tag}: „Cofnij” z komunikatu')
    # Zaległe: najstarsze pierwsze; odhaczenie zmniejsza licznik, okno „Plan nadrabiania” to ta sama lista
    await go(pg, 'mpw?v=zalegle', '.hz-view.is-zalegle .hz-row'); ok(await pg.locator('.hz-view .hz-row').count() == len(due) and due[0]['temat'] in re.sub(r'\s+', ' ', await pg.locator('.hz-view .hz-row').first.text_content()), f'{tag}: {len(due)} zaległych, od najstarszego')
    await pg.locator('.hz-view .hz-row .ck').first.click(); await wait(pg, "t => document.querySelector('.hz-view h2').textContent.includes(t)", blk(len(due) - 1))
    await pg.get_by_role('button', name='Plan nadrabiania').click(); await pg.wait_for_selector('dialog[open] .hz-row'); ok(await pg.locator('dialog[open] .hz-row').count() == len(due) - 1, f'{tag}: „Plan nadrabiania” z tą samą listą')
    await pg.locator('dialog[open] .hz-row .ck').first.click(); await wait(pg, "t => document.querySelector('.hz-view h2').textContent.includes(t)", blk(len(due) - 2)); await pg.keyboard.press('Escape'); await pg.wait_for_function("!document.querySelector('dialog[open]')")
    ok(len(await pg.evaluate(EV, 'mpw.done')) == 4, f'{tag}: odhaczenie w oknie zapisane i widoczne pod spodem')
    # Dziennik błędów: filtr, szukanie, eksport; import v3 tylko w CFA; dzienniki osobne
    await go(pg, 'mpw?v=log', '.hz-form')
    for t, k in (('[TEST] próg', 'pośpiech'), ('[TEST] duration', 'brak wiedzy')):
        await pg.locator('.hz-form input:not([type=date])').first.fill(t); await pg.locator('.hz-form select').select_option(k); await pg.get_by_role('button', name='Dodaj wpis').click(); await pg.locator('.hz-err li', has_text=t).wait_for()
    await pg.get_by_role('searchbox', name='Szukaj w dzienniku błędów').fill('duration'); await wait(pg, "() => document.querySelectorAll('.hz-err li').length === 1"); ok('lq=duration' in pg.url and '[TEST] duration' in await text(pg, '.hz-err'), f'{tag}: szukanie w dzienniku, filtr w adresie')
    async with pg.expect_download() as dl: await pg.get_by_role('button', name='Eksport CSV').click()
    f = await dl.value; csv = open(await f.path(), encoding='utf-8-sig').read(); ok(f.suggested_filename == 'error-log-mpw.csv' and csv.count('[TEST]') == 2, f'{tag}: eksport CSV wszystkich wpisów')
    imp = await pg.get_by_role('button', name='Import CSV (v3)').count(); await go(pg, 'cfa?v=log', '.hz-form'); await wait(pg, "() => document.querySelector('.hz-mh').textContent.includes('Egzamin CFA')")
    ok(imp == 0 and await pg.get_by_role('button', name='Import CSV (v3)').count() == 1 and 'jest pusty' in await text(pg, '.hz-view'), f'{tag}: import v3 tylko w CFA, dziennik CFA bez wpisów MPW')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_widoki(pw, w, engine='chromium'):
    tag = f'Nauka, widoki {w} px {engine}'; b, pg, errs = await boot(pw, w, 'light', at(*D, 16, 52), data=False, engine=engine); head = lambda: text(pg, '.hz-view > .hz-mute')
    if w >= 1000:   # pigułka „na żywo” nie powtarza panelu bieżącego bloku, ale wraca przy innym bloku i w innych widokach
        pill = "() => { const e = document.querySelector('.lv'); return !!e && !e.hidden; }"; seen = []
        for r, sel in (('mpw', '.is-panel .is-live'), ('mpw?v=dzien&d=2027-01-13', '.is-panel'), ('mpw?v=plan', '.hz-mk')): await go(pg, r, sel); await pg.wait_for_timeout(200); seen.append(await pg.evaluate(pill))
        ok(seen == [False, True, True], f'{tag}: pigułka tylko tam, gdzie panel nie pokazuje bieżącego bloku ({seen})')
    for m in ('mpw', 'cfa'):
        # Harmonogram: liczby każdego filtra z pliku planu
        await go(pg, f'{m}?v=harmonogram', '.hz-wk'); await wait(pg, "t => document.querySelector('.hz-view > .hz-mute').textContent.startsWith(t)", blk(len(B[m]))); bad = []
        for key, label in (('kategoria', 'Kategoria'), ('tryb', 'Tryb')):
            for v, k in collections.Counter(x[key] for x in B[m]).items():
                await pg.get_by_role('combobox', name=label).select_option(v); t = await head()
                if not t.startswith(blk(k) + ','): bad.append(f'{v}: {t} ≠ {k}')
            await pg.get_by_role('combobox', name=label).select_option('')
        ok(not bad, f'{tag} {m}: liczby bloków w każdej kategorii i trybie ({bad[:3]})')
        late = sum(x['data'] < DAY for x in B[m]); await pg.get_by_role('combobox', name='Status').select_option('zal'); ok((await head()).startswith(blk(late) + ',') and 'zal=1' in pg.url, f'{tag} {m}: status „zaległe” — {late}, filtr w adresie')
        await pg.get_by_role('combobox', name='Status').select_option(''); old = pg.get_by_role('button', name=re.compile('^Pokaż minione tygodnie')); await old.click(); await old.wait_for(state='detached'); ok(on(m, B[m][0]['data'])[0]['temat'] in re.sub(r'\s+', ' ', await pg.locator('.hz-wks').text_content()), f'{tag} {m}: minione tygodnie po rozwinięciu')
        # Kalendarz: każdy dzień planu, arkusze i egzamin
        await go(pg, f'{m}?v=kalendarz&mm=1', '.hz-mos'); dni = len({x['data'] for x in B[m]}); n = await pg.evaluate("[document.querySelectorAll('a.hz-cd').length, document.querySelectorAll('.hz-cd.is-exam').length, [...document.querySelectorAll('.hz-cd em')].filter(e => e.textContent === 'arkusz').length, document.querySelectorAll('.hz-cd-w i').length]")
        ok(n == [dni + 1, 1, {'mpw': 5, 'cfa': 3}[m], len(B[m])], f'{tag} {m}: kalendarz — {dni} dni z blokami i egzamin, arkusze, {len(B[m])} bloków ({n})')
        await go(pg, f'{m}?v=plan', '.hz-ph'); t = re.sub(r'\s+', ' ', await pg.locator('.hz-view').text_content()); names = {x['etap'] for x in B[m] if x.get('etap')}
        ok(all(x in t for x in names) and await pg.locator('.hz-ph li').count() == len(names) and await pg.locator('.hz-mk li').count() == {'mpw': 5, 'cfa': 3}[m], f'{tag} {m}: Plan — {len(names)} etapów i arkusze')
        # Suwaki: klawiatura i mysz albo dotyk; odczyt zgodny z planem
        for lab, end in ((re.compile('do egzaminu, dzień po dniu'), 'egzamin'), ('Bloki narastająco', f'plan {len(B[m])}')):
            s = pg.get_by_role('slider', name=lab).first; await s.focus(); await pg.keyboard.press('End'); a = await s.get_attribute('aria-valuetext'); await pg.keyboard.press('ArrowLeft'); c = await s.get_attribute('aria-valuetext'); await pg.keyboard.press('Home'); z = await s.get_attribute('aria-valuetext')
            box = await s.bounding_box(); await s.scroll_into_view_if_needed(); box = await s.bounding_box(); await pg.mouse.move(box['x'] + box['width'] * .5, box['y'] + box['height'] * .6); p = await s.get_attribute('aria-valuetext')
            ok(end in a and len({a, c, z, p}) == 4, f'{tag} {m}: suwak — End, strzałka, Home, wskaźnik ({a} | {c} | {z} | {p})')
    await go(pg, 'mpw', '.hz-mh .hz-pb'); s = pg.locator('.hz-mh .hz-pb'); await s.focus(); await pg.keyboard.press('End'); await pg.keyboard.press('ArrowLeft'); await pg.keyboard.press('Enter'); await wait(pg, "() => location.hash.includes('d=2027-03-19')"); await wait(pg, "n => document.querySelectorAll('.hz-view.is-dzien .hz-row').length === n", len(on('mpw', '2027-03-19'))); ok(True, f'{tag}: Enter na panoramie otwiera wybrany dzień')
    # Pisanie obu prac: 113 dni, 286 h 12 min (raport D-136, CSV)
    await pg.get_by_role('navigation', name='Plan nauki').get_by_role('link', name='Praca dyplomowa').click(); await pg.wait_for_selector('.hz-view.is-praca'); t = await text(pg, '.hz-mh'); sums = [re.sub(r'\s+', ' ', x) for x in await pg.locator('.hz-tw-m li > b').all_text_contents()]
    total = sum(int(x.split(' h ')[0]) * 60 + int(x.split(' h ')[1].split()[0]) if ' h ' in x else int(x.split()[0]) for x in sums); ok('15.02.2027' in t and '07.06' in t and '31.08' in t and len(sums) == 113 and total == 286 * 60 + 12, f'{tag}: pisanie prac — {len(sums)} dni, {total} min, terminy 15.02, 07.06, 31.08 ({t[:200]})')
    n0 = len(await pg.evaluate(EV, 'mpw.done')) + len(await pg.evaluate(EV, 'setting')); ok(n0 == 0 and await pg.locator('.hz-view.is-praca .ck').count() == 0, f'{tag}: oglądanie niczego nie zapisuje')
    # Stany planu i wejście „Nauka” zależnie od daty
    for d, h, route, want in (((2026, 12, 1), 10, 'mpw', ['26', 'Start planu', '27.12.2026']), ((2027, 3, 20), 9, 'mpw', ['0 dni', 'Egzamin MPW dziś', '11:00']), ((2027, 6, 22), 10, 'cfa', ['Po egzaminie', '13.05.2027'])):
        await clock(pg, d, h, 0, route, '.hz-mh'); t = await text(pg, '.hz-mh'); t2 = re.sub(r'(\d)(dni)', r'\1 \2', t); ok(all(x in t2 for x in want), f'{tag}: stan {d} {route} ({t[:90]})')
    if w < 700:
        for d, want in (((2027, 1, 12), '#/mpw'), ((2027, 4, 7), '#/cfa'), ((2027, 6, 1), '#/praca')):
            await clock(pg, d, 10, 0, 'dieta', '.tabs'); a = await pg.locator('.tabs a', has_text='Nauka').get_attribute('href'); ok(a == want, f'{tag}: „Nauka” w pasku {d} → {a}')
    ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_skupienie(pw, w, engine='chromium'):
    tag = f'Skupienie {w} px {engine}'; b, pg, errs = await boot(pw, w, 'dark', at(*D, 16, 52), data=False, engine=engine); l = on('mpw', DAY); q = PLAN['mpw'][(DAY, 'Q')]; F = '.hz-scene.is-focus'
    clk = lambda: pg.locator('.hz-fx-t b').text_content(); cur = lambda: text(pg, '.hz-fx-g b')
    await go(pg, 'mpw', ROW); await pg.locator('main').get_by_role('link', name='Tryb skupienia').first.click(); await pg.wait_for_selector(f'{F} h1'); lit = await pg.locator('.hz-mn .is-on').count(); sec = lambda t: int(t.split(':')[0]) * 60 + int(t.split(':')[1])
    ok(await cur() == 'MPW, blok Q' and await text(pg, f'{F} h1') == q['temat'] and await clk() == '41:00' and lit == 12 and await pg.locator('.hz-mn i').count() == 53, f'{tag}: blok Q w toku, 41:00, 12 z 53 minut zapalonych ({await clk()}, {lit})')
    t = re.sub(r'\s+', ' ', await pg.locator('.hz-fx-r').text_content()); ok(q['zadania'] in t and re.search(r's\. ([\d–, ]*\d)', q['do_przeczytania']).group(1) in t and q['kryterium_ukonczenia'] in t, f'{tag}: strony, zadania i kryterium bez rozwijania')
    # Minutnik: start, pauza, wznowienie, bieg po wyjściu; koniec z komunikatem
    await pg.get_by_role('button', name='Start 41 min').click(); await pg.clock.run_for(65000); a = sec(await clk()); await pg.get_by_role('button', name='Pauza').click(); p = sec(await clk()); await pg.clock.run_for(30000); ok(2390 <= a <= 2396 and sec(await clk()) == p, f'{tag}: odliczanie i pauza ({a}, {p})')
    await pg.get_by_role('button', name='Wznów').click(); await pg.keyboard.press('Escape'); await pg.wait_for_selector(ROW); await pg.clock.run_for(60000); await pg.evaluate('history.back()'); await pg.wait_for_selector(f'{F} h1'); c = sec(await clk())
    ok(p - 70 <= c <= p - 55 and await pg.get_by_role('button', name='Pauza').count() == 1, f'{tag}: Esc wychodzi, minutnik idzie dalej po powrocie ({p} → {c})')
    await pg.clock.run_for((c + 2) * 1000); await wait(pg, "() => document.querySelector('.hz-fx-t b').textContent === '0:00'"); ok('czas minął' in ' '.join(await pg.locator('.toast').all_text_contents()) and await pg.locator('.hz-mn .is-on').count() == 53, f'{tag}: koniec czasu — komunikat, wszystkie minuty zapalone')
    # Klawiatura i przyciski: poprzedni, następny, Enter zapisuje i przechodzi dalej
    await clock(pg, D, 16, 52, 'mpw?v=fokus', f'{F} h1'); await pg.keyboard.press('ArrowRight'); await wait(pg, "() => document.querySelector('.hz-fx-g b').textContent.endsWith('X')"); u = pg.url; await pg.reload(); await pg.wait_for_selector(f'{F} h1'); ok(await cur() == 'MPW, blok X' and 'b=' in u, f'{tag}: strzałka — następny blok, zostaje po odświeżeniu')
    await pg.get_by_role('button', name='Poprzedni blok').click(); await wait(pg, "() => document.querySelector('.hz-fx-g b').textContent.endsWith('Q')"); await pg.evaluate('document.activeElement.blur()'); await pg.keyboard.press('Enter'); await wait(pg, "() => document.querySelector('.hz-fx-g b').textContent.endsWith('X')"); e = await pg.evaluate(EV, 'mpw.done')
    ok(len(e) == 1 and e[0]['block'] == q['nr'] and e[0]['done'] and e[0]['plan'] == 4, f'{tag}: Enter zapisuje blok i pokazuje następny ({e})')
    await pg.locator('.hz-fx-d button').nth([x['blok'] for x in l].index('Q')).click(); await pg.get_by_role('button', name='Wykonany, cofnij').click(); await pg.get_by_role('button', name='Blok wykonany').wait_for(); ok((await pg.evaluate(EV, 'mpw.done'))[-1]['done'] is False, f'{tag}: cofnięcie z wykonanego bloku')
    if w < 700 and engine == 'chromium':
        box = await pg.locator('.hz-fx-u h1').bounding_box(); cdp = await pg.context.new_cdp_session(pg); y = box['y'] + 10
        for kind, x in [('touchStart', 60)] + [('touchMove', x) for x in range(80, 330, 25)] + [('touchEnd', None)]: await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if x is None else [{'x': x, 'y': y}]})
        await wait(pg, "() => document.querySelector('.hz-fx-g b').textContent.endsWith('X')"); ok((await pg.evaluate(EV, 'mpw.done'))[-1]['done'] is True, f'{tag}: przesunięcie w prawo zapisuje blok')
    # Koniec dnia i dzień bez bloków
    for x in range(8):
        if not await pg.get_by_role('button', name='Blok wykonany').count(): break
        c = await cur(); await pg.get_by_role('button', name='Blok wykonany').click(); await wait(pg, "c => document.querySelector('.hz-fx-g b').textContent !== c", c)
    await pg.wait_for_selector('.hz-fx-e'); ok('Dziś nie ma już bloków nauki' in await text(pg, '.hz-fx-e') and await pg.locator('.hz-fx-d .is-on').count() == len(l), f'{tag}: pusty stan po ostatnim bloku'); await pg.get_by_role('link', name='Wróć do planu').click(); await pg.wait_for_selector(ROW)
    await go(pg, 'mpw?v=fokus&d=2026-12-26', '.hz-fx-e'); ok('Dzień bez bloków nauki' in await text(pg, '.hz-fx-e'), f'{tag}: dzień bez bloków'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

VIEWS = ['mpw', 'mpw?v=zalegle', 'mpw?v=harmonogram', 'mpw?v=kalendarz', 'mpw?v=log', 'mpw?v=plan', 'praca', 'mpw?v=fokus', 'cfa', 'cfa?v=harmonogram', 'cfa?v=kalendarz', 'cfa?v=plan', 'cfa?v=fokus&d=2027-01-11']
SMALL = """() => [...document.querySelectorAll('main :is(button, select, input:not([type=hidden]), .hz-btn, .hz-round, .hz-tabs a, a.hz-cd)')].filter(e => e.getClientRects().length).map(e => [e, (e.matches('.hz-se-f input, .hz-zp-q input, .hz-zk-q input, .hz-us-k input, .chk input') ? e.closest('label') || e.parentElement : e).getBoundingClientRect()]).filter(([e, r]) => (r.height < 43.5 || r.width < (e.matches('.hz-cd') ? 38 : 43.5)) && !e.matches('.hz-row-b') && r.height > 0).map(([e, r]) => `${e.className || e.tagName} „${(e.textContent || '').slice(0, 20)}” ${Math.round(r.width)}×${Math.round(r.height)}`)"""
CUT = """() => { const out = []; for (const e of document.querySelectorAll('main :is(h1, h2, h3, p, b, strong, dd, dt, a, button, time, li, span)')) { if (!e.getClientRects().length || e.closest('.sr-only, .hz-tabs, .hz-fx-d, .hz-w-r, svg') || e.matches('.sr-only')) continue; const s = getComputedStyle(e), r = e.getBoundingClientRect();
  if (s.display !== 'inline' && e.clientWidth && e.scrollWidth > e.clientWidth + 1 && s.overflowX === 'visible') out.push('poza polem: ' + e.className + ' „' + e.textContent.slice(0, 24) + '”'); if ((r.right > innerWidth + 1 || r.left < -1) && !e.closest('.hz-tab-o')) out.push('poza oknem: ' + e.className + ' „' + e.textContent.slice(0, 24) + '”'); } return [...new Set(out)]; }"""
OPEN = "document.querySelectorAll('.hz-view .hz-row [aria-expanded=\"false\"]').forEach((e, i) => { if (i < 2) e.click(); })"   # dwa wiersze z rozwiniętymi szczegółami
async def run_rozmiary(pw, sizes, big=False):
    b, pg, errs = await boot(pw, sizes[0], 'light', at(*D, 16, 52), data=False); wide, small, cut = [], [], []
    if big: await pg.add_init_script("addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '125%'; })")
    for w in sizes:
        await pg.set_viewport_size({'width': w, 'height': 844 if w < 700 else 900}); await pg.goto(URL + '#/wiecej'); await pg.reload()
        for r in VIEWS:
            await go(pg, r, '.hz-scene'); await pg.evaluate(OPEN); await pg.wait_for_timeout(130); k = f'{w} {r}'
            if await pg.evaluate('document.documentElement.scrollWidth > innerWidth'): wide.append(k)
            small += [f'{k}: {x}' for x in await pg.evaluate(SMALL)]; cut += [f'{k}: {x}' for x in await pg.evaluate(CUT)]
    t = f"Nauka, okno {', '.join(map(str, sizes))} px{', pismo 125%' if big else ''}"; ok(not wide, f'{t}: bez przewijania w poziomie ({wide[:4]})'); ok(not cut, f'{t}: teksty mieszczą się w polach ({cut[:5]})'); ok(not small, f'{t}: cele dotyku ≥ 44 px ({small[:5]})'); ok(not errs, f'{t}: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_jezyk(pw):
    b, pg, errs = await boot(pw, 390, 'dark', at(*D, 16, 52), data=False); bad, k = [], 0
    for d, h, m in ((D, 16, 52), ((2026, 12, 1), 10, 0), ((2026, 12, 22), 7, 0), ((2027, 2, 21), 17, 0), ((2027, 3, 20), 9, 0), ((2027, 4, 7), 15, 45), ((2027, 5, 13), 8, 0), ((2027, 6, 22), 10, 0), ((2027, 9, 1), 10, 0)):
        await pg.clock.set_system_time(at(*d, h, m)); await pg.goto(URL + '#/wiecej'); await pg.wait_for_selector('.more-list, .hz-wg')
        for r in VIEWS:
            if 'harmonogram' in r and d != D: continue
            await go(pg, r, '.hz-scene'); await pg.wait_for_timeout(60); t = (await pg.evaluate("document.querySelector('main').innerText")).replace('\xa0', ' '); k += len(t); lab = f'{d} {r}'
            for x in re.findall(r'.{0,18}(?:\bnull\b|undefined|NaN|\bfalse\b|\btrue\b|\[object).{0,18}', t) + re.findall(r'\d{4}-\d\d-\d\d', t) + re.findall(r'\d %', t) + re.findall(r'[\U0001F300-\U0001FAFF]', t) + re.findall(r' \. |,,|\.\.(?!\.)', t): bad.append(f'{lab}: „{x}”')
            z = odmiana_zla(t); bad += [f'{lab}: {x}' for x in (z if isinstance(z, (list, set, tuple)) else [z] if z else [])]
    ok(k > 60000 and not bad, f'Nauka, język: odmiana, zapis liczb i dat, bez artefaktów — {k} znaków ({bad[:6]})'); ok(not errs, f'Nauka, język: brak błędów w konsoli ({errs[:2]})'); await b.close()

async def run_kontrast(pw, w, theme):
    b, pg, errs = await boot(pw, w, theme, at(*D, 16, 52), data=False); bad, n = [], 0
    await go(pg, 'mpw?v=dzien&d=2027-01-11', f'{ROW} .ck'); await pg.get_by_role('button', name='Oznacz cały dzień').click(); await pg.locator('.toast').wait_for()
    await go(pg, 'mpw?v=log', '.hz-form'); await pg.locator('.hz-form input:not([type=date])').first.fill('[TEST] temat'); await pg.locator('.hz-form textarea').fill('[TEST] reguła'); await pg.get_by_role('button', name='Dodaj wpis').click(); await pg.wait_for_selector('.hz-err li')
    for r in VIEWS + ['mpw?v=dzien&d=2027-01-11', 'mpw?v=fokus&d=2027-01-11&x=1']:
        await go(pg, r, '.hz-scene'); await pg.evaluate(OPEN); await pg.wait_for_timeout(200); n += await contrast(pg, r, bad, '.tabs, .lv, .toast, .appbar { display: none !important; } .hz-wk ~ .hz-wk ~ .hz-wk { display: none; } .hz-view .is-panel, .hz-view .is-side { max-height: none !important; }')
    await b.close(); seen = {}
    for x in bad: seen.setdefault(x.split('[')[-1], []).append(x)
    for v in list(seen.values())[:30]: print('   ', v[0], f'(×{len(v)})' if len(v) > 1 else '')
    ok(not bad, f'Nauka {w} px {theme}: kontrast {n} wierszy tekstu z pikseli — poniżej progu: {len(bad)}'); ok(not errs, f'Nauka {w} px {theme}: brak błędów w konsoli ({errs[:2]})')

PARTS = {'zapisy': lambda pw: [run_zgodnosc(pw), run_zapisy(pw, 390), run_zapisy(pw, 1280)], 'widoki': lambda pw: [run_widoki(pw, 390), run_widoki(pw, 1280)], 'skupienie': lambda pw: [run_skupienie(pw, 390), run_skupienie(pw, 1280)],
  'rozmiary': lambda pw: [run_rozmiary(pw, (320, 375, 390)), run_rozmiary(pw, (768, 1000, 1280, 1440, 1920)), run_rozmiary(pw, (375, 1280), True)], 'jezyk': lambda pw: [run_jezyk(pw)],
  'kontrast-390': lambda pw: [run_kontrast(pw, 390, 'dark'), run_kontrast(pw, 390, 'light')], 'kontrast-1280': lambda pw: [run_kontrast(pw, 1280, 'dark'), run_kontrast(pw, 1280, 'light')],
  'webkit': lambda pw: [run_zapisy(pw, 390, 'webkit'), run_widoki(pw, 390, 'webkit'), run_skupienie(pw, 390, 'webkit'), run_skupienie(pw, 1280, 'webkit')]}
async def main():
    want = sys.argv[1:] or [k for k in PARTS if k != 'webkit']
    if bad_arg := set(want) - set(PARTS): sys.exit(f'Nieznane części: {sorted(bad_arg)}')
    async with async_playwright() as pw:
        jobs = [j for k in want for j in PARTS[k](pw)]
        for i in range(0, len(jobs), 3): await asyncio.gather(*jobs[i:i + 3])
    bad = [m for c, m in results if not c]
    print(f'\nHoryzont, moduły: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)

if __name__ == '__main__': asyncio.run(main())
