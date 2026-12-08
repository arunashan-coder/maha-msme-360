"""Structural and evidence checks on the dataset. Exit code 1 on any error.
Usage: python3 -I scripts/validate.py"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(ROOT, 'public/data/maha_msme_360_data.json'), encoding='utf-8'))
E, W = [], []
STAT = {'Verified', 'Corroborated', 'Estimated', 'Historical', 'Unverified', 'Unavailable', 'Disputed', 'Revised'}
src = {s['id']: s for s in d['sources']}
date_re = re.compile(r'^\d{4}-\d{2}-\d{2}$')
def refs(v):
    return [x.strip() for x in str(v or '').split(';') if x.strip() and x.strip() != '-']
def need_src(where, v, required=True):
    ids = refs(v)
    if required and not ids: E.append(f'{where}: no source')
    for i in ids:
        if i not in src: E.append(f'{where}: unknown source id {i}')
for k in ('meta', 'sources', 'metrics', 'districts', 'people', 'schemes', 'money', 'projects', 'opportunities', 'feeds', 'update_log'):
    if k not in d: E.append(f'missing top-level key {k}')
for k in ('research_cutoff', 'last_updated'):
    if not date_re.match(str(d['meta'].get(k, ''))): E.append(f'meta.{k} not YYYY-MM-DD')
for s in d['sources']:
    for f in ('id', 'title', 'org', 'type', 'published', 'retrieved'):
        if not s.get(f): E.append(f'source {s.get("id")}: missing {f}')
    if s.get('url') and not s['url'].startswith('https://'): E.append(f'source {s["id"]}: url must be https')
    if not s.get('url') and s['id'] != 'S48': W.append(f'source {s["id"]}: no url')
ids = [s['id'] for s in d['sources']]
if len(ids) != len(set(ids)): E.append('duplicate source ids')
for coll in ('metrics', 'people', 'schemes', 'money', 'projects', 'opportunities', 'estates', 'institutions', 'associations'):
    seen = set()
    for r in d.get(coll, []):
        if r['id'] in seen: E.append(f'{coll}: duplicate id {r["id"]}')
        seen.add(r['id'])
for m in d['metrics']:
    if m['status'] not in STAT: E.append(f'metric {m["id"]}: bad status {m["status"]}')
    if m['value'] is None and m['status'] != 'Unavailable': E.append(f'metric {m["id"]}: null value must be Unavailable')
    if m['value'] == 0: W.append(f'metric {m["id"]}: value is zero - confirm it is not a missing value')
    if not m.get('period'): E.append(f'metric {m["id"]}: no period')
    need_src(f'metric {m["id"]}', m['source'])
for p in d['people']:
    if p['status'] not in STAT: E.append(f'person {p["id"]}: bad status')
    need_src(f'person {p["id"]}', p['source'])
    if p.get('email') and not p['email'].endswith('@maharashtra.gov.in') and not p['email'].endswith('.gov.in') and not p['email'].endswith('.nic.in'):
        E.append(f'person {p["id"]}: only official government emails may be stored')
    if p.get('phone'): E.append(f'person {p["id"]}: phone numbers are not stored')
for s in d['schemes']:
    need_src(f'scheme {s["id"]}', s['source'], required=s['confidence'] not in ('Unverified', 'Historical'))
MF = ['total_outlay', 'budget_estimate', 'revised_estimate', 'admin_sanction', 'financial_sanction', 'funds_released', 'contract_value', 'actual_expenditure', 'committed_expenditure', 'unspent_balance', 'utilisation_pct']
for m in d['money']:
    need_src(f'money {m["id"]}', m['source'])
    for f in MF:
        if f not in m: E.append(f'money {m["id"]}: missing field {f}')
        elif m[f] is not None and not isinstance(m[f], (int, float)): E.append(f'money {m["id"]}: {f} not numeric')
    if not m.get('fy'): E.append(f'money {m["id"]}: no financial year')
for p in d['projects']:
    need_src(f'project {p["id"]}', p['source'], required=p['status'] != 'Unverified')
    if p.get('live') is True and not (p.get('tender_ref') and p.get('deadline')): E.append(f'project {p["id"]}: live tender needs tender_ref and deadline')
    if p.get('deadline') and not date_re.match(str(p['deadline'])): E.append(f'project {p["id"]}: deadline not YYYY-MM-DD')
if len(d['districts']) != 36: E.append(f'expected 36 districts, found {len(d["districts"])}')
for x in d['districts']:
    u = x['udyam_dec2023']
    if u['micro'] + u['small'] + u['medium'] != u['total']: E.append(f'district {x["name"]}: micro+small+medium != total')
    need_src(f'district {x["name"]}', u['source'])
for k, items in d['feeds'].items():
    for i, it in enumerate(items):
        if not it.get('text'): E.append(f'feed {k}[{i}]: no text')
        if it.get('date') and not date_re.match(it['date']): E.append(f'feed {k}[{i}]: date not YYYY-MM-DD')
        if not refs(it.get('source')) and it.get('status') not in ('Unverified', 'Unavailable'): E.append(f'feed {k}[{i}]: needs a source or an Unverified status')
        need_src(f'feed {k}[{i}]', it.get('source'), required=False)
for o in d['opportunities']:
    if len(o['params']) != len(d['opp_params']): E.append(f'opportunity {o["id"]}: params length')
    if any(not (0 <= v <= 10) for v in o['params']): E.append(f'opportunity {o["id"]}: params must be 0-10')
for u in d['update_log']:
    if not date_re.match(u.get('date', '')): E.append('update_log entry with bad date')
    for c in u.get('changes', []): need_src(f'update_log {u["date"]}', c.get('source'), required=False)
txt = json.dumps({k: d[k] for k in ('feeds', 'update_log')}, ensure_ascii=False)
if '—' in txt or '!' in txt: E.append('feeds/update_log text contains an em dash or exclamation mark')
names = {x['name'] for x in d['districts']}
xids = set()
for x in d.get('export_network', []):
    w = f'export_network {x.get("id")}'
    if x['id'] in xids: E.append(f'{w}: duplicate id')
    xids.add(x['id'])
    for f in ('name', 'category', 'what', 'status', 'as_of'):
        if not x.get(f): E.append(f'{w}: missing {f}')
    if x['status'] not in STAT: E.append(f'{w}: bad status {x["status"]}')
    if x.get('as_of') and not date_re.match(x['as_of']): E.append(f'{w}: as_of not YYYY-MM-DD')
    need_src(w, x.get('source'), required=x['status'] not in ('Unverified', 'Unavailable'))
    if x.get('email') and not re.search(r'[.@](gov|nic)\.in$', x['email']): E.append(f'{w}: only official government emails may be stored')
    if x.get('phone'): E.append(f'{w}: phone numbers are not stored')
    if x.get('district') and x['district'] not in names: E.append(f'{w}: unknown district {x["district"]}')
    for n in x.get('serves') or []:
        if n not in names: E.append(f'{w}: serves unknown district {n}')
ra = [x for x in d.get('export_network', []) if x['category'].startswith('DGFT')]
if ra:
    cov = [n for x in ra for n in x['serves']]
    if sorted(cov) != sorted(names): E.append('export_network: DGFT RA jurisdictions must cover each of the 36 districts exactly once')
for w in W: print('WARN ', w)
for e in E: print('ERROR', e)
print(f'validate: {len(E)} errors, {len(W)} warnings')
sys.exit(1 if E else 0)
