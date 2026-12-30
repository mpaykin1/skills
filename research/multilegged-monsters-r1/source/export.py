import os
from playwright.sync_api import sync_playwright
from pathlib import Path
p=Path.cwd()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 pg=b.new_page(viewport={'width':400,'height':400},accept_downloads=True)
 pg.on('pageerror',lambda e: print('error',e,flush=True))
 pg.on('console',lambda m: print(m.type,m.text[:250],flush=True) if m.type in ['error','warning'] else None)
 pg.goto((p/'export.html').as_uri());pg.wait_for_function("window.__multiReady===true",timeout=90000)
 for c in [4,6]:
  with pg.expect_download(timeout=180000) as d:
   n=pg.evaluate(f'__exportCreature({c})')
  d.value.save_as(str(p/f'Chitin{c}.glb'))
  print(c,n,flush=True)
 b.close()
