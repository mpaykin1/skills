from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,json,hashlib,time,os
P=Path.cwd();R={}
def call(pg,c,k,a,t,y=.72,p=.42,z=2.45):
 return pg.evaluate("""arg=>{const [c,k,a,t,y,p,z]=arg;const stats=__multi.set(c,a,t,y,p,z,k);return {stats,feet:__multi.auditFeet(),gl:__multi.gl,counts:__multi.counts,pixels:document.querySelector('canvas').toDataURL().split(',')[1]}}""",[c,k,a,t,y,p,z])
def shot(pg,c,k,a,t,name,y=.72,p=.42,z=2.45):
 s=call(pg,c,k,a,t,y,p,z);pix=base64.b64decode(s.pop('pixels'));s['sha']=hashlib.sha256(pix).hexdigest();s['name']=name;s['count']=c;s['variant']=k;s['action']=a;s['time']=t;s['pngBytes']=len(pix);(P/(name+'.png')).write_bytes(pix);assert s['gl']==0
 return s
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for orient,sz in [('landscape',(680,510)),('portrait',(390,650))]:
  for quality in ['compact','hq']:
   if quality=='hq' and orient=='portrait': tests=[(4,'base','walk',.32),(6,'head','attack',.57),(6,'spined','run',.27)]
   elif quality=='hq':tests=[(4,'base','walk',.32),(6,'head','attack',.57),(6,'spined','run',.27)]
   else:
    tests=[(4,'base','walk',.32),(6,'head','attack',.57),(6,'spined','run',.27)] + [(c,k,'attack',.58) for c in [4,6] for k in ['base','head','tank','stalker','spined']]
    if orient=='landscape':tests += [(6,'head','attack',t) for t in [.0,.32,.80,1.10]] + [(4,'tank','idle',.2),(4,'stalker','run',.27),(6,'base','walk',.42)]
   pg=b.new_page(viewport={'width':sz[0],'height':sz[1]},device_scale_factor=1,has_touch=True);errors=[];http=[]
   pg.on('pageerror',lambda x:errors.append(str(x)));pg.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
   t0=time.monotonic();pg.goto((P/('Chitin2.html' if quality=='compact' else 'Chitin2-HQ.html')).as_uri(),wait_until='domcontentloaded');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);assert pg.evaluate("document.documentElement.dataset.boot")=='READY',pg.evaluate('window.__multiFailure')
   entries=[]
   for c,k,a,t in tests:
    name=f'{orient}-{quality}-{c}-{k}-{a}-{t:.2f}'
    q=shot(pg,c,k,a,t,name,z=2.55 if k in ['stalker','spined'] else 2.45);entries.append(q);print(name,q['counts'],flush=True)
   if quality=='compact':
    pg.locator('[data-count="4"]').tap();pg.locator('[data-variant="head"]').tap();pg.locator('[data-action="attack"]').tap()
    assert pg.locator('[data-variant="head"]').evaluate("x=>x.classList.contains('active')")
    a=pg.evaluate('__multi.camera');pg.mouse.move(100,100);pg.mouse.down();pg.mouse.move(170,135,steps=2);pg.mouse.up();z=pg.evaluate('__multi.camera')
    pg.locator('#reset').tap();assert a!=z
   R[orient+'-'+quality]={'entries':entries,'errors':errors,'http':http,'startup':time.monotonic()-t0,'source':pg.evaluate('__multi.report')};pg.close();(P/'native-r2-receipt.json').write_text(json.dumps(R,indent=2))
 pg=b.new_page(viewport={'width':360,'height':640});pg.goto((P/'Chitin2.html').as_uri()+'#fallback');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);R['fallback']=pg.evaluate("document.documentElement.dataset.boot");pg.close()
 s=(P/'Chitin2.html').read_text();kk=s.index('const packed="')+len('const packed="')+80;(P/'corrupt.html').write_text(s[:kk]+('!' if s[kk]!='!' else '#')+s[kk+1:])
 pg=b.new_page(viewport={'width':360,'height':640});pg.goto((P/'corrupt.html').as_uri());pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=30000);R['corrupt']=pg.evaluate("({state:document.documentElement.dataset.boot,frames:window.__frames||0,error:document.querySelector('#error').textContent})");pg.close()
 pg=b.new_page(java_script_enabled=False,viewport={'width':360,'height':640});pg.goto((P/'Chitin2.html').as_uri());R['disabled']=pg.locator('#boot').is_visible();pg.close();b.close()
(P/'native-r2-receipt.json').write_text(json.dumps(R,indent=2))
