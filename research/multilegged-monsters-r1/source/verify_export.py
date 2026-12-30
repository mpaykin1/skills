import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,json
p=Path.cwd();out={}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 pg=b.new_page(viewport={'width':400,'height':400});errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto((p/'verify-export.html').as_uri());pg.wait_for_function("window.__multiReady===true",timeout=90000)
 for count in [4,6]:
  val=base64.b64encode((p/f'Chitin{count}-Compact.glb').read_bytes()).decode()
  r=pg.evaluate("(arg)=>__validateExport(arg[0],arg[1])",[count,val]);print(count,r['skins'],r['joints'],r['clips'],max(x['maxP'] for x in r['samples']),max(x['maxAngle'] for x in r['samples']),flush=True);out[str(count)]=r
 out['errors']=errors;b.close()
(p/'export-verify.json').write_text(json.dumps(out,indent=2))
