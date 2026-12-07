"""Compare the working dataset with a reference copy (normally origin/main) and refuse risky changes.
Usage: python3 -I scripts/guard.py [git-ref]   (default origin/main). Exit 1 = hold, do not publish."""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
old = json.loads(subprocess.check_output(['git', '-C', ROOT, 'show', f'{REF}:public/data/maha_msme_360_data.json']))
new = json.load(open(os.path.join(ROOT, 'public/data/maha_msme_360_data.json'), encoding='utf-8'))
E, I = [], []
for coll in ('sources', 'metrics', 'people', 'schemes', 'money', 'projects', 'districts', 'opportunities', 'audit'):
    o = {r['id'] if 'id' in r else r.get('metric'): r for r in old.get(coll, [])}
    n = {r['id'] if 'id' in r else r.get('metric'): r for r in new.get(coll, [])}
    gone = set(o) - set(n)
    if gone and coll in ('sources', 'districts', 'audit'): E.append(f'{coll}: records removed {sorted(gone)} (never delete; mark Historical)')
    elif len(gone) > max(1, len(o) // 10): E.append(f'{coll}: {len(gone)} records removed - more than 10%')
    elif gone: I.append(f'{coll}: removed {sorted(gone)}')
    added = set(n) - set(o)
    if added: I.append(f'{coll}: added {sorted(added)}')
    changed = [k for k in set(o) & set(n) if o[k] != n[k]]
    if changed: I.append(f'{coll}: changed {sorted(changed)}')
    if coll == 'metrics':
        for k in changed:
            a, b = o[k].get('value'), n[k].get('value')
            if isinstance(a, (int, float)) and isinstance(b, (int, float)) and a and abs(b - a) / abs(a) > 0.5 and o[k].get('period') == n[k].get('period'):
                E.append(f'metric {k}: value moved >50% with the same period ({a} -> {b})')
            if a is not None and b is not None and o[k].get('source') == n[k].get('source') and o[k].get('period') != n[k].get('period'):
                E.append(f'metric {k}: period changed but source did not')
    if coll == 'people':
        for k in changed:
            if o[k]['designation'] != n[k]['designation'] and o[k]['source'] == n[k]['source']:
                E.append(f'person {k}: designation changed without a new source')
if new['meta'].get('last_updated', '') < old['meta'].get('last_updated', ''):
    E.append('meta.last_updated went backwards')
if new != old and new['meta'].get('last_updated') == old['meta'].get('last_updated'):
    E.append('data changed but meta.last_updated not advanced')
if new != old and len(new.get('update_log', [])) <= len(old.get('update_log', [])):
    E.append('data changed but no new update_log entry')
for i in I: print('INFO ', i)
for e in E: print('HOLD ', e)
print(f'guard vs {REF}: {len(E)} blocking, {len(I)} info')
sys.exit(1 if E else 0)
