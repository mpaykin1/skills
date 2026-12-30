from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import base64,json,hashlib,time,numpy as np,os
P=Path.cwd();R={}
def shot(pg,r,ori,c,a,t):
 result=pg.evaluate("""arg=>{const [c,a,t]=arg;const p=__multi.set(c,a,t,.69,.23,c===6?2.65:2.45);const canvas=document.querySelector('canvas');const gl=canvas.getContext('webgl2');return {pose:p,gl:gl.getError(),pixels:canvas.toDataURL().split(',')[1]}}""",[c,a,t])
 raw=base64.b64decode(result.pop('pixels'));pix=np.array(Image.open(BytesIO(raw)).convert('RGB'));assert pix.std()>5 and len(np.unique(pix.reshape(-1,3),axis=0))>1000,(r,ori,c,a,t,pix.std());assert result['gl']==0
 name=f'R{r}-{ori}-{c}-{a}-{t:.3f}.png';(P/name).write_bytes(raw);result.update(name=name,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),std=float(pix.std()))
 return result
def boot(pg,r,suffix=''):
 t=time.monotonic();pg.goto((P/f'Archivist{r}.html').as_uri()+suffix,wait_until='domcontentloaded');pg.wait_for_function("['READY','ERROR'].includes(document.documentElement.dataset.boot)",timeout=90000)
 state=pg.evaluate("({state:document.documentElement.dataset.boot,error:window.__multiFailure,frames:window.__frames,loader:getComputedStyle(document.querySelector('#boot')).display})");assert state['state']=='READY',state
 state['seconds']=time.monotonic()-t;return state
with sync_playwright() as w:
 exe='/tmp/astra-veil-qa/browser/chromium'
 if not os.path.exists(exe):exe='/usr/bin/chromium'
 b=w.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for r in [4,3]:
  out={};R[str(r)]=out
  for ori,sz in [('landscape',(800,560)),('portrait',(430,730))]:
   pg=b.new_page(viewport={'width':sz[0],'height':sz[1]},device_scale_factor=1,has_touch=True);errors=[];http=[];pg.on('pageerror',lambda x:errors.append(str(x)));pg.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
   startup=boot(pg,r);entries=[]
   tests=[(4,'walk',.28),(6,'run',.31),(4,'attack',.56),(6,'attack',.58),(4,'idle',.0)]
   if r==4:tests += [(c,'jump',t) for c in [4,6] for t in [.256,.512,.88,1.248,1.408]]
   for c,a,t in tests:
    s=shot(pg,r,ori,c,a,t);entries.append(s);print(s['name'],s['sha256'][:8],flush=True)
   if r==4:
    jumps=[e for e in entries if e['pose'].get('jump')]
    for e in jumps:
     p=e['pose'];assert (sum(l['stance'] for l in p['legs'])==0)==p['jump']['flight'];assert min(l['sole'] for l in p['legs'])>=0
    assert len({e['sha256'] for e in jumps})==len(jumps)
    pg.locator('[data-action="jump"]').tap();assert pg.locator('[data-action="jump"]').evaluate("e=>e.classList.contains('active')")
   else:
    pg.locator('[data-action="run"]').tap();assert pg.locator('[data-action="run"]').evaluate("e=>e.classList.contains('active')")
   pg.locator('[data-count="6"]').tap();assert pg.locator('[data-count="6"]').evaluate("e=>e.classList.contains('active')")
   pg.locator('#reset').tap();assert not errors and not http,(errors,http)
   out[ori]={'startup':startup,'entries':entries,'errors':errors,'http':http,'source':pg.evaluate('__multi.report')};pg.close()
   (P/'native-receipt.json').write_text(json.dumps(R,indent=2))
  pg=b.new_page(viewport={'width':380,'height':640});out['fallback']=boot(pg,r,'#fallback');pg.close()
  text=(P/f'Archivist{r}.html').read_text();i=text.index('const packed="')+len('const packed="')+80;dest=P/f'corrupt-R{r}.html';dest.write_text(text[:i]+('!' if text[i]!='!' else '#')+text[i+1:])
  pg=b.new_page(viewport={'width':380,'height':640});pg.goto(dest.as_uri());pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=30000);out['corrupt']=pg.evaluate("({state:document.documentElement.dataset.boot,msg:document.querySelector('#error').textContent,frames:window.__frames||0})");assert out['corrupt']['frames']==0;pg.close();dest.unlink()
  pg=b.new_page(java_script_enabled=False,viewport={'width':360,'height':640});pg.goto((P/f'Archivist{r}.html').as_uri());out['noscript']=pg.locator('#boot').is_visible();pg.close()
  (P/'native-receipt.json').write_text(json.dumps(R,indent=2));print('R',r,'fallback+corrupt+noscript done',flush=True)
 b.close()
print('native finished',flush=True)
