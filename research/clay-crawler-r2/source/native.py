from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64,hashlib,time
import numpy as np
from PIL import Image
from io import BytesIO
p=Path.cwd();out=p/'native';out.mkdir(exist_ok=True);report={}
def boot(pg,suffix=''):
 t=time.monotonic();pg.goto((p/'ClayCrawler2.html').as_uri()+suffix,wait_until='domcontentloaded');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=90000)
 s=pg.evaluate("({state:document.documentElement.dataset.boot,error:window.__multiFailure,frames:window.__frames,loader:getComputedStyle(document.querySelector('#boot')).display})")
 assert s['state']=='READY',s;s['seconds']=time.monotonic()-t;return s
def shot(pg,label,c,a,t,raw=False):
 res=pg.evaluate("arg=>{const q=__multi.set(...arg);q.pixels=document.querySelector('canvas').toDataURL().split(',')[1];return q}",[c,False,a,t,.72,.46,2.65,raw])
 data=base64.b64decode(res.pop('pixels'));pix=np.asarray(Image.open(BytesIO(data)).convert('RGB'));assert pix.std()>4 and len(np.unique(pix.reshape(-1,3),axis=0))>1000
 name=f'{label}-{c}-{a}-{t:.3f}-{int(raw)}.png';(out/name).write_bytes(data);res.update(sha=hashlib.sha256(data).hexdigest(),name=name);assert res['gl']==0
 if a=='jump':
  flight=res['states'][0]['flight'];support=sum(x['stance'] for x in res['states']);assert support==(0 if flight else c)
  assert min(x['minY'] for x in res['feet'])>=-1e-6
  if flight:assert min(x['minY'] for x in res['feet'])>0
 print(name,res['calls'],res['actualTriangles'],flush=True);return res
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for label,sz in [('landscape',(650,490)),('portrait',(390,680))]:
  ctx=b.new_context(offline=True,viewport={'width':sz[0],'height':sz[1]},device_scale_factor=1,has_touch=True);pg=ctx.new_page();errors=[];http=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
  startup=boot(pg);before=startup['frames'];pg.wait_for_function("n=>window.__frames>n+1",arg=before,timeout=30000)
  tests=[(c,a,t,False) for c in [4,6] for a,t in [('idle',0),('walk',.30),('run',.30),('attack',.62),('jump',.264),('jump',.528),('jump',.9075),('jump',1.287),('jump',1.452)]]
  tests += [(4,'walk',.30,True),(6,'jump',.9075,True)]
  q={'startup':startup,'samples':[]}
  for c,a,t,raw in tests:q['samples'].append(shot(pg,label,c,a,t,raw))
  pg.locator('[data-count="4"]').tap();pg.locator('[data-action="jump"]').tap();assert pg.locator('[data-count="4"]').evaluate("x=>x.classList.contains('active')") and pg.locator('[data-action="jump"]').evaluate("x=>x.classList.contains('active')")
  # Both actual touch orbit + pinch; reset returns camera state.
  pg.locator('#reset').tap();a=pg.evaluate('__multi.probe().camera');cdp=ctx.new_cdp_session(pg)
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':100,'y':130,'id':1}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':155,'y':155,'id':1}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  v=pg.evaluate('__multi.probe().camera');assert v!=a
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':100,'y':220,'id':1},{'x':220,'y':220,'id':2}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':82,'y':220,'id':1},{'x':238,'y':220,'id':2}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});z=pg.evaluate('__multi.probe().camera');assert z['zoom']!=v['zoom'];pg.locator('#reset').tap();assert pg.evaluate('__multi.probe().camera')==a
  q.update(errors=errors,http=http,touchOrbit=True,touchPinch=True);assert not errors and not http;report[label]=q;ctx.close();(p/'native-receipt.json').write_text(json.dumps(report,indent=2))
 pg=b.new_page(viewport={'width':360,'height':640});report['fallback']=boot(pg,'#fallback');pg.close()
 s=(p/'ClayCrawler2.html').read_text();i=s.index('const packed="')+len('const packed="')+60;bad=p/'corrupt.html';bad.write_text(s[:i]+('!' if s[i]!='!' else '#')+s[i+1:]);pg=b.new_page();pg.goto(bad.as_uri());pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=30000);report['corrupt']=pg.evaluate("({frames:window.__frames||0,error:document.querySelector('#error').textContent})");assert report['corrupt']['frames']==0;pg.close();bad.unlink()
 pg=b.new_page(java_script_enabled=False);pg.goto((p/'ClayCrawler2.html').as_uri());report['disabled']=pg.locator('#boot').is_visible();assert report['disabled'];pg.close();b.close()
(p/'native-receipt.json').write_text(json.dumps(report,indent=2));print('native complete',flush=True)
