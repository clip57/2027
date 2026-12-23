"""D-129: syntetyczne zdarzenia do sprawdzania ekranów „Horyzontu” — wykonane bloki nauki, serie i czas treningów, stany zapasów, kroki Meal Prep (wartości z prostego wzoru, bez danych użytkownika)."""
import datetime as dt, json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from horyzont import ROOT
SEED = """async evs => { const q = indexedDB.open('p2027'); await new Promise(r => q.onsuccess = r); const t = q.result.transaction('events', 'readwrite'); evs.forEach(e => t.objectStore('events').put(e)); await new Promise(r => t.oncomplete = r); q.result.close(); }"""
WD = {1: 'pon', 2: 'wt', 3: 'sr', 5: 'pt', 6: 'sob'}; FREE = ('2026-12-12', '2026-12-24')
data = lambda f: json.loads((ROOT / f'src/data/{f}.json').read_text())
phase = lambda day: '0' if day < '2026-12-07' else '1' if day < '2027-01-11' else '2'

DAYS = [0, 1, 2, 3, 3, 5, 6, 8, 9, 11, 12, 14, 17, 21, 26, 34]   # na ile dni wystarcza kolejna pozycja katalogu

def events(day, time, study=True, train=True, sets=5, stock=False, care=False):
    """Zdarzenia sprzed chwili (day, time): bloki nauki poza kilkoma, treningi od 24.11, w dniu `day` pierwsze `sets` serii."""
    out = []; n = 0
    def ev(t, d, at):
        nonlocal n; n += 1; ms = int(dt.datetime.fromisoformat(at + 'T10:00:00+00:00').timestamp() * 1000)
        out.append({'id': f'seed-{n:06d}', 'hlc': f'{ms:013d}:{n:04d}:seeddevice', 'dev': 'seeddevice', 't': t, 'v': 1, 'at': at + 'T10:00:00.000Z', 'd': d})
    for k, plan, miss in (('mpw', 2, {74, 99}), ('cfa', 17, {12, 40})) if study else ():
        for b in data(k)['D']['bloki']:
            if (b['data'], b['godz'][6:11]) < (day, time) and b['nr'] not in miss: ev(f'{k}.done', {'block': b['nr'], 'done': True, 'plan': plan}, b['data'])
    d, last, first, T = dt.date(2026, 11, 24), dt.date.fromisoformat(day), {}, data('training')['days']
    while train and d <= last:
        at, k, c = d.isoformat(), WD.get(d.isoweekday()), 0
        if k and at not in FREE:
            for j, e in enumerate(T[k]):
                week = (d - first.setdefault(e['id'], d)).days // 7; body = k == 'sr'; top = [int(x) for x in re.findall(r'\d+', e['raw'][2] if e.get('raw') else e['reps'])] or [10]
                for q in range(1, e['series'][phase(at)] + 1):
                    c += 1
                    if at == day and c > sets: break
                    ev('train.set', {'date': at, 'ex': e['id'], 'set': q, 'done': True, 'kg': None if body else 20 + 5 * j + 2.5 * (week // 2), 'reps': top[-1] - (q + week) % 3, 'rir': None if body else 2}, at)
            if at < day: ev('train.session', {'date': at, 'start': None, 'end': None, 'minutes': 58 + d.day * 7 % 25}, at)
            if at < day and k == 'sr': ev('train.detail', {'date': at, 'bike': {'hr_avg': 128}}, at)
        d += dt.timedelta(days=1)
    for i, p in enumerate(data('catalog')['items'] if stock else ()):
        if p.get('tracked') is not False: ev('inv.count', {'prod': p['id'], 'qty': round((p.get('daily_v31') or 1) * DAYS[i % len(DAYS)], 1), 'date': day}, day)
    if care:   # plan pielęgnacji z tekstami zastępczymi (fixtures) i odhaczenia od poprzedniego poniedziałku, w dniu `day` tylko rano
        import fixtures; C = fixtures.synthetic_care_plan()
        for kind, l in (('product', C['products']), ('step', C['steps'])):
            for x in l: ev('care.def', {'id': x['id'], 'kind': kind, 'data': {k: v for k, v in x.items() if k != 'id'}}, '2026-11-23')
        a = last - dt.timedelta(days=last.weekday() + 7)
        while a <= last:
            at = a.isoformat(); a += dt.timedelta(days=1)
            for x in C['steps']:
                on = not x.get('asNeeded') and (not x.get('days') or dt.date.fromisoformat(at).isoweekday() in x['days']) and x.get('from', at) <= at <= x.get('until', at)
                if on and at >= '2026-11-24' and (x['pora'] == 'rano' and x['order'] < 3 if at == day else (int(at[8:]) + x['order']) % 5): ev('care.done', {'date': at, 'step': x['id'], 'done': True}, at)
    return out

async def seed(pg, day, time, **k):
    """Zapis wprost do dziennika i przeładowanie — szybciej niż klikanie setek serii."""
    await pg.evaluate(SEED, events(day, time, **k)); await pg.reload(); await pg.wait_for_selector('#main > *')
