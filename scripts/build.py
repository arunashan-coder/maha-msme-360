"""Rebuild public/index.html and public/data/*.csv from public/data/maha_msme_360_data.json.
Usage: python3 -I scripts/build.py   (run from the repository root)"""
import csv, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = os.path.join(ROOT, 'public/data/maha_msme_360_data.json')
d = json.load(open(J, encoding='utf-8'))
t = open(os.path.join(ROOT, 'build/template.html'), encoding='utf-8').read()
g = open(os.path.join(ROOT, 'build/mh_districts.geojson.json'), encoding='utf-8').read()
a = open(os.path.join(ROOT, 'build/app.js'), encoding='utf-8').read()
dj = json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
html = t.replace('__DATA__', dj).replace('__GEO__', g.replace('</', '<\\/')).replace('__APP__', a)
open(os.path.join(ROOT, 'public/index.html'), 'w', encoding='utf-8').write(html)

def wcsv(name, rows, cols):
    with open(os.path.join(ROOT, 'public/data', name + '.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f); w.writerow(cols)
        for r in rows:
            w.writerow([json.dumps(r.get(c), ensure_ascii=False) if isinstance(r.get(c), (list, dict)) else r.get(c) for c in cols])
dist = [dict(x, **{'udyam_' + k: v for k, v in x['udyam_dec2023'].items() if k in ('micro', 'small', 'medium', 'total')}) for x in d['districts']]
wcsv('districts', dist, ['id', 'name', 'division', 'aliases', 'udyam_micro', 'udyam_small', 'udyam_medium', 'udyam_total', 'share_of_state_pct', 'small_medium_share_pct', 'odop'])
wcsv('state_metrics', d['metrics'], ['id', 'label', 'value', 'unit', 'period', 'definition', 'status', 'source', 'note'])
wcsv('audit_previous_report', d['audit'], list(d['audit'][0].keys()))
wcsv('people', d['people'], ['id', 'name', 'designation', 'kind', 'affiliation', 'level', 'status', 'source', 'note', 'email', 'email_note'])
for k in ('schemes', 'money', 'projects', 'sources'):
    cols = []
    for r in d[k]:
        for c in r:
            if c not in cols: cols.append(c)
    wcsv(k, d[k], cols)
if d.get('export_network'):
    wcsv('export_network', d['export_network'], ['id', 'name', 'category', 'owner', 'city', 'district', 'address', 'email', 'serves', 'what', 'msme_use', 'status', 'as_of', 'source', 'note'])
wcsv('opportunities', d['opportunities'], ['id', 'name', 'type', 'department', 'capability', 'pilot_district', 'first_contact', 'confidence', 'evidence'])
print('built index.html (%d bytes) and CSVs' % len(html.encode('utf-8')))
