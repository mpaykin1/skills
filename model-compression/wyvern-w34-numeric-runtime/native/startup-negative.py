from pathlib import Path
from playwright.sync_api import sync_playwright
import json
f=Path('Needlewing-W34.html').resolve()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/workspace/scratch/c1b46f14ca9b/recovered-browser/chrome-headless-shell-linux64/chrome-headless-shell',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 c=b.new_context(offline=True,java_script_enabled=False,viewport={'width':390,'height':844});p=c.new_page();p.goto(f.as_uri(),wait_until='domcontentloaded');v=p.locator('#w26-status');v.wait_for(state='visible');r={'disabledJSStaticBootVisible':v.is_visible(),'text':v.inner_text(),'canvasCount':p.locator('canvas').count()};assert r['disabledJSStaticBootVisible'] and r['canvasCount']==0;c.close()
 raw=f.read_bytes();s=raw.decode('ascii');tag=b'<script id="w26-data" type="application/octet-stream">';start=raw.index(tag)+len(tag);parts=json.loads(s.split('const parts125=',1)[1].split(';',1)[0]);at=start+parts[10][0]+7;bad=bytearray(raw);bad[at]=1 if bad[at]!=1 else 2
 dest=Path('native/corrupt-bootstrap.html');dest.write_bytes(bad)
 c=b.new_context(offline=True,viewport={'width':390,'height':844});p=c.new_page();p.goto(dest.resolve().as_uri(),wait_until='commit');p.wait_for_function("()=>document.getElementById('w26-status')?.textContent.includes('failed to load')",timeout=30000)
 n=p.evaluate("()=>({error:document.body.dataset.error,frames:window.testState?.frames||0,canvas:document.querySelectorAll('canvas').length,visible:document.getElementById('w26-status').textContent})");assert n['frames']==0 and n['canvas']==0;n['segment']=10;r['bootstrapCRCNegative']=n;c.close();dest.unlink();b.close()
 Path('native/disabled-js-receipt.json').write_text(json.dumps(r,indent=2));print(r)
