from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,json,hashlib,time
P=Path.cwd();R={}
def call(pg,c,k,a,t,y=.65,p=.44,z=2.9):
 return pg.evaluate("""arg=>{const [c,k,a,t,y,p,z]=arg;const stats=__multi.set(c,a,t,y,p,z,k);return {stats,feet:__multi.auditFeet(),gl:__multi.gl,counts:__multi.counts,pixels:document.querySelector('canvas').toDataURL().split(',')[1]}}""",[c,k,a,t,y,p,z])
def shot(pg,c,k,a,t,name,y=.65,p=.44,z=2.9):
 s=call(pg,c,k,a,t,y,p,z);pix=base64.b64decode(s.pop('pixels'));s['sha']=hashlib.sha256(pix).hexdigest();s['name']=name;s['count']=c;s['variant']=k;s['action']=a;s['time']=t;s['pngBytes']=len(pix);(P/(name+'.png')).write_bytes(pix);assert s['gl']==0
 return s
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for orient,sz in [('landscape',(800,600)),('portrait',(430,750))]:
  pg=b.new_page(viewport={'width':sz[0],'height':sz[1]},device_scale_factor=1,has_touch=True);errors=[];http=[]
  pg.on('pageerror',lambda x:errors.append(str(x)));pg.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
  t0=time.monotonic();pg.goto((P/'TitanFoundry1.html').as_uri(),wait_until='domcontentloaded');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);assert pg.evaluate("document.documentElement.dataset.boot")=='READY',pg.evaluate('window.__multiFailure')
  entries=[];tests=[(4,'base','walk',.42),(6,'base','walk',.77),(4,'base','attack',.67),(6,'base','attack',.82),(4,'base','run',.31),(6,'base','run',.46)]
  if orient=='landscape':tests.extend([(4,'base','attack',.38),(4,'base','attack',.79),(6,'base','attack',.39),(6,'base','attack',.81)])
  for c,k,a,t in tests:
   name=f'{orient}-{c}-{k}-{a}-{t:.2f}'; q=shot(pg,c,k,a,t,name,z=3.12 if c==6 else 2.75);entries.append(q);print(name,q['counts'],flush=True)
  pg.locator('[data-count="4"]').tap();pg.locator('[data-action="attack"]').tap();assert pg.locator('[data-action="attack"]').evaluate("x=>x.classList.contains('active')")
  a=pg.evaluate('__multi.camera');pg.mouse.move(100,100);pg.mouse.down();pg.mouse.move(170,135,steps=2);pg.mouse.up();z=pg.evaluate('__multi.camera');pg.locator('#reset').tap();assert a!=z
  R[orient]={'entries':entries,'errors':errors,'http':http,'startup':time.monotonic()-t0,'source':pg.evaluate('__multi.report')};pg.close();assert not errors and not http;(P/'native-receipt.json').write_text(json.dumps(R,indent=2))
 pg=b.new_page(viewport={'width':360,'height':640});pg.goto((P/'TitanFoundry1.html').as_uri()+'#fallback');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);R['fallback']=pg.evaluate("document.documentElement.dataset.boot");pg.close()
 s=(P/'TitanFoundry1.html').read_text();kk=s.index('const packed="')+len('const packed="')+80;(P/'corrupt.html').write_text(s[:kk]+('!' if s[kk]!='!' else '#')+s[kk+1:])
 pg=b.new_page(viewport={'width':360,'height':640});pg.goto((P/'corrupt.html').as_uri());pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=30000);R['corrupt']=pg.evaluate("({state:document.documentElement.dataset.boot,frames:window.__frames||0,error:document.querySelector('#error').textContent})");pg.close()
 pg=b.new_page(java_script_enabled=False,viewport={'width':360,'height':640});pg.goto((P/'TitanFoundry1.html').as_uri());R['disabled']=pg.locator('#boot').is_visible();pg.close();b.close()
(P/'native-receipt.json').write_text(json.dumps(R,indent=2))
