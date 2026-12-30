from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,json,hashlib,time
root=Path.cwd().parent
cases=[
 ('Clay',root/'clay-multilegged-r1'/'ClayCrawler1.html',lambda c,a,t:[c,False,a,t,.72,.46,2.65,False]),
 ('Titan',root/'titan-multilegged'/'TitanFoundry1.html',lambda c,a,t:[c,a,t,.65,.44,3.12 if c==6 else 2.75,'base'])
]
out={}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for name,path,args in cases:
  q={}
  for orient,sz in [('landscape',(620,470)),('portrait',(380,650))]:
   pg=b.new_page(viewport={'width':sz[0],'height':sz[1]},device_scale_factor=1,has_touch=True);errs=[];http=[]
   pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
   t0=time.monotonic();pg.goto(path.as_uri(),wait_until='domcontentloaded');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);assert pg.evaluate("document.documentElement.dataset.boot")=='READY',(name,pg.evaluate('window.__multiFailure'))
   cold=time.monotonic()-t0
   rows=[]
   for c,a,t in [(4,'walk',.42),(6,'walk',.77),(4,'attack',.67),(6,'attack',.82),(4,'run',.31),(6,'run',.46)]:
    if name=='Clay':
     result=pg.evaluate("arg=>{const v=__multi.set(...arg);v.pixels=document.querySelector('canvas').toDataURL().split(',')[1];return v}",args(c,a,t))
    else:result=pg.evaluate("arg=>{const stats=__multi.set(...arg);return {stats,feet:__multi.auditFeet(),gl:__multi.gl,counts:__multi.counts,pixels:document.querySelector('canvas').toDataURL().split(',')[1]}}",args(c,a,t))
    png=base64.b64decode(result.pop('pixels'));fname=f"{name}-{orient}-{c}-{a}.png";Path(fname).write_bytes(png);rows.append({'count':c,'action':a,'time':t,'pngSha':hashlib.sha256(png).hexdigest(),**result});assert result['gl']==0;print(name,orient,c,a,flush=True)
   # Native actual control selection / orbit.
   pg.locator('[data-count="4"]').tap();pg.locator('[data-action="attack"]').tap();assert pg.locator('[data-action="attack"]').evaluate("x=>x.classList.contains('active')")
   a=pg.evaluate('__multi.probe().camera' if name=='Clay' else '__multi.camera');pg.mouse.move(100,100);pg.mouse.down();pg.mouse.move(170,135,steps=2);pg.mouse.up();z=pg.evaluate('__multi.probe().camera' if name=='Clay' else '__multi.camera');assert a!=z;pg.locator('#reset').tap()
   q[orient]={'entries':rows,'startupSeconds':cold,'errors':errs,'http':http,'orbitChanged':True};assert not errs and not http;pg.close()
  pg=b.new_page(viewport={'width':340,'height':580});pg.goto(path.as_uri()+'#fallback');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000);q['fallback']=pg.evaluate("document.documentElement.dataset.boot");pg.close()
  raw=path.read_text();i=raw.index('const packed="')+len('const packed="')+52;corrupt=Path(name+'-corrupt.html');corrupt.write_text(raw[:i]+('!' if raw[i]!='!' else '#')+raw[i+1:])
  pg=b.new_page(viewport={'width':340,'height':580});pg.goto(corrupt.resolve().as_uri());pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=25000);q['corrupt']=pg.evaluate("({state:document.documentElement.dataset.boot,frames:window.__frames||0,error:document.querySelector('#error').textContent})");pg.close()
  pg=b.new_page(java_script_enabled=False);pg.goto(path.as_uri());q['disabled']=pg.locator('#boot').is_visible();pg.close();out[name]=q;Path('receipt.json').write_text(json.dumps(out,indent=2));print('COMPLETE',name,flush=True)
 b.close()
