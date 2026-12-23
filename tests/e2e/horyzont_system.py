"""D-131 „Horyzont”, etap 5: Kalendarz, Pielęgnacja, Więcej i Ustawienia — działanie, liczby z danych planu, zapisy te same co w stylu „Poprzedni”.
Uruchomienie: python3 tests/e2e/horyzont_system.py [kalendarz] [pielegnacja] [wiecej] [ustawienia]. Wygląd: horyzont_ekrany.py kalendarz pielegnacja wiecej. Dane syntetyczne (plan pielęgnacji: synthetic_care_plan)."""
import asyncio, json, os, re, sys
os.environ.setdefault('LOOK', 'horyzont')
import fixtures
from horyzont import URL, ROOT, at, boot, ok, results
from horyzont_zapasy import evs, go, text, wait
from hz_seed import seed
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
    n = len(await evs(pg, 'mpw.done')); late = pg.locator('.hz-kp .ck[aria-pressed=false]').first; await late.click(); await pg.wait_for_timeout(250); ok(len(await evs(pg, 'mpw.done')) + len(await evs(pg, 'cfa.done')) > n, f'{tag}: blok odhaczony w podglądzie zapisuje zwykłe zdarzenie planu')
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
    await pg.get_by_role('button', name='Cofnij całą porę').click(); await wait(pg, "() => document.querySelector('#pg-rano header p').textContent.replace(/\s/g, ' ') === '0 z 3'"); ok('0 z 5' in re.sub(r'\s+', ' ', await num()), f'{tag}: „Cofnij całą porę”'); await pg.locator('#pg-rano').get_by_role('button', name='Odhacz całą porę').click(); await wait(pg, "() => document.querySelector('#pg-rano header p').textContent.replace(/\s/g, ' ') === '3 z 3'")
    await pg.locator('#pg-dzien .hz-tile').last.click(); await pg.wait_for_timeout(250); ok('3 z 5' in re.sub(r'\s+', ' ', await num()) and await pg.locator('#pg-dzien .is-done').count() == 1, f'{tag}: krok doraźny poza postępem'); await pg.locator('#pg-rano .timer-b').click(); await pg.clock.run_for(3000); ok(re.match(r'9:5\d', await text(pg, '#pg-rano .timer-v')) is not None, f'{tag}: odczekanie w wierszu')
    await go(pg, 'pielegnacja?v=fokus&p=rano', '.hz-fx-e'); ok('Rano: gotowe' in await text(pg, '.hz-fx-e') and 'Odczekaj po' in await text(pg, '.hz-fx-w') and '9:5' in await text(pg, '.hz-fx-pt'), f'{tag}: rutyna, koniec i ten sam minutnik co na liście')
    await go(pg, 'pielegnacja?v=fokus&p=rano&d=2027-01-13', '.hz-fx-u'); ok('Krok 1 z 3' in await text(pg, '.hz-fx-n') and 'krok poranny 1' in await text(pg, 'h1'), f'{tag}: rutyna innego dnia'); await pg.keyboard.press('Enter'); await wait(pg, "() => document.querySelector('.hz-fx-n').textContent.replace(/\s/g, ' ').includes('Krok 2')"); await pg.get_by_role('button', name='Krok wykonany').click()
    await wait(pg, "() => document.querySelector('.hz-fx-w') && document.querySelector('.hz-fx-n').textContent.replace(/\s/g, ' ').includes('Krok 3')"); ok('10:00' in await text(pg, '.hz-fx-pt') or '9:5' in await text(pg, '.hz-fx-pt'), f'{tag}: odliczanie rusza samo po kroku z odczekaniem'); await pg.keyboard.press('Escape'); await wait(pg, "() => location.hash === '#/pielegnacja?d=2027-01-13' && document.querySelectorAll('#pg-rano .is-done').length === 2"); ok(True, f'{tag}: wyjście wraca do dnia, zapis wspólny z listą')
    await go(pg, 'pielegnacja?v=tydzien', '.hz-cg'); C = fixtures.synthetic_care_plan()['steps']; due = sum(1 for s in C if not s.get('asNeeded') and s.get('until', '9') >= '2027-01-11' for d in range(1, 8) if not s.get('days') or d in s['days']); cell = lambda s: pg.locator(f'.hz-cg-c i.{s}').count()
    ok(f'z {due}' in re.sub(r'\s+', ' ', await num()) and await cell('is-on') + await cell('is-due') + await cell('is-miss') == due, f'{tag}: tydzień, {due} pól z planu'); await go(pg, 'pielegnacja?v=tydzien&d=2027-01-05', '.hz-cg'); ok(await cell('is-miss') > 0 and await cell('is-due') == 0, f'{tag}: miniony tydzień z kreskami')
    await go(pg, 'pielegnacja?v=produkty', '.hz-cp'); ok(await pg.locator('.hz-cp > ul > li').count() == 5 and 'Nieprzypisany' in await text(pg, '#pg-p-p\\.t5') and 'użyty' in await text(pg, '#pg-p-p\\.t1'), f'{tag}: produkty z użyciem'); await pg.locator('.hz-cp-t select').select_option('zapas'); await wait(pg, "() => document.querySelectorAll('.hz-cp > ul > li').length === 1"); ok('s=zapas' in pg.url, f'{tag}: filtr statusu w adresie')
    await go(pg, 'pielegnacja?v=plan', '.hz-cp'); n = await pg.locator('.hz-cp > ul > li').count(); ok(n == 10 and await pg.locator('.hz-pd li').count() == 2, f'{tag}: plan, 10 kroków i 2 okresy'); await pg.get_by_role('button', name=re.compile('Edytuj krok.*krok doraźny')).click(); await pg.locator('dialog input').first.fill('[DANE TESTOWE] krok zmieniony'); await pg.locator('dialog').get_by_role('button', name=re.compile('^Zapisz')).click(); await wait(pg, "() => document.querySelector('main').textContent.includes('zmieniony')"); ok(await pg.locator('.hz-cp > ul > li').count() == n, f'{tag}: edycja kroku')
    async with pg.expect_download() as dl: await pg.get_by_role('button', name='Eksport planu').click()
    x = json.loads(open(await (await dl.value).path(), encoding='utf8').read()); ok(x['format'] == '2027-care' and len(x['steps']) == 10 and len(x['products']) == 5, f'{tag}: eksport planu')
    await go(pg, 'pielegnacja?d=2026-11-23', '.hz-mp.is-care'); ok(await pg.locator('.hz-mp.is-care').count() == 1 and await pg.get_by_role('link', name='Poprzedni dzień').count() == 0, f'{tag}: Dzień zero tylko wieczorem'); await go(pg, 'pielegnacja?d=2026-11-22', '.hz-mh'); ok('Poza planem' in await text(pg, '.hz-mh'), f'{tag}: dzień poza planem'); ok(not errs, f'{tag}: brak błędów w konsoli ({errs[:2]})'); await b.close()

W = lambda f: lambda pw: [f(pw, 390), f(pw, 1280)]
PARTS = {'kalendarz': W(run_kalendarz), 'pielegnacja': W(run_pielegnacja)}
async def main():
    want = sys.argv[1:] or list(PARTS)
    if bad_arg := set(want) - set(PARTS): sys.exit(f'Nieznane części: {sorted(bad_arg)}')
    async with async_playwright() as pw:
        jobs = [j for p in want for j in PARTS[p](pw)]
        for i in range(0, len(jobs), 3): await asyncio.gather(*jobs[i:i + 3])
    bad = [m for c, m in results if not c]; print(f'\nHoryzont, system: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)
if __name__ == '__main__': asyncio.run(main())
