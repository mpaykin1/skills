from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib,time,json,base64
from PIL import Image
import io,numpy as np
P=Path.cwd();R={}
def snap(pg,name,t=0,look=None):
 if look is None:look=[[1.8,2.45,13],[0,4.1,-.4]]
 x=pg.evaluate("""arg=>{let v=window.violetForest;v.freeze();v.look(arg[0],arg[1]);v.draw(arg[2]);const c=document.querySelector('canvas');return {seed:v.seed,compact:v.compact,repair:globalThis.VioletR3Repair||null,frames:v.frames,triangles:v.renderer.info.render.triangles,gl:v.renderer.getContext().getError(),png:c.toDataURL('image/png').split(',')[1]}}""",look+[t])
 y=base64.b64decode(x.pop('png'));(P/(name+'.png')).write_bytes(y);x['sha256']=hashlib.sha256(y).hexdigest();assert x['gl']==0
 return x
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/astra-veil-qa/browser/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for orient,sz in [('landscape',(800,600)),('portrait',(430,750))]:
  rec=[]
  for file,seed,old in [('original/Violet-Forest-HQ.html',45173,True),('VioletForestHQ3.html',45173,False),('VioletForest3.html',45173,False),('VioletForest3.html',7,False),('VioletForest3.html',920104,False)]:
   page=b.new_page(viewport={'width':sz[0],'height':sz[1]},device_scale_factor=1,has_touch=True);err=[];http=[]
   page.on('pageerror',lambda x:err.append(str(x)));page.on('request',lambda x:http.append(x.url) if x.url.startswith(('http:','https:')) else None)
   start=time.monotonic();page.goto((P/file).as_uri()+f'?probe&seed={seed}',wait_until='domcontentloaded')
   page.wait_for_function("window.violetForest&&window.violetForest.frames>0||document.documentElement.dataset.boot==='ERROR'",timeout=95000)
   assert page.evaluate('!!window.violetForest'),page.evaluate('window.__multiFailure')
   if not old:page.wait_for_function("document.documentElement.dataset.boot==='READY'",timeout=95000)
   tag=f'{orient}-'+('oldHQ' if old else 'HQ3' if 'HQ3' in file else 'Compact3')+f'-{seed}';entry={'file':file,'seed':seed,'cold':time.monotonic()-start}
   for t in ([0,2] if not old and 'HQ3' not in file else [0]):entry[str(t)]=snap(page,tag+f'-{t}',t=t)
   if not old:assert entry['0']['repair']['supported'] and entry['0']['repair']['branches']=={45173:160,7:173,920104:194}[seed]
   if not old and seed==45173:
    # inspect same existing source canopy from close-up; no changed camera source persisted.
    entry['close']=snap(page,tag+'-close',1.25,look=[[.6,8.3,5.7],[-4.9,6.9,1.2]])
   entry['errors']=err;entry['http']=http;assert not err and not http;rec.append(entry);page.close();print(tag,entry['0']['triangles'],entry['0']['repair'],flush=True)
  R[orient]=rec;(P/'native-receipt.json').write_text(json.dumps(R,indent=2))
 pg=b.new_page(viewport={'width':430,'height':750});pg.goto((P/'VioletForest3.html').as_uri()+'?probe#fallback');pg.wait_for_function("document.documentElement.dataset.boot==='READY'||document.documentElement.dataset.boot==='ERROR'",timeout=95000);R['fallback']=pg.evaluate("document.documentElement.dataset.boot");pg.close()
 s=(P/'VioletForest3.html').read_text();i=s.index('const packed="')+len('const packed="')+80;(P/'corrupt.html').write_text(s[:i]+('!' if s[i]!='!' else '#')+s[i+1:]);pg=b.new_page(viewport={'width':430,'height':750});pg.goto((P/'corrupt.html').as_uri()+'?probe');pg.wait_for_function("document.documentElement.dataset.boot==='ERROR'",timeout=30000);R['corrupt']=pg.evaluate("({state:document.documentElement.dataset.boot,frames:window.__frames||0,error:document.querySelector('#error').textContent})");pg.close();b.close()
 for ori in ['landscape','portrait']:
  a=np.array(Image.open(P/f'{ori}-oldHQ-45173-0.png').convert('RGB'));x=np.array(Image.open(P/f'{ori}-HQ3-45173-0.png').convert('RGB'));d=np.abs(a.astype(np.int16)-x.astype(np.int16));R[f'{ori}_HQParity']={'exactPixels':int(np.all(d==0,axis=2).sum()),'total':int(a.shape[0]*a.shape[1]),'MAE':float(d.mean()),'max':int(d.max()),'changedGt5':int(np.any(d>5,axis=2).sum())}
(P/'native-receipt.json').write_text(json.dumps(R,indent=2))
