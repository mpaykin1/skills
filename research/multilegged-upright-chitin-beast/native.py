from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64,hashlib,time
p=Path.cwd();out={}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for ori,sz in [('landscape',(850,560)),('portrait',(430,730))]:
  pg=b.new_page(viewport={'width':sz[0],'height':sz[1]},device_scale_factor=1,has_touch=True);errs=[];http=[]
  pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
  start=time.monotonic();pg.goto((p/'ChitinBeast1.html').as_uri(),wait_until='domcontentloaded');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);assert pg.evaluate("document.documentElement.dataset.boot")=='READY',pg.evaluate('window.__multiFailure');cold=time.monotonic()-start
  rows=[]
  for k in ['base','head']:
   for act,t,y in [('idle',.13,.82),('walk',.31,1.55),('run',.23,.82),('attack',.56,.82)]:
    q=pg.evaluate("""a=>{let stats=__multi.set(...a);return {stats,feet:__multi.auditFeet(),counts:__multi.counts,gl:__multi.gl,pixels:document.querySelector('canvas').toDataURL().split(',')[1]}}""",[4,act,t,y,.18,2.73,k])
    data=base64.b64decode(q.pop('pixels'));fn=f'{ori}-{k}-{act}.png';(p/fn).write_bytes(data);rows.append({'variant':k,'action':act,'time':t,'sha':hashlib.sha256(data).hexdigest(),**q});assert q['gl']==0;print(fn,q['counts'],flush=True)
  pg.locator('[data-variant="base"]').tap();pg.locator('[data-action="attack"]').tap();assert pg.locator('[data-action="attack"]').evaluate("x=>x.classList.contains('active')");a=pg.evaluate('__multi.camera');pg.mouse.move(100,100);pg.mouse.down();pg.mouse.move(170,135,steps=2);pg.mouse.up();assert pg.evaluate('__multi.camera')!=a;pg.locator('#reset').tap();pg.close();assert not errs and not http
  out[ori]={'samples':rows,'startupSeconds':cold,'errors':errs,'http':http};(p/'native-receipt.json').write_text(json.dumps(out,indent=2))
 pg=b.new_page(viewport={'width':360,'height':640});pg.goto((p/'ChitinBeast1.html').as_uri()+'#fallback');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);out['fallback']=pg.evaluate("document.documentElement.dataset.boot");pg.close()
 s=(p/'ChitinBeast1.html').read_text();i=s.index('const packed="')+len('const packed="')+60;(p/'corrupt.html').write_text(s[:i]+('!' if s[i]!='!' else '#')+s[i+1:])
 pg=b.new_page();pg.goto((p/'corrupt.html').as_uri());pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=30000);out['corrupt']=pg.evaluate("({frames:window.__frames||0,error:document.querySelector('#error').textContent})");pg.close()
 pg=b.new_page(java_script_enabled=False);pg.goto((p/'ChitinBeast1.html').as_uri());out['disabled']=pg.locator('#boot').is_visible();pg.close();b.close()
(p/'native-receipt.json').write_text(json.dumps(out,indent=2))
