from pathlib import Path
from playwright.sync_api import sync_playwright
import time,hashlib,json
from PIL import Image
import numpy as np
P=Path.cwd();R={}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for orient,sz in [('landscape',(800,600)),('portrait',(390,710))]:
  pg=b.new_page(viewport={'width':sz[0],'height':sz[1]},device_scale_factor=1,has_touch=True)
  errors=[];http=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('request',lambda e:http.append(e.url) if e.url.startswith(('http:','https:')) else None)
  t0=time.monotonic();pg.goto((P/'AstroRuin2.html').as_uri(),wait_until='domcontentloaded');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=95000);assert pg.evaluate("document.documentElement.dataset.boot")=='READY',pg.evaluate('window.__multiFailure')
  boot=time.monotonic()-t0;entries={}
  for name,seed,lod,t in [('hq',17,0,.15),('pulse',17,0,1.20),('quiet',17,0,3.2),('mid',17,1,1.2),('far',17,2,1.2),('seed27',27,0,1.2),('seed83',83,0,1.2)]:
   s=pg.evaluate("arg=>__astro.sample(...arg)",[seed,lod,t]);assert s['gl']==0 and s['contact']==0 and s['blood']==3 and s['vineContacts']==0 and s['sourceFamilies']==['ruinvine','skyvine','wallvine']
   png=pg.screenshot(path=f'{orient}-{name}.png');s['sha']=hashlib.sha256(png).hexdigest();entries[name]=s;print(orient,name,s['triangles'],s['vineTriangles'],s['leaves'],s['gl'],flush=True)
  # Real input events independently from sample() hook.
  pg.locator('#seed').tap();assert pg.evaluate('__astro.snapshot().seed')==17
  pg.locator('[data-lod="2"]').tap();assert pg.evaluate('__astro.snapshot().lod')==2
  s0=pg.evaluate('__astro.snapshot().arrivals');pg.locator('#pulse').tap();s1=pg.evaluate('__astro.snapshot().arrivals');assert s0!=s1
  a=pg.evaluate('__astro.snapshot().angle');pg.mouse.move(110,100);pg.mouse.down();pg.mouse.move(168,130,steps=2);pg.mouse.up();assert pg.evaluate('__astro.snapshot().angle')!=a
  pg.locator('#reset').tap();assert abs(pg.evaluate('__astro.snapshot().angle')-.38)<1e-6
  # Spatially verified animated effect not just UI change.
  x=np.array(Image.open(f'{orient}-pulse.png').convert('RGB'))[50:-80];y=np.array(Image.open(f'{orient}-quiet.png').convert('RGB'))[50:-80]
  diff=np.abs(x.astype(np.int16)-y.astype(np.int16));changed=int(np.any(diff>5,axis=2).sum());assert changed>100
  R[orient]={'startup':boot,'entries':entries,'errors':errors,'http':http,'pulseChangedPixelsGt5':changed,'ui':{'seed':True,'lod':True,'pulse':True,'orbit':True}};pg.close();assert not errors and not http;(P/'native-receipt.json').write_text(json.dumps(R,indent=2))
 pg=b.new_page(viewport={'width':390,'height':710});pg.goto((P/'AstroRuin2.html').as_uri()+'#fallback');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=95000);R['fallback']=pg.evaluate("document.documentElement.dataset.boot");pg.close()
 s=(P/'AstroRuin2.html').read_text();i=s.index('const packed="')+len('const packed="')+80;(P/'corrupt.html').write_text(s[:i]+('!' if s[i]!='!' else '#')+s[i+1:]);pg=b.new_page(viewport={'width':390,'height':710});pg.goto((P/'corrupt.html').as_uri());pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=30000);R['corrupt']=pg.evaluate("({state:document.documentElement.dataset.boot,frames:window.__frames||0,error:document.querySelector('#error').textContent})");pg.close();b.close()
(P/'native-receipt.json').write_text(json.dumps(R,indent=2))
