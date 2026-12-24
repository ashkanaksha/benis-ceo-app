# Builds app/data.js for the Benis CEO demo app from the vault's extracted JSON.
# Run: python build_data.py   (from the app folder)
import json, os, re
B = os.path.join(os.path.dirname(__file__), '..', 'benis vault', 'build')
L = lambda f: json.load(open(os.path.join(B, f), encoding='utf-8'))
ag, dl, rz, mz, sm = L('data.json'), L('delavari.json'), L('rezaei.json'), L('mirzaei.json'), L('strategy_model.json')
M = 7

R2P = {'رشت': 'گیلان', 'ساری': 'مازندران', 'بابل': 'مازندران', 'نوشهر': 'مازندران', 'گرگان': 'گلستان',
       'اردبیل': 'اردبیل', 'ارومیه': 'آذربایجان غربی', 'تبریز': 'آذربایجان شرقی', 'قزوین': 'قزوین'}
RZP = {'مشهد': 'خراسان رضوی', 'بندرعباس': 'هرمزگان', 'کرمان': 'کرمان', 'شیراز': 'فارس', 'اصفهان': 'اصفهان',
       'اراک': 'مرکزی', 'کرمانشاه': 'کرمانشاه', 'کاشمر': 'خراسان رضوی', 'نیشابور': 'خراسان رضوی', 'همدان': 'همدان'}
MZN = {'غرب': 'تهران غرب', 'جنوب': 'تهران جنوب', 'شرق': 'تهران شرق', 'مرکز': 'تهران مرکز', 'کرج': 'کرج'}

units = []  # {n,p,ch,m[7],r[7]|null,c[7]|null,t[7]|null}
# channel ag: provincial agents, merged by city
agm = {}
for a in ag['agents']:
    n = a['area'] if a['area'] != 'کل استان' else 'استان ' + a['prov']
    n = n.replace('خرم آباد', 'خرم‌آباد')
    u = agm.setdefault(n, {'n': n, 'p': a['prov'], 'ch': 'ag', 'm': [0]*M, 't': [0]*M, 'r': None, 'c': None, 'k': 0})
    u['k'] += 1
    for i in range(M):
        u['m'][i] += a['sales'][i] or 0; u['t'][i] += a['target'][i] or 0
units += agm.values()
for n, v in dl['years']['1405'].items():
    units.append({'n': n, 'p': R2P[n], 'ch': 'r2', 'm': v['k'][:M], 'r': [round(x/1e9, 2) for x in v['r'][:M]], 'c': v['c'][:M], 't': None})
for n, v in rz['b'].items():
    units.append({'n': n, 'p': RZP[n], 'ch': 'rz', 'm': v['k'][:M], 'r': [round(x/1e9, 2) for x in v['r'][:M]], 'c': v['c'][:M], 't': None})
for k, v in mz['regions'].items():
    s = [0]*M
    for code, arr in v.items():
        for i in range(M): s[i] += arr[i] or 0
    units.append({'n': MZN[k], 'p': 'البرز' if k == 'کرج' else 'تهران', 'ch': 'mz', 'm': [round(x) for x in s], 'r': None, 'c': None, 't': None})
for u in units: u.pop('k', None)

# Region-2 history (same 7 months, 3 years)
hist = {}
# like-for-like: only branches present in all three years (1404 also held Mashhad, Hamadan and agents; Qazvin is new in 1405)
HB = [b for b in dl['years']['1405'] if all(b in dl['years'][y] for y in ('1403', '1404'))]
site = {s['sku']: s['img'] for s in L('site_catalog.json') if s['sku'] and s.get('img')}
for y in ('1403', '1404', '1405'):
    Y = dl['years'][y]
    hist[y] = {'k': [sum(Y[c]['k'][i] for c in HB) for i in range(M)],
               'r': [round(sum(Y[c]['r'][i] for c in HB)/1e9, 1) for i in range(M)],
               'c': [sum(Y[c]['c'][i] for c in HB) for i in range(M)]}

short = lambda s: re.sub(r'\s+', ' ', re.split(r'[(（]', s)[0]).strip()
prods = []
for p in sm['products']:
    prods.append({'c': p['c'], 'n': short(p['n']), 'fn': p['n'], 'f': p['f'], 'tot': p['tot'], 'm': p['m'],
                  'abc': p.get('abc'), 'mom': p.get('mom'), 'w': p.get('w'), 'pcs': p.get('pcs'),
                  'rpk': p.get('rpk'), 'disc': p.get('disc'), 'gift': p.get('gift'),
                  'dc': p.get('dc'), 'dv': p.get('dv'), 'dg': p.get('dg'), 'r': p.get('r'), 'k2': p.get('k2'),
                  'roles': p.get('roles', []), 'newm': p.get('newm'), 'rkg': p.get('rkg'), 'img': site.get(str(p['c'])), 'gap': p.get('gap')})
fam = {k: {x: v[x] for x in ('n', 'tot', 'sh', 'sku', 'A', 'C', 'disc', 'gift', 'netb', 'm', 'mom', 'top', 'rkg')} for k, v in sm['fam'].items()}
for f in fam.values(): f['top'] = [short(t) for t in f['top']]

out = {'months': dl['months'][:M], 'units': units, 'hist': hist, 'hb': HB, 'prods': prods, 'fam': fam,
       'active': ag['active'][:M]}
js = 'window.BENIS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';'
open(os.path.join(os.path.dirname(__file__), 'data.js'), 'w', encoding='utf-8').write(js)
tot = sum(sum(u['m']) for u in units)
print('units', len(units), 'total cartons', round(tot), 'products', len(prods), 'bytes', len(js.encode()))

# logo (128px base64) for the app header
b64 = open(os.path.join(B, 'benis.b64'), encoding='utf-8').read().strip()
if not b64.startswith('data:'): b64 = 'data:image/png;base64,' + b64
open(os.path.join(os.path.dirname(__file__), 'data.js'), 'a', encoding='utf-8').write('\nwindow.BENIS_LOGO=' + json.dumps(b64) + ';')
