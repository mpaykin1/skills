from pathlib import Path
from playwright.sync_api import sync_playwright
import time,hashlib,json
P=Path.cwd();R={}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for name in ['VioletStone2','VioletWood2','VioletFoundry2']:
  R[name]={}
  for orient,sz in [('landscape',(800,600)),('portrait',(390,710))]:
   pg=b.new_page(viewport={'width':sz[0],'height':sz[1]},device_scale_factor=1,has_touch=True)
   errors=[];http=[]
   pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('request',lambda e:http.append(e.url) if e.url.startswith(('http:','https:')) else None)
   t0=time.monotonic();pg.goto((P/(name+'.html')).as_uri(),wait_until='domcontentloaded');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=95000)
   assert pg.evaluate("document.documentElement.dataset.boot")=='READY',pg.evaluate('window.__multiFailure')
   entries=[];boot=time.monotonic()-t0
   tests=[('idle',.13),('walk',.22),('run',.31),('jump',.52),('attack',.39)]
   if orient=='landscape':tests += [('jump',.19),('jump',.76)]
   for act,t in tests:
    st=pg.evaluate("arg=>({feet:__titan.sample(...arg),stat:__titan.snapshot(),gl:__titan.gl()})",[act,t]);assert st['gl']==0
    shot=pg.screenshot(path=f'{name}-{orient}-{act}'+(f'-{t:.2f}' if act=='jump' and t!=.52 else '')+'.png');st['sha']=hashlib.sha256(shot).hexdigest();st['phase']=t;entries.append(st)
    print(name,orient,act,st['gl'],flush=True)
   pg.locator('[data-action="attack"]').tap();assert pg.locator('[data-action="attack"]').evaluate("el=>el.classList.contains('active')")
   a=pg.evaluate('__titan.snapshot()');pg.mouse.move(120,100);pg.mouse.down();pg.mouse.move(184,135,steps=2);pg.mouse.up();z=pg.evaluate('__titan.snapshot()');assert a['angle']!=z['angle'];pg.locator('#reset').tap();assert abs(pg.evaluate('__titan.snapshot().angle')-.99)<1e-6
   R[name][orient]={'source':pg.evaluate('__titan.source'),'startup':boot,'actions':entries,'errors':errors,'http':http,'orbit':True};pg.close();assert not errors and not http
   (P/'native-receipt.json').write_text(json.dumps(R,indent=2))
 pg=b.new_page(viewport={'width':390,'height':710});pg.goto((P/'VioletFoundry2.html').as_uri()+'#fallback');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=95000);R['fallback']=pg.evaluate("document.documentElement.dataset.boot");pg.close()
 s=(P/'VioletFoundry2.html').read_text();i=s.index('const packed="')+len('const packed="')+80;(P/'corrupt.html').write_text(s[:i]+('!' if s[i]!='!' else '#')+s[i+1:]);pg=b.new_page(viewport={'width':390,'height':710});pg.goto((P/'corrupt.html').as_uri());pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=30000);R['corrupt']=pg.evaluate("({state:document.documentElement.dataset.boot,frames:window.__frames||0,error:document.querySelector('#error').textContent})");pg.close();b.close()
 (P/'native-receipt.json').write_text(json.dumps(R,indent=2))
