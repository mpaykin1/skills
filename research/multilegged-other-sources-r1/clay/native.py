from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64,hashlib,time
p=Path.cwd();r={}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for label,sz in [('landscape',(650,490)),('portrait',(390,680))]:
  pg=b.new_page(viewport={'width':sz[0],'height':sz[1]},device_scale_factor=1,has_touch=True);errors=[];http=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
  start=time.monotonic();pg.goto((p/'ClayMorph1.html').as_uri(),wait_until='domcontentloaded');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);assert pg.evaluate("document.documentElement.dataset.boot")=='READY',pg.evaluate("window.__multiFailure")
  q={'startup':time.monotonic()-start,'samples':[]}
  tests=[(4,False,'walk',.30,False),(4,False,'walk',.30,True),(6,False,'attack',.62,False),(6,False,'attack',.62,True),(4,False,'run',.30,False),(6,False,'walk',.47,False)]
  if label=='landscape':tests.extend([(6,False,'attack',0,False),(6,False,'attack',.34,False),(6,False,'attack',1.1,False)])
  for c,big,a,t,raw in tests:
   # Fixed camera for all poses, angle enough to reveal multiple source legs.
   res=pg.evaluate("arg=>{const q=__multi.set(...arg);q.pixels=document.querySelector('canvas').toDataURL().split(',')[1];return q}",[c,big,a,t,.72,.46,2.65,raw])
   data=base64.b64decode(res.pop('pixels'));name=f'{label}-{c}-{int(big)}-{a}-{t:.2f}-{int(raw)}';(p/(name+'.png')).write_bytes(data);res.update(sha=hashlib.sha256(data).hexdigest(),name=name);assert res['gl']==0;print(name,res['calls'],res['actualTriangles'],flush=True);q['samples'].append(res)
  pg.locator('[data-count="4"]').tap();pg.locator('[data-action="run"]').tap();assert pg.locator('[data-count="4"]').evaluate("x=>x.classList.contains('active')")
  a=pg.evaluate('__multi.probe().camera');pg.mouse.move(110,120);pg.mouse.down();pg.mouse.move(180,138,steps=2);pg.mouse.up();assert pg.evaluate('__multi.probe().camera')!=a
  pg.locator('#reset').tap();q.update(errors=errors,http=http);r[label]=q;pg.close();(p/'native-receipt.json').write_text(json.dumps(r,indent=2))
 pg=b.new_page(viewport={'width':360,'height':640});pg.goto((p/'ClayMorph1.html').as_uri()+'#fallback');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);r['fallback']=pg.evaluate("document.documentElement.dataset.boot");pg.close()
 s=(p/'ClayMorph1.html').read_text();i=s.index('const packed="')+len('const packed="')+60;(p/'corrupt.html').write_text(s[:i]+('!' if s[i]!='!' else '#')+s[i+1:])
 pg=b.new_page();pg.goto((p/'corrupt.html').as_uri());pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=30000);r['corrupt']=pg.evaluate("({frames:window.__frames||0,error:document.querySelector('#error').textContent})");pg.close()
 pg=b.new_page(java_script_enabled=False);pg.goto((p/'ClayMorph1.html').as_uri());r['disabled']=pg.locator('#boot').is_visible();pg.close();b.close()
(p/'native-receipt.json').write_text(json.dumps(r,indent=2))
