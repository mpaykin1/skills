import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, time, base64, hashlib
p=Path.cwd();res={}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for label,sz in [('landscape',(840,620)),('portrait',(430,750))]:
  pg=b.new_page(viewport={'width':sz[0],'height':sz[1]},has_touch=True,device_scale_factor=1);errors=[];request=[]
  pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('request',lambda r:request.append(r.url) if r.url.startswith(('http:','https:')) else None)
  start=time.monotonic();pg.goto((p/'Chitin1.html').as_uri(),wait_until='domcontentloaded');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);
  assert pg.evaluate("document.documentElement.dataset.boot")=='READY',pg.evaluate("window.__multiFailure")
  q={'startupSeconds':time.monotonic()-start,'sampled':[]}
  for c in [4,6]:
   for act in ('idle','walk','run'):
    for t in (0,.21,.55):
     x=pg.evaluate(f"""()=>{{const stats=__multi.set({c},'{act}',{t},.72,.44,2.25);return {{stats,feet:__multi.auditFeet(),gl:__multi.gl,triangles:__multi.counts.triangles,frame:__frames,hash:document.querySelector('canvas').toDataURL().length}}}}""")
     assert x['gl']==0
     q['sampled'].append({'count':c,'action':act,'time':t,**x})
     if act=='walk' and t==.21:
      file=p/f'{label}-{c}.png';file.write_bytes(base64.b64decode(pg.evaluate("document.querySelector('canvas').toDataURL().split(',')[1]")))
  # real buttons, pointer orbit, camera reset
  pg.locator('[data-count="4"]').tap();pg.locator('[data-action="walk"]').tap()
  assert pg.locator('[data-count="4"]').evaluate("x=>x.classList.contains('active')")
  a=pg.evaluate('__multi.camera');
  pg.mouse.move(120,120);pg.mouse.down();pg.mouse.move(200,150,steps=3);pg.mouse.up();z=pg.evaluate('__multi.camera')
  pg.locator('#reset').tap()
  q.update({'errors':errors,'http':request,'touchSelection':True,'orbitChanged':a!=z,'reset':pg.evaluate('__multi.camera')})
  res[label]=q;pg.close()
  print(label,len(q['sampled']),len(errors),flush=True)
 # actual fallback boot
 pg=b.new_page(viewport={'width':400,'height':680});pg.goto((p/'Chitin1.html').as_uri()+'#fallback');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);res['fallback']=pg.evaluate("document.documentElement.dataset.boot");pg.close()
 raw=(p/'Chitin1.html').read_text();marker='const packed="';k=raw.index(marker)+len(marker)+35
 (p/'corrupt.html').write_text(raw[:k]+('!' if raw[k]!='!' else '#')+raw[k+1:])
 pg=b.new_page(viewport={'width':400,'height':680});pg.goto((p/'corrupt.html').as_uri());pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=20000);res['corrupt']=pg.evaluate("({state:document.documentElement.dataset.boot,error:document.querySelector('#error').textContent,frames:window.__frames||0})");pg.close()
 pg=b.new_page(java_script_enabled=False,viewport={'width':400,'height':680});pg.goto((p/'Chitin1.html').as_uri());res['disabled']=pg.locator('#boot').is_visible();pg.close();b.close()
(p/'native-receipt.json').write_text(json.dumps(res,indent=2))
