from pathlib import Path as P
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/workspace/scratch/c1b46f14ca9b/recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(offline=True,viewport={'width':390,'height':844});p=c.new_page();p.goto(P('Needlewing-W33-corrupt-recipe.html').resolve().as_uri(),wait_until='commit');p.wait_for_function("()=>document.getElementById('w26-status')?.textContent.includes('failed to load')",timeout=30000)
 n=p.evaluate("()=>({error:document.body.dataset.error,frames:window.testState?.frames||0,canvas:document.querySelectorAll('canvas').length,visible:document.getElementById('w26-status').textContent})");assert n['error']=='WV33 record CRC' and n['frames']==0 and n['canvas']==0 and 'WV33 record CRC' in n['visible'];c.close();b.close()
 P('native/w33-recipe-negative.json').write_text(json.dumps(n,indent=2));print(n)
