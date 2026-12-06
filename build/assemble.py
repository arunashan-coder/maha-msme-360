import json
t=open('/home/claude/build/template.html').read()
d=json.load(open('/home/claude/build/out/maha_msme_360_data.json'))
g=open('/home/claude/build/out/mh_districts.geojson.json').read()
a=open('/home/claude/build/app.js').read()
dj=json.dumps(d,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
t=t.replace('__DATA__',dj).replace('__GEO__',g.replace('</','<\\/')).replace('__APP__',a)
open('/home/claude/build/out/MAHA-MSME-360.html','w').write(t)
print(len(t))
