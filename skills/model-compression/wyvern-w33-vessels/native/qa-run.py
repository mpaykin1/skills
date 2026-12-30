from pathlib import Path
from playwright.sync_api import sync_playwright
import json,time
P=Path.cwd();out=P/'native';r={}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/workspace/scratch/c1b46f14ca9b/recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for name in ['source','candidate']:
  c=b.new_context(offline=True,viewport={'width':512,'height':512});p=c.new_page();errors=[];http=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda e:errors.append(e.text)if e.type=='error'else None);p.on('request',lambda e:http.append(e.url)if e.url.startswith(('http:','https:'))else None)
  t=time.monotonic();p.goto((P/f'qa-{name}.html').as_uri()+'#qa',wait_until='commit');p.wait_for_function('()=>{if(document.body.dataset.error)throw Error(document.body.dataset.error);return window.testState?.textureReady&&!document.getElementById("w26-status")}',timeout=150000);cold=time.monotonic()-t
  d=p.evaluate('async()=>await window.__w28PoseQA()');r[name]={'cold':cold,'data':d,'errors':errors,'http':http,'gl':p.evaluate('document.querySelector("canvas").getContext("webgl2").getError()')};assert not errors and not http and r[name]['gl']==0;c.close();(out/'pose-120hz.json').write_text(json.dumps(r,indent=2));print(name,d['meshCount'],d['clips'],flush=True)
 b.close()
 assert r['source']['data']==r['candidate']['data'];r['exact']=True;(out/'pose-120hz.json').write_text(json.dumps(r,indent=2));print('actual geometry and 120Hz pose exact',flush=True)
