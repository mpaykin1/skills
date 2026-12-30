from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64,subprocess,sys,os
p=Path.cwd()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 pg=b.new_page(viewport={'width':320,'height':320},accept_downloads=True);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.on('console',lambda m: print(m.type,m.text[:180],flush=True) if m.type=='error' else None)
 pg.goto((p/'export.html').as_uri());pg.wait_for_function("window.__multiReady===true",timeout=90000)
 for c in [4,6]:
  for k in ['base','head','tank','stalker','spined']:
   with pg.expect_download(timeout=180000) as d:
    n=pg.evaluate(f"__exportCreature({c},'{k}')")
   d.value.save_as(str(p/f'Chitin{c}-{k}.glb'));print(c,k,n,flush=True)
 b.close()
