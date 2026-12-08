"""Load check: the built page parses, its embedded JSON matches the dataset, and (if a browser is available) every view renders without script errors.
Usage: python3 -I scripts/load_check.py"""
import json, os, re, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
html = open(os.path.join(ROOT, 'public/index.html'), encoding='utf-8').read()
d = json.load(open(os.path.join(ROOT, 'public/data/maha_msme_360_data.json'), encoding='utf-8'))
m = re.search(r'<script id="data" type="application/json">(.*?)</script>', html, re.S)
if not m: sys.exit('FAIL no embedded data')
if json.loads(m.group(1).replace('<\\/', '</')) != d: sys.exit('FAIL index.html is stale - run scripts/build.py')
app = re.search(r'<script>\n(.*)\n</script>', html, re.S).group(1)
if shutil.which('node'):
    p = subprocess.run(['node', '-e', 'new Function(require("fs").readFileSync(0,"utf8"))'], input=app, text=True, capture_output=True)
    if p.returncode: sys.exit('FAIL script syntax: ' + p.stderr[-400:])
views = ['command', 'changed', 'economy', 'districts', 'compare', 'clusters', 'sector', 'government', 'people', 'network', 'schemes', 'ramp', 'money', 'projects', 'tech', 'credit', 'exports', 'exportnet', 'skills', 'associations', 'partners', 'radar', 'planner', 'idealab', 'briefs', 'library', 'quality']
try:
    from playwright.sync_api import sync_playwright
except Exception:
    print('load_check: syntax and data OK (no browser available - view render skipped)'); sys.exit(0)
errs = []
with sync_playwright() as p:
    exe = shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')
    b = p.chromium.launch(executable_path=exe, args=['--no-sandbox']) if exe else p.chromium.launch()
    pg = b.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + os.path.join(ROOT, 'public/index.html'))
    for v in views:
        pg.evaluate(f"location.hash='#{v}'"); pg.wait_for_timeout(120)
        if not pg.inner_text('h1').strip(): errs.append(f'empty view {v}')
    b.close()
if errs: sys.exit('FAIL ' + '; '.join(errs[:5]))
print(f'load_check: OK ({len(views)} views rendered, no script errors)')
